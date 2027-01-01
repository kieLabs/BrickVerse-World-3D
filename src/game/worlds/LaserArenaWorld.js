import * as THREE from 'three';

const WAVE_DURATION = 18.0;

/**
 * Game 5: Laser Sweeper Arena
 * Neon cyber-ring arena with central Laser Emitter Core.
 * Jump over low red sweeper beams, stay grounded under high purple beams,
 * dodge knockback into the void, and survive escalating waves for StarCoins!
 */
export class LaserArenaWorld {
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

    // Safe starting position away from the central emitter core
    this.spawnPoint = { x: 0, y: 0.75, z: 7.5, yaw: Math.PI };
    this.voidY = -14;

    this.lasers = [];
    this.coins = [];
    this.coreCrystal = null;
    this.coreRing = null;

    this.wave = 1;
    this.streak = 0;
    this.phase = 'prepare'; // 'prepare' | 'active'
    this.timer = 3.0;
    this.reverseTimer = 8.0;
    this.elapsed = 0;

    this._buildCyberArena();
    this._buildLaserBeams();
    this._buildBonusCoins();
    this._configureWaveBeams(1, false);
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

  _buildCyberArena() {
    // Primary 22x22 Cyber Deck (top surface at Y = 0.5)
    const deckGeo = this._trackGeo(new THREE.BoxGeometry(22, 2, 22));
    const deckMat = this.textures.createBlockMaterial('stud', '#1e293b', 8, 8);
    const deckMesh = new THREE.Mesh(deckGeo, deckMat);
    deckMesh.position.set(0, -0.5, 0);
    deckMesh.receiveShadow = true;
    this.group.add(deckMesh);

    this.collision.addSolid({
      id: 'laser_deck',
      x: 0,
      y: -0.5,
      z: 0,
      w: 22,
      h: 2,
      d: 22,
      tag: 'block',
      mesh: deckMesh,
    });

    // Under-deck futuristic thruster base (decorative)
    const underMesh = new THREE.Mesh(
      this._trackGeo(new THREE.BoxGeometry(15, 2.4, 15)),
      this.textures.createBlockMaterial('neon', '#0f172a', 3, 3)
    );
    underMesh.position.set(0, -2.7, 0);
    this.group.add(underMesh);

    // Glowing Red Danger Trim around all 4 edges (visual warning for drop-off)
    const trimMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ef4444',
        emissive: '#dc2626',
        emissiveIntensity: 0.8,
      })
    );
    [
      { x: 0, z: -11.15, w: 22.6, d: 0.35 },
      { x: 0, z: 11.15, w: 22.6, d: 0.35 },
      { x: -11.15, z: 0, w: 0.35, d: 22.0 },
      { x: 11.15, z: 0, w: 0.35, d: 22.0 },
    ].forEach((b) => {
      const m = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(b.w, 0.3, b.d)), trimMat);
      m.position.set(b.x, 0.48, b.z);
      this.group.add(m);
    });

    // Central Laser Emitter Pillar (Solid collider so player runs around it)
    const coreMat = this.textures.createBlockMaterial('neon', '#ef4444', 1, 2);
    const coreBase = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(2.6, 4.2, 2.6)), coreMat);
    coreBase.position.set(0, 2.6, 0);
    coreBase.castShadow = true;
    this.group.add(coreBase);

    this.collision.addSolid({
      id: 'laser_core_pillar',
      x: 0,
      y: 2.6,
      z: 0,
      w: 2.6,
      h: 4.2,
      d: 2.6,
      tag: 'block',
      mesh: coreBase,
    });

    // Spinning Crystal & Halo floating atop Emitter Core
    const crystalMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f43f5e',
        emissive: '#ef4444',
        emissiveIntensity: 0.9,
        metalness: 0.5,
        roughness: 0.2,
      })
    );
    this.coreCrystal = new THREE.Mesh(this._trackGeo(new THREE.OctahedronGeometry(1.1, 0)), crystalMat);
    this.coreCrystal.position.set(0, 6.2, 0);
    this.group.add(this.coreCrystal);

    this.coreRing = new THREE.Mesh(
      this._trackGeo(new THREE.TorusGeometry(1.85, 0.09, 10, 28)),
      this._trackMat(
        new THREE.MeshStandardMaterial({
          color: '#38bdf8',
          emissive: '#0ea5e9',
          emissiveIntensity: 0.85,
        })
      )
    );
    this.coreRing.position.set(0, 6.2, 0);
    this.coreRing.rotation.x = Math.PI / 3;
    this.group.add(this.coreRing);

    // 4 Corner Speed-Boost Pads for quick escapes
    const speedCoords = [
      [-7.5, -7.5],
      [7.5, -7.5],
      [-7.5, 7.5],
      [7.5, 7.5],
    ];
    const speedMat = this.textures.createBlockMaterial('neon', '#34d399', 1, 1);
    speedCoords.forEach(([sx, sz], idx) => {
      const pad = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(2.6, 0.16, 2.6)), speedMat);
      pad.position.set(sx, 0.58, sz);
      this.group.add(pad);

      this.collision.addTrigger({
        id: `laser_speed_${idx}`,
        kind: 'speedpad',
        x: sx,
        y: 0.85,
        z: sz,
        w: 2.6,
        h: 0.8,
        d: 2.6,
        mesh: pad,
      });
    });

    // Overhead Arena Sign
    const signTex = this.textures.createSignTexture(
      'LASER SWEEPER ARENA',
      'JUMP OVER RED LASERS • STAY LOW UNDER PURPLE BEAMS!',
      '#0f172a',
      '#ef4444'
    );
    const sign = new THREE.Sprite(
      this._trackMat(new THREE.SpriteMaterial({ map: signTex, transparent: true }))
    );
    sign.scale.set(9.2, 2.6, 1);
    sign.position.set(0, 9.2, 0);
    this.group.add(sign);
  }

  /**
   * Creates 3 reusable sweeping laser beams (2 low jumpable red beams + 1 high purple anti-jump beam).
   */
  _buildLaserBeams() {
    const beamConfigs = [
      { id: 'laser_low_1', y: 1.05, length: 22.0, radius: 0.24, color: '#ef4444', phase: 0, baseSpeed: 1.45 },
      { id: 'laser_high_1', y: 2.85, length: 22.0, radius: 0.24, color: '#c084fc', phase: 0.8, baseSpeed: -1.55 },
      { id: 'laser_low_2', y: 1.05, length: 22.0, radius: 0.24, color: '#f97316', phase: Math.PI / 2, baseSpeed: 1.45 },
    ];

    beamConfigs.forEach((cfg) => {
      const mat = this._trackMat(
        new THREE.MeshStandardMaterial({
          color: cfg.color,
          emissive: cfg.color,
          emissiveIntensity: 0.95,
          roughness: 0.15,
        })
      );

      // Core laser beam bar along local X axis (matches CollisionSystem spinner math)
      const beamMesh = new THREE.Mesh(
        this._trackGeo(new THREE.BoxGeometry(cfg.length, cfg.radius * 1.9, cfg.radius * 1.9)),
        mat
      );
      beamMesh.position.set(0, cfg.y, 0);
      beamMesh.rotation.y = -cfg.phase;
      beamMesh.visible = false;
      this.group.add(beamMesh);

      const collider = this.collision.addSpinner({
        id: cfg.id,
        x: 0,
        y: cfg.y,
        z: 0,
        length: cfg.length,
        radius: cfg.radius,
        speed: cfg.baseSpeed,
        phase: cfg.phase,
        active: false,
        mesh: beamMesh,
      });

      this.lasers.push({
        cfg,
        mesh: beamMesh,
        collider,
      });
    });
  }

  _buildBonusCoins() {
    const coinGeo = this._trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.16, 14));
    const coinMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#ca8a04',
        emissiveIntensity: 0.55,
        metalness: 0.65,
        roughness: 0.22,
      })
    );

    const spots = [
      [0, 1.7, -6.5],
      [6.5, 1.7, 0],
      [0, 1.7, 6.5],
      [-6.5, 1.7, 0],
      [-5.2, 1.7, -5.2],
      [5.2, 1.7, 5.2],
    ];

    spots.forEach(([x, y, z], idx) => {
      const mesh = new THREE.Mesh(coinGeo, coinMat);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(x, y, z);
      this.group.add(mesh);

      const trigger = this.collision.addTrigger({
        id: `laser_coin_${idx}`,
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

      this.coins.push({ mesh, trigger, baseY: y, phase: idx, respawnTimer: 0 });
    });
  }

  /**
   * Scales active laser beams & rotation speeds cleanly for each wave.
   */
  _configureWaveBeams(waveNum, active) {
    const speedScale = 1 + Math.min(1.15, (waveNum - 1) * 0.14);

    // Beam 0: Primary Low Red Laser (always on when active)
    const b0 = this.lasers[0];
    b0.collider.active = active;
    b0.mesh.visible = active;
    b0.collider.speed = b0.cfg.baseSpeed * speedScale;
    b0.collider.angle = 0;

    // Beam 1: High Purple Anti-Jump Laser (unlocks Wave 2+)
    const b1 = this.lasers[1];
    const useHigh = active && waveNum >= 2;
    b1.collider.active = useHigh;
    b1.mesh.visible = useHigh;
    b1.collider.speed = b1.cfg.baseSpeed * speedScale;
    b1.collider.angle = 0.8;

    // Beam 2: Twin Cross Low Orange Laser (unlocks Wave 3+)
    const b2 = this.lasers[2];
    const useCross = active && waveNum >= 3;
    b2.collider.active = useCross;
    b2.mesh.visible = useCross;
    b2.collider.speed = b0.collider.speed;
    b2.collider.angle = Math.PI / 2;
  }

  onPlayerHazard() {
    this.wave = 1;
    this.streak = 0;
    this.phase = 'prepare';
    this.timer = 2.6;
    this._configureWaveBeams(1, false);
  }

  stepPhysics(dt) {
    for (let i = 0; i < this.lasers.length; i++) {
      const l = this.lasers[i];
      if (!l.collider.active) continue;
      l.collider.angle += l.collider.speed * dt;
      l.mesh.rotation.y = -l.collider.angle;
    }
  }

  getHudState() {
    return {
      badge: `LASER ARENA • WAVE ${this.wave}`,
      primary:
        this.phase === 'prepare'
          ? `Lasers Arming: ${Math.ceil(this.timer)}s`
          : `Survive: ${Math.ceil(this.timer)}s`,
      secondary: `Streak: ${this.streak}`,
      accent: '#ef4444',
    };
  }

  update(dt, playerPos, onEvent = null) {
    this.elapsed += dt;

    if (this.coreCrystal) {
      this.coreCrystal.rotation.y += dt * 2.0;
      this.coreCrystal.position.y = 6.2 + Math.sin(this.elapsed * 3) * 0.25;
    }
    if (this.coreRing) {
      this.coreRing.rotation.z += dt * 1.8;
    }

    // Coin animation & auto-respawn
    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i];
      if (!c.trigger.active) {
        c.respawnTimer += dt;
        if (c.respawnTimer >= 12.0) {
          c.respawnTimer = 0;
          c.trigger.active = true;
          c.mesh.visible = true;
        }
      } else {
        c.mesh.rotation.z += dt * 3;
        c.mesh.position.y = c.baseY + Math.sin(this.elapsed * 3.2 + c.phase) * 0.22;
      }
    }

    // Wave state machine
    this.timer -= dt;
    if (this.phase === 'prepare') {
      if (this.timer <= 0) {
        this.phase = 'active';
        this.timer = WAVE_DURATION;
        this.reverseTimer = 8.5;
        this._configureWaveBeams(this.wave, true);
        if (this.audio) this.audio.playBoost();
        if (onEvent) {
          const desc =
            this.wave === 1
              ? 'Wave 1: Jump Over the Red Laser!'
              : this.wave === 2
              ? 'Wave 2: High Purple Beam Active — Time Your Jumps!'
              : `Wave ${this.wave}: Twin Cross-Lasers Speeding Up!`;
          onEvent({ type: 'toast', message: desc, tone: 'coral' });
        }
      }
    } else if (this.phase === 'active') {
      // Mid-wave direction reverse twist on Wave 4+
      if (this.wave >= 4) {
        this.reverseTimer -= dt;
        if (this.reverseTimer <= 0) {
          this.reverseTimer = 9.0;
          this.lasers.forEach((l) => {
            if (l.collider.active) l.collider.speed *= -1;
          });
          if (this.audio) this.audio.playClick();
          if (onEvent) {
            onEvent({ type: 'toast', message: 'LASER DIRECTION REVERSED!', tone: 'sky' });
          }
        }
      }

      if (this.timer <= 0) {
        this.streak += 1;
        const reward = 30 + Math.min(90, this.wave * 10);
        this.wave += 1;
        this.phase = 'prepare';
        this.timer = 2.8;
        this._configureWaveBeams(this.wave, false);

        if (this.particles && playerPos) {
          this.particles.emitConfetti(playerPos, 30);
        }
        if (this.audio) this.audio.playCheckpoint();
        if (onEvent) {
          onEvent({
            type: 'reward',
            coins: reward,
            message: `Wave Cleared! Streak x${this.streak} (+${reward} StarCoins)`,
            tone: 'gold',
          });
        }
      }
    }
  }

  dispose() {
    this.scene.remove(this.group);
    this.ownedGeometries.forEach((g) => g.dispose());
    this.ownedMaterials.forEach((m) => m.dispose());
    this.ownedGeometries = [];
    this.ownedMaterials = [];
    this.lasers = [];
    this.coins = [];
  }
}
