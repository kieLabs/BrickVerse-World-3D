import * as THREE from 'three';

const TILE_COLORS = [
  { id: 'red', name: 'RED', hex: '#ef4444' },
  { id: 'blue', name: 'BLUE', hex: '#3b82f6' },
  { id: 'yellow', name: 'YELLOW', hex: '#facc15' },
  { id: 'green', name: 'GREEN', hex: '#22c55e' },
  { id: 'purple', name: 'PURPLE', hex: '#a855f7' },
  { id: 'orange', name: 'ORANGE', hex: '#f97316' },
];

/**
 * Game 1: Color Block Survival
 * 6x6 colorful 3D grid floor. Each round announces a Target Color —
 * run to a matching tile before all other tiles drop away!
 */
export class ColorBlockWorld {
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

    this.spawnPoint = { x: 0, y: 0.75, z: 0, yaw: Math.PI };
    this.voidY = -14;

    this.tiles = [];
    this.round = 1;
    this.streak = 0;
    this.phase = 'prepare'; // 'prepare' | 'announce' | 'drop'
    this.timer = 3.0;
    this.targetColor = TILE_COLORS[0];
    this.playerFellThisRound = false;
    this.elapsed = 0;

    this.beaconMesh = null;
    this.beaconMat = null;

    this._buildArena();
    this._shuffleColors(true);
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

