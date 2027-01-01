import * as THREE from 'three';

const SUMMIT_HEIGHT = 54;

/**
 * Game 3: Speed Tower Sprint
 * Ascend a 54-meter vertical neon spiral tower against the clock featuring
 * jump pads, climbing ladders, moving sky elevators, rotating sweepers & a Crown Summit.
 */
export class TowerClimbWorld {
  constructor(scene, textures, collision, particles, audio) {
    this.scene = scene;
    this.textures = textures;
    this.collision = collision;
    this.particles = particles;
    this.audio = audio;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.ownedGeometries = [];
    this.ownedMaterials = [];

    this.spawnPoint = { x: 0, y: 0.75, z: 8.2, yaw: Math.PI };
    this.voidY = -14;

    this.movingPlatforms = [];
    this.spinners = [];
    this.coins = [];
    this.trophyGroup = null;

    this.runTime = 0;
    this.bestTime = null;
    this.clears = 0;
    this.currentAltitude = 0;
    this.victoryCooldown = 0;
    this.physicsTime = 0;
    this.elapsed = 0;

    this._buildTowerStructure();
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

  _addBlock({ x, y, z, w, h, d, color = '#a855f7', texture = 'stud', solid = true }) {
    const repX = Math.max(1, Math.round(w / 2));
    const repZ = Math.max(1, Math.round(d / 2));
    const geo = this._trackGeo(new THREE.BoxGeometry(w, h, d));
    const mat = this.textures.createBlockMaterial(texture, color, repX, repZ);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    if (solid) {
      this.collision.addSolid({ x, y, z, w, h, d, tag: 'block', mesh });
    }
    return mesh;
  }

  _addJumpPad({ x, y, z, w = 3.2, d = 3.2, bounce = 22.0, color = '#e879f9' }) {
    const base = this._addBlock({ x, y: y - 0.35, z, w, h: 0.6, d, color: '#1e293b', texture: 'stud' });
    const padMat = this.textures.createBlockMaterial('neon', color, 1, 1);
    const pad = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(w * 0.9, 0.32, d * 0.9)), padMat);
    pad.position.set(x, y + 0.08, z);
    this.group.add(pad);

