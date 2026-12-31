import * as THREE from 'three';

/**
 * Floor Is Lava & Disaster Survival Arena
 * Multi-tier 3D climbing tower with rising molten lava, falling sky meteors,
 * ladders, bounce pads, and full waypoint support for competing AI bots.
 */
export class LavaSurvival {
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

    // Ground floor surface sits at Y = 0.5 (matching AI bot spawn height)
    this.spawnPoint = { x: 0, y: 0.7, z: 7.5, yaw: Math.PI };

    // Round state machine: 'countdown' -> 'rising' -> 'intermission'
    this.phase = 'countdown';
    this.phaseTimer = 6.0;
    this.roundNumber = 1;
    this.winStreak = 0;
    this.playerSurvivedThisRound = false;
    this.playerEliminated = false;

    // Rising lava level config
    this.lavaStartY = -2.4;
    this.lavaMaxY = 17.2;
    this.lavaY = this.lavaStartY;
    this.lavaRiseDuration = 28.0;

    // Active falling meteor hazards
    this.meteors = [];
    this.meteorSpawnTimer = 2.5;
    this.meteorGeo = this._trackGeo(new THREE.DodecahedronGeometry(0.95, 0));
    this.meteorMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ef4444',
        emissive: '#f97316',
        emissiveIntensity: 0.9,
        roughness: 0.3,
      })
    );
    this.warningGeo = this._trackGeo(new THREE.RingGeometry(0.8, 1.35, 24));
    this.warningMat = this._trackMat(
      new THREE.MeshBasicMaterial({
        color: '#ef4444',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
      })
    );

    // Floating summit bonus coins
    this.coins = [];
    this.botWaypoints = [];
    this.meteorTargets = [];
    this.elapsed = 0;

    this._buildArenaBase();
    this._buildTowerTiers();
    this._buildLavaPlane();
  }

  _trackGeo(geo) {
    this.ownedGeometries.push(geo);
    return geo;
  }

  _trackMat(mat) {
    this.ownedMaterials.push(mat);
    return mat;
  }

  _addSolidBlock({ x, y, z, w, h, d, color = '#475569', texture = 'stud', tag = 'block' }) {
    const repX = Math.max(1, Math.round(w / 2));
    const repZ = Math.max(1, Math.round(d / 2));
    const geo = this._trackGeo(new THREE.BoxGeometry(w, h, d));
    const mat = this.textures.createBlockMaterial(texture, color, repX, repZ);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    this.collision.addSolid({
      x,
      y,
      z,
      w,
      h,
      d,
      tag,
      mesh,
    });
    return mesh;
  }

  _addLadder({ x, y, z, h, color = '#facc15', facing = 'z' }) {
    const ladderGroup = new THREE.Group();
    ladderGroup.position.set(x, y, z);
    if (facing === 'x') ladderGroup.rotation.y = Math.PI / 2;
    this.group.add(ladderGroup);

    const mat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.3,
        roughness: 0.35,
      })
    );

    const railGeo = this._trackGeo(new THREE.BoxGeometry(0.18, h, 0.22));
    const leftRail = new THREE.Mesh(railGeo, mat);
    leftRail.position.set(-0.9, 0, 0);
    const rightRail = new THREE.Mesh(railGeo, mat);
    rightRail.position.set(0.9, 0, 0);
    ladderGroup.add(leftRail, rightRail);

    const rungs = Math.max(4, Math.floor(h / 0.72));
    const rungGeo = this._trackGeo(new THREE.BoxGeometry(1.8, 0.14, 0.18));
    for (let i = 0; i < rungs; i++) {
      const ry = -h * 0.5 + 0.4 + (i / (rungs - 1)) * (h - 0.8);
      const rung = new THREE.Mesh(rungGeo, mat);
      rung.position.set(0, ry, 0);
      ladderGroup.add(rung);
    }

    const isX = facing === 'x';
    this.collision.addTrigger({
      kind: 'ladder',
      x,
      y: y + 0.35,
      z,
      w: isX ? 1.5 : 2.5,
      h: h + 1.0,
      d: isX ? 2.5 : 1.5,
      mesh: ladderGroup,
    });
  }

  _addJumpPad({ x, y, z, w = 3.0, d = 3.0, bounce = 21.5, color = '#c084fc' }) {
    const padMat = this.textures.createBlockMaterial('neon', color, 1, 1);
    const mesh = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(w, 0.35, d)), padMat);
    mesh.position.set(x, y, z);
    this.group.add(mesh);

    this.collision.addTrigger({
      kind: 'jumppad',
      x,
      y: y + 0.28,
      z,
      w,
      h: 0.75,
      d,
      bounce,
      mesh,
    });
  }

  _addCoin(x, y, z) {
    const geo = this._trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.16, 14));
    const mat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#ca8a04',
        emissiveIntensity: 0.5,
        metalness: 0.65,
        roughness: 0.22,
      })
    );
    const mesh = new THREE.Mesh(geo, mat);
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
      userData: { value: 15, mesh },
    });

    this.coins.push({ mesh, trigger, baseY: y, phase: Math.random() * Math.PI * 2 });
  }

  /**
   * Builds the volcanic crater floor (top at Y = 0.5) & high perimeter safety walls.
   */
  _buildArenaBase() {
    // Main Arena Floor (34x34, top at Y = 0.5)
    this._addSolidBlock({
      x: 0,
      y: -0.5,
      z: 0,
      w: 34,
      h: 2,
      d: 34,
      color: '#334155',
      texture: 'stud',
    });

    // High volcanic rim walls so players stay inside the arena
    const wallSpecs = [
      { x: 0, z: -17.5, w: 36, d: 1.2 },
      { x: 0, z: 17.5, w: 36, d: 1.2 },
      { x: -17.5, z: 0, w: 1.2, d: 34 },
      { x: 17.5, z: 0, w: 1.2, d: 34 },
    ];
    wallSpecs.forEach((ws) => {
      this._addSolidBlock({
        x: ws.x,
        y: 11,
        z: ws.z,
        w: ws.w,
        h: 23,
        d: ws.d,
        color: '#1e293b',
        texture: 'stud',
      });
    });

    // Glowing arena sign at the top
    const signTex = this.textures.createSignTexture(
      'FLOOR IS LAVA ARENA',
      'CLIMB HIGH BEFORE THE MAGMA RISES!',
      '#0f172a',
      '#f97316'
    );
    const signMat = this._trackMat(new THREE.SpriteMaterial({ map: signTex, transparent: true }));
    const sign = new THREE.Sprite(signMat);
    sign.scale.set(8.2, 2.5, 1);
    sign.position.set(0, 26.2, 0);
    this.group.add(sign);
  }

  /**
   * Builds a 4-tier spiral climbable sanctuary tower with multiple paths,
   * ladders, stepping blocks, jump pads, and a golden Summit Sanctuary at Y = 19.5.
   */
  _buildTowerTiers() {
    // Central structural stone core pillar (support column)
    this._addSolidBlock({
      x: 0,
      y: 9.5,
      z: 0,
      w: 5.5,
      h: 18,
      d: 5.5,
      color: '#475569',
      texture: 'stud',
    });

    // --- TIER 1 (Y top = 4.5) ---
    // North & South access stairs from ground floor
    this._addSolidBlock({ x: -8, y: 1.3, z: 6, w: 4, h: 1.6, d: 3.4, color: '#64748b', texture: 'stud' });
    this._addSolidBlock({ x: -10.5, y: 2.5, z: 2, w: 4, h: 1.6, d: 4, color: '#38bdf8', texture: 'stud' });
    this._addSolidBlock({ x: -10.5, y: 4.0, z: -4, w: 6.5, h: 1.0, d: 8, color: '#0ea5e9', texture: 'stud' });

    // East route with jump pad
    this._addJumpPad({ x: 10, y: 0.68, z: 6, bounce: 19.5, color: '#38bdf8' });
    this._addSolidBlock({ x: 10.5, y: 4.0, z: 0, w: 6.5, h: 1.0, d: 10, color: '#0ea5e9', texture: 'stud' });

    // South-North bridge connecting Tier 1 decks
    this._addSolidBlock({ x: 0, y: 4.0, z: -10.5, w: 15, h: 1.0, d: 5.5, color: '#38bdf8', texture: 'stud' });

    // --- TIER 2 (Y top = 9.5) ---
    // Steps from Tier 1 North Deck up to Tier 2 East Deck
    this._addSolidBlock({ x: 8.5, y: 5.8, z: -10.5, w: 3.8, h: 1.0, d: 3.8, color: '#22c55e', texture: 'stud' });
    this._addSolidBlock({ x: 11.2, y: 7.4, z: -6.5, w: 3.8, h: 1.0, d: 3.8, color: '#22c55e', texture: 'stud' });
    this._addSolidBlock({ x: 10.5, y: 9.0, z: 1.5, w: 6.2, h: 1.0, d: 11.5, color: '#10b981', texture: 'stud' });

    // Tier 2 South Deck & West Ladder shortcut
    this._addSolidBlock({ x: 0, y: 9.0, z: 10.5, w: 16, h: 1.0, d: 5.2, color: '#10b981', texture: 'stud' });
    this._addSolidBlock({ x: -10.5, y: 9.0, z: 2.5, w: 5.8, h: 1.0, d: 11, color: '#059669', texture: 'stud' });
    this._addLadder({ x: -10.5, y: 6.7, z: -3.2, h: 5.2, color: '#facc15', facing: 'z' });

    // --- TIER 3 (Y top = 14.5) ---
    // Bounce Pad shortcut on Tier 2 South Deck
    this._addJumpPad({ x: 0, y: 9.68, z: 10.5, bounce: 21.5, color: '#c084fc' });

    // Stepping spiral on West side up to Tier 3
    this._addSolidBlock({ x: -10.5, y: 11.0, z: -5.5, w: 4.2, h: 1.0, d: 4.2, color: '#a855f7', texture: 'neon' });
    this._addSolidBlock({ x: -8.0, y: 12.6, z: -10.5, w: 4.4, h: 1.0, d: 4.4, color: '#a855f7', texture: 'neon' });

    // Tier 3 Perimeter Catwalks
    this._addSolidBlock({ x: 0, y: 14.0, z: -10.5, w: 14, h: 1.0, d: 5.2, color: '#9333ea', texture: 'neon' });
    this._addSolidBlock({ x: 9.5, y: 14.0, z: 0, w: 5.2, h: 1.0, d: 15, color: '#9333ea', texture: 'neon' });
    this._addSolidBlock({ x: 0, y: 14.0, z: 10.0, w: 13, h: 1.0, d: 4.8, color: '#7e22ce', texture: 'neon' });

    // --- SUMMIT SANCTUARY (Y top = 19.5 — Safe above max lava Y = 17.2!) ---
    this._addSolidBlock({ x: 5.5, y: 16.0, z: 7.5, w: 3.6, h: 1.0, d: 3.6, color: '#facc15', texture: 'stud' });
    this._addSolidBlock({ x: 2.2, y: 17.6, z: 5.2, w: 3.6, h: 1.0, d: 3.6, color: '#facc15', texture: 'stud' });

    // Central Ladder up the stone core pillar from Tier 3 North to Summit
    this._addLadder({ x: 0, y: 16.8, z: -3.0, h: 5.6, color: '#facc15', facing: 'z' });

    // Main Golden Summit Crown Deck (centered above core pillar, Y = 19.0 -> top at 19.5)
    this._addSolidBlock({
      x: 0,
      y: 19.0,
      z: 0,
      w: 10.5,
      h: 1.0,
      d: 10.5,
      color: '#facc15',
      texture: 'checker',
    });

    // Bonus StarCoins on upper tiers and Summit
    this._addCoin(-10.5, 5.6, -4);
    this._addCoin(10.5, 10.6, 1.5);
    this._addCoin(0, 15.6, -10.5);
    this._addCoin(-3.0, 20.8, 0);
    this._addCoin(3.0, 20.8, 0);

    // Ordered climbing waypoints for competing AI bots
    this.botWaypoints = [
      { x: -8, y: 2.1, z: 6 },
      { x: -10.5, y: 3.3, z: 2 },
      { x: -10.5, y: 4.5, z: -4 },
      { x: 0, y: 4.5, z: -10.5 },
      { x: 8.5, y: 6.3, z: -10.5 },
      { x: 11.2, y: 7.9, z: -6.5 },
      { x: 10.5, y: 9.5, z: 1.5 },
      { x: 0, y: 9.5, z: 10.5 },
      { x: -10.5, y: 9.5, z: 2.5 },
      { x: -10.5, y: 11.5, z: -5.5 },
      { x: -8.0, y: 13.1, z: -10.5 },
      { x: 0, y: 14.5, z: -10.5 },
      { x: 9.5, y: 14.5, z: 0 },
      { x: 5.5, y: 16.5, z: 7.5 },
      { x: 2.2, y: 18.1, z: 5.2 },
      { x: 0, y: 19.5, z: 0 },
    ];

    // Valid target decks where sky meteors can land
    this.meteorTargets = [
      { x: -10.5, y: 4.55, z: -4 },
      { x: 10.5, y: 4.55, z: 0 },
      { x: 0, y: 4.55, z: -10.5 },
      { x: 10.5, y: 9.55, z: 1.5 },
      { x: 0, y: 9.55, z: 10.5 },
      { x: -10.5, y: 9.55, z: 2.5 },
      { x: 0, y: 14.55, z: -10.5 },
      { x: 9.5, y: 14.55, z: 0 },
      { x: 0, y: 19.55, z: 0 },
      { x: -2.8, y: 19.55, z: 2.5 },
      { x: 2.8, y: 19.55, z: -2.5 },
    ];
  }

  /**
   * Builds the glowing rising magma plane & dynamic lava trigger collider.
   */
  _buildLavaPlane() {
    const lavaGeo = this._trackGeo(new THREE.BoxGeometry(33.6, 1.4, 33.6));
    const lavaMat = this.textures.createBlockMaterial('lava', '#f97316', 6, 6);
    this.lavaMesh = new THREE.Mesh(lavaGeo, lavaMat);
    this.lavaMesh.position.set(0, this.lavaStartY - 0.7, 0);
    this.group.add(this.lavaMesh);

    this.lavaTrigger = this.collision.addTrigger({
      id: 'arena_rising_lava',
      kind: 'lava',
      x: 0,
      y: this.lavaStartY - 0.7,
      z: 0,
      w: 33.6,
      h: 1.4,
      d: 33.6,
      mesh: this.lavaMesh,
    });
  }

  getBotWaypoints() {
    return this.botWaypoints;
  }

  getLavaY() {
    return this.lavaY;
  }

  markPlayerEliminated() {
    this.playerEliminated = true;
    this.winStreak = 0;
  }

  /**
   * Starts a fresh survival round (resets lava, meteors, coins & round timers).
   */
  startNewRound(incrementNumber = false) {
    if (incrementNumber) {
      this.roundNumber += 1;
    }
    this.phase = 'countdown';
    this.phaseTimer = 6.0;
    this.lavaY = this.lavaStartY;
    this.playerSurvivedThisRound = false;
    this.playerEliminated = false;
    this.meteorSpawnTimer = 2.0;

    this._syncLavaTransform();
    this._clearMeteors();

    // Reactivate summit coins every new round
    this.coins.forEach((c) => {
      c.trigger.active = true;
      c.mesh.visible = true;
    });
  }

  _syncLavaTransform() {
    const centerY = this.lavaY - 0.7;
    this.lavaMesh.position.y = centerY;
    this.lavaTrigger.y = centerY;
  }

  _spawnMeteor() {
    if (this.meteorTargets.length === 0) return;
    const spot = this.meteorTargets[Math.floor(Math.random() * this.meteorTargets.length)];
    const tx = spot.x + (Math.random() - 0.5) * 2.2;
    const tz = spot.z + (Math.random() - 0.5) * 2.2;
    const ty = spot.y;

    const ring = new THREE.Mesh(this.warningGeo, this.warningMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(tx, ty + 0.05, tz);
    this.group.add(ring);

    const rock = new THREE.Mesh(this.meteorGeo, this.meteorMat);
    rock.position.set(tx, ty + 26, tz);
    rock.visible = false;
    this.group.add(rock);

    this.meteors.push({
      ring,
      rock,
      tx,
      ty,
      tz,
      warnTime: 1.15,
      falling: false,
      vy: -24,
    });
  }

  _clearMeteors() {
    this.meteors.forEach((m) => {
      this.group.remove(m.ring);
      this.group.remove(m.rock);
    });
    this.meteors = [];
  }

  getHudState() {
    return {
      phase: this.phase,
      timeLeft: Math.max(0, Math.ceil(this.phaseTimer)),
      lavaHeight: Math.max(0, Math.round(this.lavaY)),
      roundNumber: this.roundNumber,
      winStreak: this.winStreak,
    };
  }

  /**
   * Advances round countdown, rising lava, falling meteors & survival reward checks.
   */
  update(dt, playerPos, onEvent = null) {
    this.elapsed += dt;

    // Spin floating coins
    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i];
      if (!c.trigger.active) continue;
      c.mesh.rotation.z += dt * 3;
      c.mesh.position.y = c.baseY + Math.sin(this.elapsed * 3.5 + c.phase) * 0.22;
    }

    // Round phase state machine
    if (this.phase === 'countdown') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.phase = 'rising';
        this.phaseTimer = this.lavaRiseDuration;
        if (onEvent) onEvent({ type: 'lava_started', round: this.roundNumber });
      }
    } else if (this.phase === 'rising') {
      this.phaseTimer -= dt;
      const progress = Math.min(1, 1 - this.phaseTimer / this.lavaRiseDuration);
      this.lavaY = this.lavaStartY + (this.lavaMaxY - this.lavaStartY) * progress;
      this._syncLavaTransform();

      // Spawn falling meteors periodically
      this.meteorSpawnTimer -= dt;
      if (this.meteorSpawnTimer <= 0) {
        this.meteorSpawnTimer = Math.max(1.1, 2.3 - this.roundNumber * 0.12);
        this._spawnMeteor();
      }

      if (this.phaseTimer <= 0) {
        this.phase = 'intermission';
        this.phaseTimer = 4.5;
        this._clearMeteors();

        if (!this.playerEliminated && !this.playerSurvivedThisRound) {
          this.playerSurvivedThisRound = true;
          this.winStreak += 1;
          const reward = 55 + Math.min(100, this.winStreak * 15);
          if (this.particles && playerPos) {
            this.particles.emitConfetti(playerPos, 38);
          }
          if (this.audio) this.audio.playVictory();
          if (onEvent) {
            onEvent({
              type: 'round_survived',
              reward,
              winStreak: this.winStreak,
              round: this.roundNumber,
            });
          }
        }
      }
    } else if (this.phase === 'intermission') {
      this.phaseTimer -= dt;
      // Gently drain lava back down between rounds
      this.lavaY = Math.max(this.lavaStartY, this.lavaY - dt * 9);
      this._syncLavaTransform();

      if (this.phaseTimer <= 0) {
        this.startNewRound(true);
        if (onEvent) onEvent({ type: 'new_round', round: this.roundNumber });
      }
    }

    // Update active falling meteors
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      if (!m.falling) {
        m.warnTime -= dt;
        const pulse = 1 + Math.sin(this.elapsed * 16) * 0.16;
        m.ring.scale.set(pulse, pulse, 1);
        if (m.warnTime <= 0) {
          m.falling = true;
          m.rock.visible = true;
        }
      } else {
        m.rock.position.y += m.vy * dt;
        m.rock.rotation.x += dt * 5;
        m.rock.rotation.z += dt * 4;

        if (m.rock.position.y <= m.ty + 0.6) {
          // Impact explosion
          const impactPos = new THREE.Vector3(m.tx, m.ty + 0.4, m.tz);
          if (this.particles) this.particles.emitLavaSplash(impactPos);

          // Check direct player meteor hit
          if (playerPos && !this.playerEliminated) {
            const dist = Math.hypot(playerPos.x - m.tx, playerPos.z - m.tz);
            const dy = Math.abs(playerPos.y - m.ty);
            if (dist < 1.85 && dy < 2.2) {
              if (onEvent) onEvent({ type: 'meteor_hit', pos: impactPos });
            }
          }

          this.group.remove(m.ring);
          this.group.remove(m.rock);
          this.meteors.splice(i, 1);
        }
      }
    }
  }

  dispose() {
    this._clearMeteors();
    this.scene.remove(this.group);
    this.ownedGeometries.forEach((g) => g.dispose());
    this.ownedMaterials.forEach((m) => m.dispose());
    this.ownedGeometries = [];
    this.ownedMaterials = [];
    this.coins = [];
  }
}
