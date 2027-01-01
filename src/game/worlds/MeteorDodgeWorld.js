import * as THREE from 'three';

const STORM_WAVE_DURATION = 22.0;

/**
 * Game 6: Meteor Storm Island
 * Survive intensifying waves of blazing meteors, Mega Meteors, and temporary
 * molten lava craters across a floating island arena.
 */
export class MeteorDodgeWorld {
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

    this.spawnPoint = { x: 0, y: 0.75, z: 6.5, yaw: Math.PI };
    this.voidY = -14;

    this.meteors = [];
    this.puddles = [];
    this.coins = [];

    this.wave = 1;
    this.streak = 0;
    this.phase = 'prepare'; // 'prepare' | 'storm'
    this.timer = 3.0;
    this.spawnTimer = 1.0;
    this.hitCooldown = 0;
    this.elapsed = 0;

    // Shared meteor, warning ring & lava puddle meshes
    this.meteorGeo = this._trackGeo(new THREE.DodecahedronGeometry(1.0, 0));
    this.meteorMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ef4444',
        emissive: '#f97316',
        emissiveIntensity: 0.9,
        roughness: 0.3,
      })
    );
    this.megaMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#ea580c',
        emissiveIntensity: 1.0,
        roughness: 0.2,
      })
    );
    this.ringGeo = this._trackGeo(new THREE.RingGeometry(0.7, 1.0, 24));
    this.ringMat = this._trackMat(
      new THREE.MeshBasicMaterial({
        color: '#ef4444',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.82,
      })
    );
    this.puddleGeo = this._trackGeo(new THREE.CylinderGeometry(1.0, 1.0, 0.14, 18));
    this.puddleMat = this.textures.createBlockMaterial('lava', '#f97316', 2, 2);

    this._buildStormIsland();
    this._buildBonusCoins();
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

  _buildStormIsland() {
    // Primary 26x26 Floating Storm Island (top at Y = 0.5)
    const floorGeo = this._trackGeo(new THREE.BoxGeometry(26, 2, 26));
    const floorMat = this.textures.createBlockMaterial('stud', '#334155', 10, 10);
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.set(0, -0.5, 0);
    floorMesh.receiveShadow = true;
    this.group.add(floorMesh);

    this.collision.addSolid({
      id: 'meteor_island_floor',
      x: 0,
      y: -0.5,
      z: 0,
      w: 26,
      h: 2,
      d: 26,
      tag: 'block',
      mesh: floorMesh,
    });

    // Sculpted Volcanic Under-Island Tiers (decorative)
    const rockMat = this.textures.createBlockMaterial('stud', '#57534e', 4, 4);
    const r1 = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(19, 2.5, 19)), rockMat);
    r1.position.set(0, -2.7, 0);
    const r2 = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(11, 2.2, 11)), rockMat);
    r2.position.set(0, -5.0, 0);
    this.group.add(r1, r2);

    // 4 Corner Jump-Pad Decks (help leap cleanly over lava puddles)
    const padMat = this.textures.createBlockMaterial('neon', '#fb923c', 1, 1);
    [
      [-9.5, -9.5],
      [9.5, -9.5],
      [-9.5, 9.5],
      [9.5, 9.5],
    ].forEach(([px, pz], idx) => {
      const pad = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(2.6, 0.25, 2.6)), padMat);
      pad.position.set(px, 0.62, pz);
      this.group.add(pad);

      this.collision.addTrigger({
        id: `meteor_jumppad_${idx}`,
        kind: 'jumppad',
        x: px,
        y: 0.9,
        z: pz,
        w: 2.6,
        h: 0.7,
        d: 2.6,
        bounce: 19.5,
        mesh: pad,
      });
    });

    // 4 Cardinal Speed Boost Strips
    const speedMat = this.textures.createBlockMaterial('neon', '#34d399', 1, 1);
    [
      [0, -10.5],
      [0, 10.5],
      [-10.5, 0],
      [10.5, 0],
    ].forEach(([sx, sz], idx) => {
      const strip = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(2.8, 0.16, 2.8)), speedMat);
      strip.position.set(sx, 0.58, sz);
      this.group.add(strip);

      this.collision.addTrigger({
        id: `meteor_speed_${idx}`,
        kind: 'speedpad',
        x: sx,
        y: 0.85,
        z: sz,
        w: 2.8,
        h: 0.75,
        d: 2.8,
        mesh: strip,
      });
    });

    // Overhead Storm Sign
    const signTex = this.textures.createSignTexture(
      'METEOR STORM ISLAND',
      'DODGE RED TARGET ZONES & MOLTEN CRATERS!',
      '#0f172a',
      '#fb923c'
    );
    const sign = new THREE.Sprite(
      this._trackMat(new THREE.SpriteMaterial({ map: signTex, transparent: true }))
    );
    sign.scale.set(9.2, 2.6, 1);
    sign.position.set(0, 10.5, -12.5);
    this.group.add(sign);
  }

  _buildBonusCoins() {
    const coinGeo = this._trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.16, 14));
    const coinMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#ca8a04',
        emissiveIntensity: 0.55,
        metalness: 0.68,
        roughness: 0.2,
      })
    );

    const spots = [
      [0, 1.7, 0],
      [-6.5, 1.7, -5.5],
      [6.5, 1.7, -5.5],
      [-6.5, 1.7, 5.5],
      [6.5, 1.7, 5.5],
    ];

    spots.forEach(([x, y, z], idx) => {
      const mesh = new THREE.Mesh(coinGeo, coinMat);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(x, y, z);
      this.group.add(mesh);

      const trigger = this.collision.addTrigger({
        id: `meteor_coin_${idx}`,
        kind: 'coin',
        x,
        y,
        z,
        w: 1.4,
        h: 1.5,
        d: 1.4,
        mesh,
        userData: { value: 10, mesh },
      });

      this.coins.push({ mesh, trigger, baseY: y, phase: idx, respawnTimer: 0 });
    });
  }

  _spawnMeteor(playerPos) {
    const isMega = this.wave >= 2 && Math.random() < 0.28;
    const radius = isMega ? 3.1 : 1.95;

    // 45% chance to aim loosely near player so camping in one spot doesn't work
    let tx;
    let tz;
    if (playerPos && Math.random() < 0.45) {
      tx = Math.max(-11, Math.min(11, playerPos.x + (Math.random() - 0.5) * 6.5));
      tz = Math.max(-11, Math.min(11, playerPos.z + (Math.random() - 0.5) * 6.5));
    } else {
      tx = (Math.random() - 0.5) * 22;
      tz = (Math.random() - 0.5) * 22;
    }

    const ring = new THREE.Mesh(this.ringGeo, this.ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.scale.set(radius, radius, 1);
    ring.position.set(tx, 0.55, tz);
    this.group.add(ring);

    const rock = new THREE.Mesh(this.meteorGeo, isMega ? this.megaMat : this.meteorMat);
    const rockScale = isMega ? 1.55 : 0.95;
    rock.scale.set(rockScale, rockScale, rockScale);
    rock.position.set(tx, 29, tz);
    rock.visible = false;
    this.group.add(rock);

    const warnTime = Math.max(0.72, 1.18 - (this.wave - 1) * 0.08);
    this.meteors.push({
      ring,
      rock,
      tx,
      tz,
      radius,
      isMega,
      warnTime,
      falling: false,
      vy: isMega ? -24 : -29,
      trailTick: 0,
    });
  }

  _spawnLavaPuddle(x, z, radius) {
    // Limit active puddles to 7 for crisp readability & performance
    if (this.puddles.length >= 7) {
      const oldest = this.puddles.shift();
      this.group.remove(oldest.mesh);
    }

    const puddle = new THREE.Mesh(this.puddleGeo, this.puddleMat);
    puddle.scale.set(radius * 0.78, 1, radius * 0.78);
    puddle.position.set(x, 0.55, z);
    this.group.add(puddle);

    this.puddles.push({
      mesh: puddle,
      x,
      z,
      radius: radius * 0.72,
      life: 4.5,
    });
  }

  _clearHazards() {
    this.meteors.forEach((m) => {
      this.group.remove(m.ring);
      this.group.remove(m.rock);
    });
    this.meteors = [];

    this.puddles.forEach((p) => {
      this.group.remove(p.mesh);
    });
    this.puddles = [];
  }

  onPlayerHazard() {
    this.wave = 1;
    this.streak = 0;
    this.phase = 'prepare';
    this.timer = 2.6;
    this.hitCooldown = 1.0;
    this._clearHazards();
  }

  getHudState() {
    return {
      badge: `METEOR STORM • WAVE ${this.wave}`,
      primary:
        this.phase === 'prepare'
          ? `Storm Incoming: ${Math.ceil(this.timer)}s`
          : `Survive: ${Math.ceil(this.timer)}s`,
      secondary: `Streak: ${this.streak}`,
      accent: '#fb923c',
    };
  }

  update(dt, playerPos, onEvent = null) {
    this.elapsed += dt;
    if (this.hitCooldown > 0) {
      this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    }

    // Animate & respawn bonus StarCoins
    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i];
      if (!c.trigger.active) {
        c.respawnTimer += dt;
        if (c.respawnTimer >= 10.0) {
          c.respawnTimer = 0;
          c.trigger.active = true;
          c.mesh.visible = true;
        }
      } else {
        c.mesh.rotation.z += dt * 3;
        c.mesh.position.y = c.baseY + Math.sin(this.elapsed * 3.4 + c.phase) * 0.22;
      }
    }

    // Update temporary molten puddles
    for (let i = this.puddles.length - 1; i >= 0; i--) {
      const p = this.puddles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.group.remove(p.mesh);
        this.puddles.splice(i, 1);
        continue;
      }

      if (playerPos && this.hitCooldown <= 0 && playerPos.y < 1.15) {
        const dist = Math.hypot(playerPos.x - p.x, playerPos.z - p.z);
        if (dist < p.radius + 0.25) {
          this.hitCooldown = 1.0;
          if (onEvent) onEvent({ type: 'hazard', pos: playerPos.clone(), reason: 'lava' });
          return;
        }
      }
    }

    // Update active falling meteors
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      if (!m.falling) {
        m.warnTime -= dt;
        const pulse = m.radius * (1 + Math.sin(this.elapsed * 18) * 0.12);
        m.ring.scale.set(pulse, pulse, 1);
        if (m.warnTime <= 0) {
          m.falling = true;
          m.rock.visible = true;
        }
      } else {
        m.rock.position.y += m.vy * dt;
        m.rock.rotation.x += dt * 5;
        m.rock.rotation.z += dt * 4;

        m.trailTick += dt;
        if (this.particles && m.trailTick >= 0.06) {
          m.trailTick = 0;
          this.particles.emitTrail(m.rock.position, m.isMega ? '#facc15' : '#f97316');
        }

        if (m.rock.position.y <= 0.9) {
          const impactPos = new THREE.Vector3(m.tx, 0.7, m.tz);
          if (this.particles) this.particles.emitLavaSplash(impactPos);

          if (this.wave >= 3 || m.isMega) {
            this._spawnLavaPuddle(m.tx, m.tz, m.radius);
          }

          if (playerPos && this.hitCooldown <= 0) {
            const dist = Math.hypot(playerPos.x - m.tx, playerPos.z - m.tz);
            if (dist < m.radius + 0.2 && playerPos.y < 2.8) {
              this.hitCooldown = 1.0;
              if (onEvent) onEvent({ type: 'hazard', pos: impactPos, reason: 'lava' });
            }
          }

          this.group.remove(m.ring);
          this.group.remove(m.rock);
          this.meteors.splice(i, 1);
        }
      }
    }

    // Wave state machine
    this.timer -= dt;
    if (this.phase === 'prepare') {
      if (this.timer <= 0) {
        this.phase = 'storm';
        this.timer = STORM_WAVE_DURATION;
        this.spawnTimer = 0.4;
        if (this.audio) this.audio.playPortal();
        if (onEvent) {
          onEvent({
            type: 'toast',
            message:
              this.wave >= 3
                ? `Wave ${this.wave}: Mega Meteors & Molten Craters!`
                : `Wave ${this.wave}: Meteor Storm Incoming!`,
            tone: 'coral',
          });
        }
      }
    } else if (this.phase === 'storm') {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this._spawnMeteor(playerPos);
        // Faster meteor cadence each wave (1.05s down to 0.36s)
        this.spawnTimer = Math.max(0.36, 1.05 - (this.wave - 1) * 0.12);
      }

      if (this.timer <= 0) {
        this.streak += 1;
        const reward = 35 + Math.min(95, this.streak * 10);
        this.wave += 1;
        this.phase = 'prepare';
        this.timer = 3.0;
        this._clearHazards();

        if (this.particles && playerPos) this.particles.emitConfetti(playerPos, 34);
        if (this.audio) this.audio.playCheckpoint();
        if (onEvent) {
          onEvent({
            type: 'reward',
            coins: reward,
            message: `Storm Survived! Streak x${this.streak} (+${reward} StarCoins)`,
            tone: 'gold',
          });
        }
      }
    }
  }

  dispose() {
    this._clearHazards();
    this.scene.remove(this.group);
    this.ownedGeometries.forEach((g) => g.dispose());
    this.ownedMaterials.forEach((m) => m.dispose());
    this.ownedGeometries = [];
    this.ownedMaterials = [];
    this.coins = [];
  }
}
