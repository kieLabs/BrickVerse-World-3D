import * as THREE from 'three';

const GRID_SIZE = 11; // 11x11 grid (5x5 solvable rooms with wide 4-unit passages)
const CELL_SIZE = 4.0;
const WALL_HEIGHT = 4.2;

/**
 * Game 8: Neon Maze Escape
 * Procedurally generates a fresh, guaranteed-solvable 3D glowing labyrinth every round!
 * Collect hidden StarCoins in corridors, hit Speed Pads, and follow the Golden Sky Beacon to escape.
 */
export class MazeEscapeWorld {
  constructor(scene, textures, collision, particles, audio) {
    this.scene = scene;
    this.textures = textures;
    this.collision = collision;
    this.particles = particles;
    this.audio = audio;

    this.group = new THREE.Group();
    this.dynamicGroup = new THREE.Group();
    this.group.add(this.dynamicGroup);
    this.scene.add(this.group);

    this.ownedGeometries = [];
    this.ownedMaterials = [];

    const startWorld = this._cellToWorld(1, 1);
    const exitWorld = this._cellToWorld(GRID_SIZE - 2, GRID_SIZE - 2);

    this.spawnPoint = { x: startWorld.x, y: 0.75, z: startWorld.z, yaw: 0 };
    this.exitPos = exitWorld;
    this.voidY = -14;

    // Shared reusable wall, coin & speedpad geometries/materials (zero leak across rounds)
    this.wallGeo = this._trackGeo(new THREE.BoxGeometry(CELL_SIZE, WALL_HEIGHT, CELL_SIZE));
    this.capGeo = this._trackGeo(new THREE.BoxGeometry(CELL_SIZE + 0.04, 0.28, CELL_SIZE + 0.04));
    this.wallMat = this.textures.createBlockMaterial('stud', '#1e293b', 1, 1);
    this.capMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#4ade80',
        emissive: '#22c55e',
        emissiveIntensity: 0.75,
        roughness: 0.25,
      })
    );
    this.coinGeo = this._trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 14));
    this.coinMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#ca8a04',
        emissiveIntensity: 0.55,
        metalness: 0.68,
        roughness: 0.2,
      })
    );
    this.speedGeo = this._trackGeo(new THREE.BoxGeometry(2.6, 0.16, 2.6));
    this.speedMat = this.textures.createBlockMaterial('neon', '#38bdf8', 1, 1);

    this.dynamicColliderIds = [];
    this.coins = [];
    this.exitCrystal = null;
    this.exitBeam = null;

    this.level = 1;
    this.clears = 0;
    this.levelTime = 0;
    this.bestTime = null;
    this.victoryCooldown = 0;
    this.elapsed = 0;

    this._buildStaticArena();
    this._generateNewMaze();
  }

  _trackGeo(geo) {
    this.ownedGeometries.push(geo);
    return geo;
  }

  _trackMat(mat) {
    this.ownedMaterials.push(mat);
    return mat;
  }

  getVoidY() {
    return this.voidY;
  }

  _cellToWorld(col, row) {
    const half = (GRID_SIZE - 1) * 0.5;
    return {
      x: (col - half) * CELL_SIZE,
      z: (row - half) * CELL_SIZE,
    };
  }

  /**
   * Builds the permanent 44x44 maze base floor, start marker & glowing Exit Sky Beacon.
   */
  _buildStaticArena() {
    const totalSpan = GRID_SIZE * CELL_SIZE; // 44

    // Main Maze Floor (top surface at Y = 0.5)
    const floorGeo = this._trackGeo(new THREE.BoxGeometry(totalSpan, 2, totalSpan));
    const floorMat = this.textures.createBlockMaterial('stud', '#0f172a', 11, 11);
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.set(0, -0.5, 0);
    floorMesh.receiveShadow = true;
    this.group.add(floorMesh);

    this.collision.addSolid({
      id: 'maze_floor',
      x: 0,
      y: -0.5,
      z: 0,
      w: totalSpan,
      h: 2,
      d: totalSpan,
      tag: 'block',
      mesh: floorMesh,
    });

    // Start Zone Neon Floor Inlay & Overhead Sign
    const startPad = new THREE.Mesh(
      this._trackGeo(new THREE.BoxGeometry(3.4, 0.08, 3.4)),
      this.textures.createBlockMaterial('neon', '#38bdf8', 1, 1)
    );
    startPad.position.set(this.spawnPoint.x, 0.54, this.spawnPoint.z);
    this.group.add(startPad);

    const startTex = this.textures.createSignTexture(
      'NEON MAZE ESCAPE',
      'FOLLOW THE GOLDEN SKY BEAM TO EXIT!',
      '#0f172a',
      '#4ade80'
    );
    const startSign = new THREE.Sprite(
      this._trackMat(new THREE.SpriteMaterial({ map: startTex, transparent: true }))
    );
    startSign.scale.set(7.6, 2.2, 1);
    startSign.position.set(this.spawnPoint.x, 6.2, this.spawnPoint.z);
    this.group.add(startSign);

    // Exit Sanctuary Golden Pad, Sky Beacon Beam & Rotating Crystal
    const exitPad = new THREE.Mesh(
      this._trackGeo(new THREE.BoxGeometry(3.6, 0.14, 3.6)),
      this.textures.createBlockMaterial('checker', '#facc15', 2, 2)
    );
    exitPad.position.set(this.exitPos.x, 0.57, this.exitPos.z);
    this.group.add(exitPad);

    const beamMat = this._trackMat(
      new THREE.MeshBasicMaterial({
        color: '#facc15',
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      })
    );
    this.exitBeam = new THREE.Mesh(this._trackGeo(new THREE.CylinderGeometry(0.95, 1.35, 28, 16)), beamMat);
    this.exitBeam.position.set(this.exitPos.x, 14.5, this.exitPos.z);
    this.group.add(this.exitBeam);

    this.exitCrystal = new THREE.Mesh(
      this._trackGeo(new THREE.OctahedronGeometry(1.1, 0)),
      this.coinMat
    );
    this.exitCrystal.position.set(this.exitPos.x, 2.3, this.exitPos.z);
    this.group.add(this.exitCrystal);

    const exitTex = this.textures.createSignTexture(
      'MAZE EXIT PORTAL',
      'TOUCH FOR +130 STARCOINS!',
      '#0f172a',
      '#facc15'
    );
    const exitSign = new THREE.Sprite(
      this._trackMat(new THREE.SpriteMaterial({ map: exitTex, transparent: true }))
    );
    exitSign.scale.set(5.8, 1.8, 1);
    exitSign.position.set(this.exitPos.x, 6.2, this.exitPos.z);
    this.group.add(exitSign);

    this.collision.addTrigger({
      id: 'maze_exit_trophy',
      kind: 'trophy',
      x: this.exitPos.x,
      y: 2.0,
      z: this.exitPos.z,
      w: 3.4,
      h: 3.4,
      d: 3.4,
      userData: { modeFinish: true, reward: 130 },
    });
  }

  /**
   * Clears previous round's interior walls, coins & speed pads cleanly.
   */
  _clearDynamicMaze() {
    while (this.dynamicGroup.children.length > 0) {
      this.dynamicGroup.remove(this.dynamicGroup.children[0]);
    }
    this.dynamicColliderIds.forEach((id) => this.collision.removeById(id));
    this.dynamicColliderIds = [];
    this.coins = [];
  }

  /**
   * Generates a randomized solvable 11x11 maze via iterative Recursive Backtracker DFS,
   * then adds a few extra loop openings so exploration feels dynamic.
   */
  _generateNewMaze() {
    this._clearDynamicMaze();

    // Rotate neon wall cap color each level for visual freshness
    const capPalette = ['#4ade80', '#38bdf8', '#c084fc', '#fb7185', '#facc15'];
    const capHex = capPalette[(this.level - 1) % capPalette.length];
    this.capMat.color.set(capHex);
    this.capMat.emissive.set(capHex);

    // 1 = Wall, 0 = Open Corridor
    const grid = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(1));
    const stack = [[1, 1]];
    grid[1][1] = 0;

    const dirs = [
      [0, -2],
      [0, 2],
      [-2, 0],
      [2, 0],
    ];

    while (stack.length > 0) {
      const [c, r] = stack[stack.length - 1];
      const candidates = [];

      for (let i = 0; i < dirs.length; i++) {
        const nc = c + dirs[i][0];
        const nr = r + dirs[i][1];
        if (nc > 0 && nc < GRID_SIZE - 1 && nr > 0 && nr < GRID_SIZE - 1 && grid[nr][nc] === 1) {
          candidates.push([nc, nr, c + dirs[i][0] / 2, r + dirs[i][1] / 2]);
        }
      }

      if (candidates.length > 0) {
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        grid[pick[3]][pick[2]] = 0;
        grid[pick[1]][pick[0]] = 0;
        stack.push([pick[0], pick[1]]);
      } else {
        stack.pop();
      }
    }

    // Add 5 extra interior loop passages so multiple creative paths exist
    let loopsAdded = 0;
    for (let tries = 0; tries < 40 && loopsAdded < 5; tries++) {
      const c = 2 + Math.floor(Math.random() * (GRID_SIZE - 4));
      const r = 2 + Math.floor(Math.random() * (GRID_SIZE - 4));
      if (grid[r][c] !== 1) continue;
      const horizOpen = grid[r][c - 1] === 0 && grid[r][c + 1] === 0;
      const vertOpen = grid[r - 1][c] === 0 && grid[r + 1][c] === 0;
      if (horizOpen || vertOpen) {
        grid[r][c] = 0;
        loopsAdded += 1;
      }
    }

    // Guarantee start & exit cells are open
    grid[1][1] = 0;
    grid[GRID_SIZE - 2][GRID_SIZE - 2] = 0;

    // Build 3D Walls & Collect open corridor spots for coins/speed pads
    const openCells = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const wp = this._cellToWorld(c, r);
        if (grid[r][c] === 1) {
          const wallId = `maze_wall_${r}_${c}`;
          const wallY = 0.5 + WALL_HEIGHT * 0.5;

          const wall = new THREE.Mesh(this.wallGeo, this.wallMat);
          wall.position.set(wp.x, wallY, wp.z);
          wall.castShadow = true;
          wall.receiveShadow = true;
          this.dynamicGroup.add(wall);

          const cap = new THREE.Mesh(this.capGeo, this.capMat);
          cap.position.set(wp.x, 0.5 + WALL_HEIGHT + 0.14, wp.z);
          this.dynamicGroup.add(cap);

          this.collision.addSolid({
            id: wallId,
            x: wp.x,
            y: wallY,
            z: wp.z,
            w: CELL_SIZE,
            h: WALL_HEIGHT,
            d: CELL_SIZE,
            tag: 'maze_wall',
            mesh: wall,
          });
          this.dynamicColliderIds.push(wallId);
        } else {
          const isStart = c === 1 && r === 1;
          const isExit = c === GRID_SIZE - 2 && r === GRID_SIZE - 2;
          if (!isStart && !isExit) {
            openCells.push(wp);
          }
        }
      }
    }

    // Shuffle open cells to scatter 12 StarCoins & 3 Speed Boost Pads
    for (let i = openCells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = openCells[i];
      openCells[i] = openCells[j];
      openCells[j] = tmp;
    }

    const coinCount = Math.min(12, openCells.length);
    for (let i = 0; i < coinCount; i++) {
      const spot = openCells[i];
      const coinId = `maze_coin_${i}`;
      const mesh = new THREE.Mesh(this.coinGeo, this.coinMat);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(spot.x, 1.75, spot.z);
      this.dynamicGroup.add(mesh);

      const trigger = this.collision.addTrigger({
        id: coinId,
        kind: 'coin',
        x: spot.x,
        y: 1.75,
        z: spot.z,
        w: 1.4,
        h: 1.6,
        d: 1.4,
        mesh,
        userData: { value: 10, mesh },
      });
      this.dynamicColliderIds.push(coinId);
      this.coins.push({ mesh, trigger, baseY: 1.75, phase: i * 0.6 });
    }

    for (let i = coinCount; i < Math.min(coinCount + 3, openCells.length); i++) {
      const spot = openCells[i];
      const spId = `maze_speed_${i}`;
      const pad = new THREE.Mesh(this.speedGeo, this.speedMat);
      pad.position.set(spot.x, 0.58, spot.z);
      this.dynamicGroup.add(pad);

      this.collision.addTrigger({
        id: spId,
        kind: 'speedpad',
        x: spot.x,
        y: 0.85,
        z: spot.z,
        w: 2.6,
        h: 0.8,
        d: 2.6,
        mesh: pad,
      });
      this.dynamicColliderIds.push(spId);
    }

    this.levelTime = 0;
  }

  handleGoalReached() {
    if (this.victoryCooldown > 0) return null;
    this.victoryCooldown = 3.0;
    this.clears += 1;

    const clearSec = Math.max(1, Math.round(this.levelTime));
    const isBest = this.bestTime === null || clearSec < this.bestTime;
    if (isBest) this.bestTime = clearSec;

    const speedBonus = clearSec <= 30 ? 40 : 0;
    const reward = 130 + speedBonus;

    if (this.particles) {
      this.particles.emitFirework({
        x: this.exitPos.x,
        y: 6.5,
        z: this.exitPos.z,
      });
    }

    this.level += 1;
    this._generateNewMaze();

    return {
      reward,
      message: `Maze #${this.clears} Escaped in ${clearSec}s! +${reward} StarCoins — New Maze Built!`,
      respawn: true,
    };
  }

  getHudState() {
    return {
      badge: `3D MAZE • LEVEL ${this.level}`,
      primary: `Time: ${Math.floor(this.levelTime)}s`,
      secondary:
        this.bestTime !== null ? `Best: ${this.bestTime}s • Escapes: ${this.clears}` : `Follow Gold Beam`,
      accent: '#4ade80',
    };
  }

  update(dt) {
    this.elapsed += dt;
    this.levelTime += dt;
    if (this.victoryCooldown > 0) {
      this.victoryCooldown = Math.max(0, this.victoryCooldown - dt);
    }

    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i];
      if (!c.trigger.active) continue;
      c.mesh.rotation.z += dt * 3;
      c.mesh.position.y = c.baseY + Math.sin(this.elapsed * 3.4 + c.phase) * 0.22;
    }

    if (this.exitCrystal) {
      this.exitCrystal.rotation.y += dt * 1.9;
      this.exitCrystal.position.y = 2.3 + Math.sin(this.elapsed * 2.8) * 0.28;
    }
    if (this.exitBeam) {
      this.exitBeam.rotation.y += dt * 0.6;
    }
  }

  dispose() {
    this._clearDynamicMaze();
    this.scene.remove(this.group);
    this.ownedGeometries.forEach((g) => g.dispose());
    this.ownedMaterials.forEach((m) => m.dispose());
    this.ownedGeometries = [];
    this.ownedMaterials = [];
  }
}