  _buildArena() {
    const gridN = 6;
    const tileSize = 3.6;
    const spacing = 3.85;
    const offset = ((gridN - 1) * spacing) * 0.5;
    const tileGeo = this._trackGeo(new THREE.BoxGeometry(tileSize, 0.9, tileSize));
    const studTex = this.textures.getBaseTexture('stud');

    for (let r = 0; r < gridN; r++) {
      for (let c = 0; c < gridN; c++) {
        const x = c * spacing - offset;
        const z = r * spacing - offset;
        const y = 0;

        const mat = this._trackMat(
          new THREE.MeshStandardMaterial({
            map: studTex,
            color: new THREE.Color('#38bdf8'),
            roughness: 0.38,
            transparent: true,
            opacity: 1,
          })
        );

        const mesh = new THREE.Mesh(tileGeo, mat);
        mesh.position.set(x, y, z);
        mesh.receiveShadow = true;
        mesh.castShadow = true;
        this.group.add(mesh);

        const collider = this.collision.addSolid({
          id: `cb_tile_${r}_${c}`,
          x,
          y,
          z,
          w: tileSize,
          h: 0.9,
          d: tileSize,
          tag: 'color_tile',
          mesh,
        });

        this.tiles.push({
          mesh,
          mat,
          collider,
          baseX: x,
          baseY: y,
          baseZ: z,
          colorSpec: TILE_COLORS[0],
          dropped: false,
        });
      }
    }

    // Overhead Giant Glowing Target Color Cube Beacon
    const beaconGeo = this._trackGeo(new THREE.BoxGeometry(4.2, 4.2, 4.2));
    this.beaconMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#38bdf8',
        emissiveIntensity: 0.75,
        roughness: 0.2,
      })
    );
    this.beaconMesh = new THREE.Mesh(beaconGeo, this.beaconMat);
    this.beaconMesh.position.set(0, 9.5, -14.5);
    this.group.add(this.beaconMesh);

    const signTex = this.textures.createSignTexture(
      'COLOR BLOCK SURVIVAL',
      'STAND ON THE MATCHING COLOR BEFORE FLOOR DROPS!',
      '#0f172a',
      '#ec4899'
    );
    const signMat = this._trackMat(new THREE.SpriteMaterial({ map: signTex, transparent: true }));
    const sign = new THREE.Sprite(signMat);
    sign.scale.set(9.2, 2.7, 1);
    sign.position.set(0, 13.8, -14.5);
    this.group.add(sign);

    // Decorative outer glowing safety frame (visual only)
    const rimMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ec4899',
        emissive: '#db2777',
        emissiveIntensity: 0.55,
      })
    );
    const outerSpan = gridN * spacing + 1.2;
    const half = outerSpan * 0.5;
    [
      { x: 0, z: -half, w: outerSpan, d: 0.5 },
      { x: 0, z: half, w: outerSpan, d: 0.5 },
      { x: -half, z: 0, w: 0.5, d: outerSpan },
      { x: half, z: 0, w: 0.5, d: outerSpan },
    ].forEach((b) => {
      const m = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(b.w, 0.4, b.d)), rimMat);
      m.position.set(b.x, -0.25, b.z);
      this.group.add(m);
    });
  }

  _shuffleColors(initial = false) {
    // Guarantee balanced distribution of all 6 colors across the 36 tiles
    const pool = [];
    for (let i = 0; i < this.tiles.length; i++) {
      pool.push(TILE_COLORS[i % TILE_COLORS.length]);
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }

    for (let i = 0; i < this.tiles.length; i++) {
      const t = this.tiles[i];
      t.colorSpec = pool[i];
      t.dropped = false;
      t.collider.active = true;
      t.mesh.visible = true;
      t.mesh.position.set(t.baseX, t.baseY, t.baseZ);
      t.mat.color.set(t.colorSpec.hex);
      t.mat.emissive.set('#000000');
      t.mat.emissiveIntensity = 0;
      t.mat.opacity = 1;
    }

    this.targetColor = TILE_COLORS[Math.floor(Math.random() * TILE_COLORS.length)];
    if (!initial) {
      this.beaconMat.color.set(this.targetColor.hex);
      this.beaconMat.emissive.set(this.targetColor.hex);
    }
  }

  onPlayerHazard() {
    this.playerFellThisRound = true;
    this.streak = 0;
    this.round = 1;
  }

  getHudState() {
    const label =
      this.phase === 'prepare'
        ? `Get Ready (${Math.ceil(this.timer)}s)`
        : this.phase === 'announce'
        ? `FIND: ${this.targetColor.name} (${this.timer.toFixed(1)}s)`
        : `HOLD ON! (${this.timer.toFixed(1)}s)`;

    return {
      badge: `COLOR DROP • R${this.round}`,
      primary: label,
      secondary: `Streak: ${this.streak}`,
      accent: this.phase === 'prepare' ? '#38bdf8' : this.targetColor.hex,
    };
  }

  update(dt, playerPos, onEvent = null) {
    this.elapsed += dt;
    this.timer -= dt;

    if (this.beaconMesh) {
      this.beaconMesh.rotation.y += dt * 1.1;
      this.beaconMesh.rotation.x = Math.sin(this.elapsed * 2) * 0.2;
    }

    if (this.phase === 'prepare') {
      if (this.timer <= 0) {
        this.phase = 'announce';
        // Gradually faster countdown each round (4.4s -> min 1.9s)
        this.timer = Math.max(1.9, 4.4 - (this.round - 1) * 0.22);
        this.playerFellThisRound = false;
        this.beaconMat.color.set(this.targetColor.hex);
        this.beaconMat.emissive.set(this.targetColor.hex);
        if (this.audio) this.audio.playClick();
        if (onEvent) {
          onEvent({
            type: 'toast',
            message: `Round ${this.round}: Run to ${this.targetColor.name}!`,
            tone: 'sky',
          });
        }
      }
    } else if (this.phase === 'announce') {
      // Subtle shake warning during final 0.85s on wrong tiles
      if (this.timer <= 0.85) {
        for (let i = 0; i < this.tiles.length; i++) {
          const t = this.tiles[i];
          if (t.colorSpec.id !== this.targetColor.id) {
            t.mesh.position.x = t.baseX + (Math.random() - 0.5) * 0.16;
            t.mesh.position.z = t.baseZ + (Math.random() - 0.5) * 0.16;
          }
        }
      }

      if (this.timer <= 0) {
        this.phase = 'drop';
        this.timer = 2.4;
        if (this.audio) this.audio.playBounce();

        for (let i = 0; i < this.tiles.length; i++) {
          const t = this.tiles[i];
          if (t.colorSpec.id !== this.targetColor.id) {
            t.dropped = true;
            t.collider.active = false;
          } else {
            t.mat.emissive.set(t.colorSpec.hex);
            t.mat.emissiveIntensity = 0.45;
          }
        }
      }
    } else if (this.phase === 'drop') {
      // Animate falling non-matching tiles
      for (let i = 0; i < this.tiles.length; i++) {
        const t = this.tiles[i];
        if (!t.dropped) continue;
        t.mesh.position.y -= 16 * dt;
        t.mat.opacity = Math.max(0, t.mat.opacity - dt * 1.4);
        if (t.mat.opacity <= 0.02) t.mesh.visible = false;
      }

      if (this.timer <= 0) {
        if (!this.playerFellThisRound && playerPos && playerPos.y > -2) {
          this.streak += 1;
          this.round += 1;
          const reward = 20 + Math.min(80, this.streak * 5);
          if (this.particles) this.particles.emitConfetti(playerPos, 24);
          if (this.audio) this.audio.playCheckpoint();
          if (onEvent) {
            onEvent({
              type: 'reward',
              coins: reward,
              message: `Survived! Streak x${this.streak} (+${reward} StarCoins)`,
              tone: 'gold',
            });
          }
        }
        this._shuffleColors(false);
        this.phase = 'prepare';
        this.timer = 2.0;
      }
    }
  }

  dispose() {
    this.scene.remove(this.group);
    this.ownedGeometries.forEach((g) => g.dispose());
    this.ownedMaterials.forEach((m) => m.dispose());
    this.ownedGeometries = [];
    this.ownedMaterials = [];
    this.tiles = [];
  }
}