    this.collision.addTrigger({
      kind: 'jumppad',
      x,
      y: y + 0.35,
      z,
      w,
      h: 0.75,
      d,
      bounce,
      mesh: pad,
    });
    return base;
  }

  _addLadder({ x, y, z, h, color = '#facc15', rotY = 0 }) {
    const ladderGroup = new THREE.Group();
    ladderGroup.position.set(x, y, z);
    ladderGroup.rotation.y = rotY;
    this.group.add(ladderGroup);

    const mat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.35,
        roughness: 0.3,
      })
    );

    const railGeo = this._trackGeo(new THREE.BoxGeometry(0.18, h, 0.2));
    const lRail = new THREE.Mesh(railGeo, mat);
    lRail.position.set(-0.85, 0, 0);
    const rRail = new THREE.Mesh(railGeo, mat);
    rRail.position.set(0.85, 0, 0);
    ladderGroup.add(lRail, rRail);

    const rungs = Math.max(5, Math.floor(h / 0.72));
    const rungGeo = this._trackGeo(new THREE.BoxGeometry(1.7, 0.14, 0.18));
    for (let i = 0; i < rungs; i++) {
      const ry = -h * 0.5 + 0.4 + (i / (rungs - 1)) * (h - 0.8);
      const rung = new THREE.Mesh(rungGeo, mat);
      rung.position.set(0, ry, 0);
      ladderGroup.add(rung);
    }

    const isSideways = Math.abs(Math.sin(rotY)) > 0.5;
    this.collision.addTrigger({
      kind: 'ladder',
      x,
      y: y + 0.4,
      z,
      w: isSideways ? 1.5 : 2.3,
      h: h + 1.0,
      d: isSideways ? 2.3 : 1.5,
      mesh: ladderGroup,
    });
  }

  _addMovingPlatform({ x, y, z, w, h, d, color, axis, range, speed, phase = 0 }) {
    const geo = this._trackGeo(new THREE.BoxGeometry(w, h, d));
    const mat = this.textures.createBlockMaterial('neon', color, 1, 1);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    const collider = this.collision.addSolid({
      x,
      y,
      z,
      w,
      h,
      d,
      tag: 'moving',
      mesh,
    });

    this.movingPlatforms.push({
      mesh,
      collider,
      baseX: x,
      baseY: y,
      baseZ: z,
      axis,
      range,
      speed,
      phase,
    });
  }

  _addSpinner({ x, y, z, length = 7.2, speed = 2.0, color = '#ef4444' }) {
    const barMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.75,
        roughness: 0.25,
      })
    );
    const bar = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(length, 0.55, 0.55)), barMat);
    bar.position.set(x, y, z);
    bar.castShadow = true;
    this.group.add(bar);

    const collider = this.collision.addSpinner({
      x,
      y,
      z,
      length,
      radius: 0.3,
      speed,
      phase: 0,
      mesh: bar,
    });

    this.spinners.push({ mesh: bar, collider });
  }

  _addCoin(x, y, z, coinGeo, coinMat) {
    const mesh = new THREE.Mesh(coinGeo, coinMat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, z);
    this.group.add(mesh);

    const trigger = this.collision.addTrigger({
      kind: 'coin',
      x,
      y,
      z,
      w: 1.35,
      h: 1.5,
      d: 1.35,
      mesh,
      userData: { value: 10, mesh },
    });

    this.coins.push({ mesh, trigger, baseY: y, phase: Math.random() * Math.PI * 2 });
  }

  _buildTowerStructure() {
    const coinGeo = this._trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.16, 14));
    const coinMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#ca8a04',
        emissiveIntensity: 0.55,
        metalness: 0.65,
        roughness: 0.2,
      })
    );

    // Ground Base Plaza (22 x 2 x 22, top at Y = 0.5)
    this._addBlock({ x: 0, y: -0.5, z: 0, w: 22, h: 2, d: 22, color: '#1e293b', texture: 'stud' });

    // Central Glowing Neon Spire Core (4.2 x 54 x 4.2 -> safe distance from spiral radius 7.4)
    this._addBlock({ x: 0, y: 27, z: 0, w: 4.2, h: 54, d: 4.2, color: '#312e81', texture: 'neon' });

    // Welcome Overhead Sign
    const signTex = this.textures.createSignTexture(
      'SPEED TOWER SPRINT',
      'CLIMB 54M TO THE CROWN SUMMIT AS FAST AS YOU CAN!',
      '#0f172a',
      '#c084fc'
    );
    const signMat = this._trackMat(new THREE.SpriteMaterial({ map: signTex, transparent: true }));
    const sign = new THREE.Sprite(signMat);
    sign.scale.set(8.6, 2.5, 1);
    sign.position.set(0, 6.2, 7.0);
    this.group.add(sign);

    // Spiral Platform Palette
    const palette = ['#38bdf8', '#818cf8', '#a855f7', '#ec4899', '#f43f5e', '#f59e0b', '#10b981'];
    const radius = 7.4;

    // --- SECTION 1 (Y = 1.6 to 17.6): Fast Spiral Steps + Bounce Shortcut ---
    let angle = Math.PI * 0.35; // Starts near front-right of player spawn
    let y = 1.6;

    for (let i = 0; i < 10; i++) {
      const px = Math.cos(angle) * radius;
      const pz = Math.sin(angle) * radius;
      const col = palette[i % palette.length];

      if (i === 5) {
        // Neon Jump Pad launch boosts up 2 steps!
        this._addJumpPad({ x: px, y: y + 0.25, z: pz, w: 3.6, d: 3.6, bounce: 21.5, color: '#e879f9' });
        this._addCoin(px, y + 3.2, pz, coinGeo, coinMat);
        y += 3.6;
        angle -= 0.62;
      } else {
        this._addBlock({
          x: px,
          y,
          z: pz,
          w: 3.8,
          h: 0.9,
          d: 3.8,
          color: col,
          texture: i % 3 === 0 ? 'neon' : 'stud',
        });
        if (i % 3 === 0) {
          this._addCoin(px, y + 1.55, pz, coinGeo, coinMat);
        }
        y += 1.55;
        angle -= 0.56;
      }
    }

    // --- MID-TOWER DECK 1 (Y = 19.5) with Sweeper Bar ---
    const deck1X = Math.cos(angle) * radius;
    const deck1Z = Math.sin(angle) * radius;
    this._addBlock({ x: deck1X, y: 19.5, z: deck1Z, w: 7.4, h: 1.0, d: 7.4, color: '#334155', texture: 'stud' });
    this._addSpinner({ x: deck1X, y: 20.55, z: deck1Z, length: 7.0, speed: 2.0, color: '#f43f5e' });
    this._addCoin(deck1X, 22.0, deck1Z, coinGeo, coinMat);

    // Ladder Tower Shortcut attached near Deck 1 climbing from Y=20 up to Y=27.5
    const ladAngle = angle - 0.65;
    const ladX = Math.cos(ladAngle) * (radius - 0.5);
    const ladZ = Math.sin(ladAngle) * (radius - 0.5);
    this._addBlock({ x: ladX, y: 23.6, z: ladZ, w: 3.4, h: 8.2, d: 2.2, color: '#1e293b', texture: 'stud' });
    this._addLadder({ x: ladX, y: 23.6, z: ladZ + 1.25, h: 7.6, color: '#facc15', rotY: 0 });
    this._addBlock({ x: ladX, y: 27.6, z: ladZ, w: 4.4, h: 0.9, d: 4.4, color: '#0ea5e9', texture: 'neon' });

    // --- SECTION 2 (Y = 29.0 to 40.5): Moving Elevators + Neon Spiral ---
    angle = ladAngle - 0.6;
    y = 29.2;

    for (let i = 0; i < 8; i++) {
      const px = Math.cos(angle) * radius;
      const pz = Math.sin(angle) * radius;
      const col = palette[(i + 2) % palette.length];

      if (i === 2 || i === 6) {
        this._addMovingPlatform({
          x: px,
          y: y + 1.0,
          z: pz,
          w: 3.8,
          h: 0.85,
          d: 3.8,
          color: '#22d3ee',
          axis: 'y',
          range: 1.6,
          speed: 1.6,
          phase: i,
        });
        this._addCoin(px, y + 3.0, pz, coinGeo, coinMat);
        y += 2.4;
      } else {
        this._addBlock({
          x: px,
          y,
          z: pz,
          w: 3.6,
          h: 0.9,
          d: 3.6,
          color: col,
          texture: 'neon',
        });
        y += 1.55;
      }
      angle -= 0.56;
    }

    // --- MID-TOWER DECK 2 (Y = 43.2) with Sweeper & Super Launch Pad ---
    const deck2X = Math.cos(angle) * radius;
    const deck2Z = Math.sin(angle) * radius;
    this._addBlock({ x: deck2X, y: 43.2, z: deck2Z, w: 7.4, h: 1.0, d: 7.4, color: '#334155', texture: 'stud' });
    this._addSpinner({ x: deck2X, y: 44.25, z: deck2Z, length: 7.0, speed: -2.4, color: '#ef4444' });

    // Final Bounce Pad Ladder Up to Summit (Y = 44 -> 50 -> 54)
    angle -= 0.68;
    const bpX = Math.cos(angle) * radius;
    const bpZ = Math.sin(angle) * radius;
    this._addJumpPad({ x: bpX, y: 44.2, z: bpZ, w: 3.8, d: 3.8, bounce: 24.0, color: '#c084fc' });

    angle -= 0.65;
    const preX = Math.cos(angle) * radius;
    const preZ = Math.sin(angle) * radius;
    this._addBlock({ x: preX, y: 50.2, z: preZ, w: 4.5, h: 0.9, d: 4.5, color: '#facc15', texture: 'neon' });
    this._addCoin(preX, 51.8, preZ, coinGeo, coinMat);

    // Bridge step straight into the Central Golden Crown Summit Deck at Y = 54
    this._addBlock({ x: preX * 0.55, y: 52.2, z: preZ * 0.55, w: 4.0, h: 0.9, d: 4.0, color: '#f59e0b', texture: 'stud' });

    // --- GRAND SUMMIT CROWN DECK (Centered at 0, 54, 0) ---
    this._addBlock({
      x: 0,
      y: SUMMIT_HEIGHT,
      z: 0,
      w: 11.5,
      h: 1.2,
      d: 11.5,
      color: '#facc15',
      texture: 'checker',
    });

    // Golden Crown Trophy at Summit Center
    this.trophyGroup = new THREE.Group();
    this.trophyGroup.position.set(0, SUMMIT_HEIGHT + 2.2, 0);
    this.group.add(this.trophyGroup);

    const goldMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#eab308',
        emissiveIntensity: 0.65,
        metalness: 0.72,
        roughness: 0.2,
      })
    );
    const cup = new THREE.Mesh(this._trackGeo(new THREE.CylinderGeometry(1.15, 0.75, 1.5, 14)), goldMat);
    const ring = new THREE.Mesh(this._trackGeo(new THREE.TorusGeometry(1.5, 0.14, 10, 24)), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.95;
    this.trophyGroup.add(cup, ring);

    const summitSignTex = this.textures.createSignTexture(
      'TOWER SUMMIT CROWN',
      'TOUCH FOR +150 STARCOINS!',
      '#0f172a',
      '#facc15'
    );
    const summitSign = new THREE.Sprite(
      this._trackMat(new THREE.SpriteMaterial({ map: summitSignTex, transparent: true }))
    );
    summitSign.scale.set(6.0, 1.8, 1);
    summitSign.position.set(0, 3.2, 0);
    this.trophyGroup.add(summitSign);

    this.collision.addTrigger({
      id: 'tower_summit_trophy',
      kind: 'trophy',
      x: 0,
      y: SUMMIT_HEIGHT + 2.0,
      z: 0,
      w: 3.8,
      h: 3.5,
      d: 3.8,
      userData: { modeFinish: true, reward: 150 },
    });
  }

  onPlayerHazard() {
    // Falling into outer void resets current speedrun timer cleanly
    this.runTime = 0;
  }

  handleGoalReached() {
    if (this.victoryCooldown > 0) return null;
    this.victoryCooldown = 3.5;
    this.clears += 1;

    const clearSec = Math.max(1, Math.round(this.runTime));
    const isNewRecord = this.bestTime === null || clearSec < this.bestTime;
    if (isNewRecord) this.bestTime = clearSec;

    const speedBonus = clearSec <= 45 ? 50 : 0;
    const reward = 150 + speedBonus;

    if (this.particles && this.trophyGroup) {
      this.particles.emitFirework({
        x: 0,
        y: SUMMIT_HEIGHT + 6,
        z: 0,
      });
    }

    // Refresh coins & timer for next climb
    this.coins.forEach((c) => {
      c.trigger.active = true;
      c.mesh.visible = true;
    });
    this.runTime = 0;

    return {
      reward,
      message: `Tower Cleared in ${clearSec}s! +${reward} StarCoins${isNewRecord ? ' (NEW BEST!)' : ''}`,
      respawn: true,
    };
  }

  stepPhysics(dt) {
    this.physicsTime += dt;

    for (let i = 0; i < this.movingPlatforms.length; i++) {
      const mp = this.movingPlatforms[i];
      const offset = Math.sin(this.physicsTime * mp.speed + mp.phase) * mp.range;
      const nx = mp.axis === 'x' ? mp.baseX + offset : mp.baseX;
      const ny = mp.axis === 'y' ? mp.baseY + offset : mp.baseY;
      const nz = mp.axis === 'z' ? mp.baseZ + offset : mp.baseZ;
      this.collision.updateSolidPosition(mp.collider, nx, ny, nz);
      mp.mesh.position.set(nx, ny, nz);
    }

    for (let i = 0; i < this.spinners.length; i++) {
      const sp = this.spinners[i];
      sp.collider.angle += sp.collider.speed * dt;
      sp.mesh.rotation.y = -sp.collider.angle;
    }
  }

  getHudState() {
    const pct = Math.min(100, Math.max(0, Math.round((this.currentAltitude / SUMMIT_HEIGHT) * 100)));
    return {
      badge: `SPEED TOWER • ${pct}%`,
      primary: `Height: ${this.currentAltitude}m / ${SUMMIT_HEIGHT}m`,
      secondary:
        this.bestTime !== null
          ? `Time: ${Math.floor(this.runTime)}s • Best: ${this.bestTime}s`
          : `Time: ${Math.floor(this.runTime)}s`,
      accent: '#c084fc',
    };
  }

  update(dt, playerPos) {
    this.elapsed += dt;
    this.runTime += dt;
    if (this.victoryCooldown > 0) {
      this.victoryCooldown = Math.max(0, this.victoryCooldown - dt);
    }

    if (playerPos) {
      this.currentAltitude = Math.max(0, Math.min(SUMMIT_HEIGHT, Math.round(playerPos.y)));
    }

    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i];
      if (!c.trigger.active) continue;
      c.mesh.rotation.z += dt * 3;
      c.mesh.position.y = c.baseY + Math.sin(this.elapsed * 3.2 + c.phase) * 0.22;
    }

    if (this.trophyGroup) {
      this.trophyGroup.rotation.y += dt * 1.4;
      this.trophyGroup.position.y = SUMMIT_HEIGHT + 2.2 + Math.sin(this.elapsed * 2.2) * 0.26;
    }
  }

  dispose() {
    this.scene.remove(this.group);
    this.ownedGeometries.forEach((g) => g.dispose());
    this.ownedMaterials.forEach((m) => m.dispose());
    this.ownedGeometries = [];
    this.ownedMaterials = [];
    this.movingPlatforms = [];
    this.spinners = [];
    this.coins = [];
  }
}
