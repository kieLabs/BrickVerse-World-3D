import * as THREE from 'three';
import { BlockyAvatar } from '../entities/BlockyAvatar';
import { BOT_ROSTER } from '@/data/botNames';

const RACE_START_Z = 7.5;
const RACE_FINISH_Z = -182;

/**
 * Game 10: Bot Parkour Race
 * Sprint head-to-head against 6 animated 3D AI Bot Racers across a 190-meter obstacle course
 * featuring a Countdown Gate, Lava Hurdles, Turbo Conveyors, Bounce Canyon, Sweepers & Glacier Sprint!
 */
export class BotRaceWorld {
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

    this.spawnPoint = { x: 0, y: 0.75, z: RACE_START_Z, yaw: Math.PI };
    this.activeCheckpoint = { ...this.spawnPoint };
    this.voidY = -14;

    this.gateMesh = null;
    this.gateCollider = null;
    this.spinners = [];
    this.coins = [];
    this.racers = [];

    this.phase = 'countdown'; // 'countdown' | 'racing' | 'finished'
    this.countdownTimer = 3.5;
    this.raceTime = 0;
    this.wins = 0;
    this.playerRank = 1;
    this.progressPct = 0;
    this.victoryCooldown = 0;
    this.elapsed = 0;

    this._buildRaceTrack();
    this._spawnAIRacers();
    this._resetRace();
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

  getSpawnPoint() {
    return { ...this.activeCheckpoint };
  }

  _addTrackBlock({
    x,
    y,
    z,
    w,
    h,
    d,
    color = '#334155',
    texture = 'stud',
    surface = 'normal',
    conveyorDir = null,
    conveyorForce = 0,
    solid = true,
  }) {
    const repX = Math.max(1, Math.round(w / 2.5));
    const repZ = Math.max(1, Math.round(d / 2.5));
    const geo = this._trackGeo(new THREE.BoxGeometry(w, h, d));
    const mat = this.textures.createBlockMaterial(texture, color, repX, repZ);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    if (solid) {
      this.collision.addSolid({
        x,
        y,
        z,
        w,
        h,
        d,
        surface,
        conveyorDir,
        conveyorForce,
        tag: 'race_track',
        mesh,
      });
    }
    return mesh;
  }

  _addLavaStrip(x, y, z, w, d) {
    const geo = this._trackGeo(new THREE.BoxGeometry(w, 0.36, d));
    const mat = this.textures.createBlockMaterial('lava', '#f97316', Math.max(1, Math.round(w / 2)), 1);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    this.group.add(mesh);

    this.collision.addTrigger({
      kind: 'lava',
      x,
      y: y + 0.08,
      z,
      w: Math.max(0.4, w - 0.14),
      h: 0.55,
      d: Math.max(0.4, d - 0.14),
      mesh,
    });
  }

  _addSpeedPad(x, y, z, w, d) {
    const padMat = this.textures.createBlockMaterial('neon', '#34d399', 1, 1);
    const mesh = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(w, 0.18, d)), padMat);
    mesh.position.set(x, y, z);
    this.group.add(mesh);

    this.collision.addTrigger({
      kind: 'speedpad',
      x,
      y: y + 0.35,
      z,
      w,
      h: 0.9,
      d,
      mesh,
    });
  }

  _addJumpPad(x, y, z, w, d, bounce = 20.5) {
    const padMat = this.textures.createBlockMaterial('neon', '#c084fc', 1, 1);
    const mesh = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(w, 0.28, d)), padMat);
    mesh.position.set(x, y, z);
    this.group.add(mesh);

    this.collision.addTrigger({
      kind: 'jumppad',
      x,
      y: y + 0.3,
      z,
      w,
      h: 0.78,
      d,
      bounce,
      mesh,
    });
  }

  _addSpinner(x, y, z, length, speed) {
    const barMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f43f5e',
        emissive: '#e11d48',
        emissiveIntensity: 0.75,
      })
    );
    const bar = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(length, 0.52, 0.52)), barMat);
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
      w: 1.5,
      h: 1.6,
      d: 1.5,
      mesh,
      userData: { value: 10, mesh },
    });
    this.coins.push({ mesh, trigger, baseY: y, phase: Math.random() * Math.PI * 2 });
  }

  _buildRaceTrack() {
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

    // --- START LINE GRID (z: +11 to +2, top at Y = 0.5) ---
    this._addTrackBlock({ x: 0, y: 0, z: 6.5, w: 14.5, h: 1.0, d: 9.0, color: '#1e293b', texture: 'checker' });

    // Start Banner Arch
    const archMat = this._trackMat(new THREE.MeshStandardMaterial({ color: '#f43f5e', emissive: '#e11d48', emissiveIntensity: 0.6 }));
    const lPost = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.8, 5.5, 0.8)), archMat);
    lPost.position.set(-7.0, 3.2, 3.6);
    const rPost = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.8, 5.5, 0.8)), archMat);
    rPost.position.set(7.0, 3.2, 3.6);
    this.group.add(lPost, rPost);

    const startTex = this.textures.createSignTexture(
      'BOT PARKOUR RACE',
      'BEAT 6 AI RACERS TO THE FINISH ARCH!',
      '#0f172a',
      '#f43f5e'
    );
    const startSign = new THREE.Sprite(
      this._trackMat(new THREE.SpriteMaterial({ map: startTex, transparent: true }))
    );
    startSign.scale.set(9.0, 2.5, 1);
    startSign.position.set(0, 6.8, 3.6);
    this.group.add(startSign);

    // Translucent Countdown Start Gate (blocks early start until GO!)
    const gateMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ef4444',
        emissive: '#dc2626',
        emissiveIntensity: 0.8,
        transparent: true,
        opacity: 0.55,
      })
    );
    this.gateMesh = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(14.5, 3.4, 0.5)), gateMat);
    this.gateMesh.position.set(0, 2.2, 3.6);
    this.group.add(this.gateMesh);

    this.gateCollider = this.collision.addSolid({
      id: 'race_start_gate',
      x: 0,
      y: 2.2,
      z: 3.6,
      w: 14.5,
      h: 3.4,
      d: 0.5,
      tag: 'start_gate',
      mesh: this.gateMesh,
    });

    // --- SECTION 1: Hurdle Sprint (z: +2 to -36) ---
    this._addTrackBlock({ x: 0, y: 0, z: -17, w: 13.5, h: 1.0, d: 38, color: '#334155', texture: 'stud' });
    this._addLavaStrip(0, 0.65, -7, 13.2, 1.4);
    this._addCoin(0, 2.4, -7, coinGeo, coinMat);
    this._addLavaStrip(0, 0.65, -18, 13.2, 1.6);
    this._addLavaStrip(0, 0.65, -29, 13.2, 1.6);
    this._addCoin(-3.5, 2.4, -29, coinGeo, coinMat);
    this._addCoin(3.5, 2.4, -29, coinGeo, coinMat);

    // --- SECTION 2: Turbo Conveyor & Boost Straight (z: -36 to -70) ---
    this._addTrackBlock({
      x: 0,
      y: 0,
      z: -53,
      w: 13.5,
      h: 1.0,
      d: 34,
      color: '#16a34a',
      texture: 'conveyor',
      surface: 'conveyor',
      conveyorDir: [0, -1],
      conveyorForce: 5.5,
    });
    this._addSpeedPad(-4.0, 0.58, -42, 3.2, 4.0);
    this._addSpeedPad(4.0, 0.58, -42, 3.2, 4.0);
    // Low obstacle pillar down center
    this._addTrackBlock({ x: 0, y: 1.5, z: -53, w: 3.4, h: 2.0, d: 5.0, color: '#f43f5e', texture: 'neon' });
    this._addSpeedPad(0, 0.58, -64, 4.5, 4.0);

    // --- SECTION 3: Bounce Canyon (z: -70 to -102) ---
    // Launch deck at z=-72
    this._addTrackBlock({ x: 0, y: 0, z: -72, w: 13.5, h: 1.0, d: 6.0, color: '#475569', texture: 'stud' });
    this._addJumpPad(0, 0.62, -73.2, 11.5, 3.0, 20.5);
    this._addCoin(0, 4.6, -79, coinGeo, coinMat);
    // Mid-canyon stepping deck at z=-85 (Y = 2.0)
    this._addTrackBlock({ x: 0, y: 2.0, z: -85, w: 13.5, h: 1.0, d: 11.0, color: '#818cf8', texture: 'neon' });
    this._addJumpPad(0, 2.62, -88.8, 11.5, 2.8, 19.5);
    this._addCoin(-3.5, 6.2, -94, coinGeo, coinMat);
    this._addCoin(3.5, 6.2, -94, coinGeo, coinMat);

    // --- SECTION 4: Sweeper Bar Arena (z: -98 to -138, Y = 1.5) ---
    this._addTrackBlock({ x: 0, y: 1.5, z: -118, w: 14.0, h: 1.0, d: 40, color: '#334155', texture: 'stud' });
    this._addSpinner(0, 2.65, -109, 12.6, 1.9);
    this._addCoin(0, 4.2, -109, coinGeo, coinMat);
    this._addSpinner(0, 2.65, -126, 12.6, -2.15);
    this._addCoin(0, 4.2, -126, coinGeo, coinMat);

    // --- SECTION 5: Glacier Turbo Final Sprint (z: -138 to -176, Y = 0.5) ---
    this._addTrackBlock({
      x: 0,
      y: 0.5,
      z: -157,
      w: 13.5,
      h: 1.0,
      d: 38,
      color: '#bae6fd',
      texture: 'ice',
      surface: 'ice',
    });
    this._addSpeedPad(0, 1.09, -143, 5.2, 4.2);
    this._addLavaStrip(-3.5, 1.15, -155, 5.0, 1.5);
    this._addLavaStrip(3.5, 1.15, -166, 5.0, 1.5);
    this._addSpeedPad(0, 1.09, -172, 5.2, 3.6);

    // --- GRAND FINISH CHECKER DECK (z: -176 to -192, Y = 0.5) ---
    this._addTrackBlock({
      x: 0,
      y: 0.5,
      z: -184,
      w: 16.0,
      h: 1.2,
      d: 16.0,
      color: '#facc15',
      texture: 'checker',
    });

    // Finish Archway Pillars & Sign
    const goldMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#eab308',
        emissiveIntensity: 0.65,
        metalness: 0.7,
        roughness: 0.2,
      })
    );
    const fl = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(1.0, 6.4, 1.0)), goldMat);
    fl.position.set(-7.2, 4.2, RACE_FINISH_Z);
    const fr = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(1.0, 6.4, 1.0)), goldMat);
    fr.position.set(7.2, 4.2, RACE_FINISH_Z);
    const ftop = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(15.6, 1.0, 1.2)), goldMat);
    ftop.position.set(0, 7.2, RACE_FINISH_Z);
    this.group.add(fl, fr, ftop);

    const finTex = this.textures.createSignTexture(
      'FINISH LINE',
      '1ST PLACE WINS +160 STARCOINS!',
      '#0f172a',
      '#facc15'
    );
    const finSign = new THREE.Sprite(
      this._trackMat(new THREE.SpriteMaterial({ map: finTex, transparent: true }))
    );
    finSign.scale.set(7.8, 2.2, 1);
    finSign.position.set(0, 9.5, RACE_FINISH_Z);
    this.group.add(finSign);

    // Finish Gate Trigger
    this.collision.addTrigger({
      id: 'race_finish_goal',
      kind: 'trophy',
      x: 0,
      y: 3.0,
      z: RACE_FINISH_Z,
      w: 15.0,
      h: 5.5,
      d: 3.4,
      userData: { modeFinish: true },
    });
  }

  /**
   * Spawns 6 competitive 3D BlockyAvatar AI Bot Racers lined up across the starting grid.
   */
  _spawnAIRacers() {
    const laneX = [-5.4, -3.4, -1.6, 1.6, 3.4, 5.4];
    const baseSpeeds = [10.4, 11.2, 12.1, 11.6, 10.8, 12.5];

    for (let i = 0; i < 6; i++) {
      const profile = BOT_ROSTER[(i + 3) % BOT_ROSTER.length];
      const avatar = new BlockyAvatar(this.textures, {
        outfitId: profile.outfit,
        hatId: profile.hat,
        nameLabel: profile.name,
        nameAccent: '#f43f5e',
        castShadow: false,
      });
      this.group.add(avatar.root);

      this.racers.push({
        name: profile.name,
        avatar,
        laneX: laneX[i],
        baseSpeed: baseSpeeds[i],
        pos: new THREE.Vector3(laneX[i], 0.55, RACE_START_Z),
        velY: 0,
        finished: false,
        hopCooldown: 0,
        phase: i * 1.3,
      });
    }
  }

  /**
   * Returns track floor height at any Z coordinate so AI Bot Racers run and jump smoothly.
   */
  _getTrackFloorY(z) {
    if (z <= -138) return 1.05;
    if (z <= -98) return 2.05;
    if (z <= -79 && z >= -91) return 2.55;
    return 0.55;
  }

  _resetRace() {
    this.phase = 'countdown';
    this.countdownTimer = 3.5;
    this.raceTime = 0;
    this.playerRank = 1;
    this.progressPct = 0;
    this.activeCheckpoint = { ...this.spawnPoint };

    // Close Start Gate
    this.gateMesh.visible = true;
    this.gateCollider.active = true;

    // Reset all 6 AI Racers onto the starting grid
    this.racers.forEach((b) => {
      b.pos.set(b.laneX, 0.55, RACE_START_Z);
      b.velY = 0;
      b.finished = false;
      b.hopCooldown = 0;
    });

    // Reactivate all track coins
    this.coins.forEach((c) => {
      c.trigger.active = true;
      c.mesh.visible = true;
    });
  }

  _formatOrdinal(n) {
    if (n === 1) return '1st';
    if (n === 2) return '2nd';
    if (n === 3) return '3rd';
    return `${n}th`;
  }

  handleGoalReached() {
    if (this.victoryCooldown > 0) return null;
    this.victoryCooldown = 3.0;

    const place = this.playerRank;
    const reward = place === 1 ? 160 : place === 2 ? 110 : place === 3 ? 80 : 45;
    if (place === 1) this.wins += 1;

    if (this.particles) {
      this.particles.emitFirework({ x: 0, y: 6.5, z: RACE_FINISH_Z });
    }

    const finishSec = this.raceTime.toFixed(1);
    this._resetRace();

    return {
      reward,
      message: `Finished ${this._formatOrdinal(place)} in ${finishSec}s! +${reward} StarCoins — New Race Starting!`,
      respawn: true,
    };
  }

  stepPhysics(dt) {
    for (let i = 0; i < this.spinners.length; i++) {
      const sp = this.spinners[i];
      sp.collider.angle += sp.collider.speed * dt;
      sp.mesh.rotation.y = -sp.collider.angle;
    }
  }

  getHudState() {
    if (this.phase === 'countdown') {
      return {
        badge: `BOT RACE • WINS ${this.wins}`,
        primary: `START IN ${Math.max(1, Math.ceil(this.countdownTimer))}...`,
        secondary: `6 AI Racers Ready`,
        accent: '#f43f5e',
      };
    }

    return {
      badge: `RANK ${this._formatOrdinal(this.playerRank)} / 7`,
      primary: `${this.progressPct}% • ${this.raceTime.toFixed(1)}s`,
      secondary: `Wins: ${this.wins}`,
      accent: this.playerRank === 1 ? '#facc15' : '#f43f5e',
    };
  }

  update(dt, playerPos, onEvent = null) {
    this.elapsed += dt;
    if (this.victoryCooldown > 0) {
      this.victoryCooldown = Math.max(0, this.victoryCooldown - dt);
    }

    // Spin track coins
    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i];
      if (!c.trigger.active) continue;
      c.mesh.rotation.z += dt * 3;
      c.mesh.position.y = c.baseY + Math.sin(this.elapsed * 3.4 + c.phase) * 0.22;
    }

    // Update invisible mid-race recovery checkpoints & live rank
    if (playerPos && this.phase === 'racing') {
      if (playerPos.z < -136 && this.activeCheckpoint.z > -136) {
        this.activeCheckpoint = { x: 0, y: 1.5, z: -137, yaw: Math.PI };
      } else if (playerPos.z < -97 && this.activeCheckpoint.z > -97) {
        this.activeCheckpoint = { x: 0, y: 2.5, z: -99, yaw: Math.PI };
      } else if (playerPos.z < -36 && this.activeCheckpoint.z > -36) {
        this.activeCheckpoint = { x: 0, y: 1.0, z: -37, yaw: Math.PI };
      }

      const rawPct = (RACE_START_Z - playerPos.z) / (RACE_START_Z - RACE_FINISH_Z);
      this.progressPct = Math.max(0, Math.min(100, Math.round(rawPct * 100)));

      // Count how many bots are ahead (more negative Z)
      let ahead = 0;
      for (let i = 0; i < this.racers.length; i++) {
        if (this.racers[i].pos.z < playerPos.z) ahead += 1;
      }
      this.playerRank = ahead + 1;
    }

    // Countdown -> Racing transition
    if (this.phase === 'countdown') {
      this.countdownTimer -= dt;
      // Keep bots idling excitedly at starting gate
      for (let i = 0; i < this.racers.length; i++) {
        const b = this.racers[i];
        b.avatar.update(dt, b.pos, Math.PI, { state: 'idle', horizSpeed: 0, isSprinting: false });
      }

      if (this.countdownTimer <= 0) {
        this.phase = 'racing';
        this.gateMesh.visible = false;
        this.gateCollider.active = false;
        if (this.audio) this.audio.playBoost();
        if (onEvent) {
          onEvent({ type: 'toast', message: 'GO! SPRINT TO THE FINISH ARCH!', tone: 'emerald' });
        }
      }
      return;
    }

    // Active Race AI Bot Simulation
    this.raceTime += dt;
    const hurdleZs = [-7, -18, -29, -73, -89, -109, -126, -155, -166];

    for (let i = 0; i < this.racers.length; i++) {
      const b = this.racers[i];
      if (b.hopCooldown > 0) b.hopCooldown -= dt;

      if (b.finished) {
        b.avatar.update(dt, b.pos, 0, { state: 'emote_cheer', horizSpeed: 0, isSprinting: false });
        continue;
      }

      // Dynamic racing pace with realistic burst/slow variation & conveyor/ice speedups
      let speed = b.baseSpeed + Math.sin(this.elapsed * 1.4 + b.phase) * 1.6;
      if (b.pos.z <= -36 && b.pos.z >= -70) speed += 2.2;
      if (b.pos.z <= -138 && b.pos.z >= -176) speed += 1.8;

      b.pos.z -= speed * dt;

      // Subtle lane weave around central pillar at z = -53
      const targetX =
        b.pos.z < -46 && b.pos.z > -60 && Math.abs(b.laneX) < 2.2
          ? b.laneX < 0
            ? -3.5
            : 3.5
          : b.laneX;
      b.pos.x += (targetX - b.pos.x) * Math.min(1, 5 * dt);

      // Jump cleanly over hurdles, sweepers & canyon jump pads
      const floorY = this._getTrackFloorY(b.pos.z);
      const isGrounded = b.pos.y <= floorY + 0.05 && b.velY <= 0;

      if (isGrounded && b.hopCooldown <= 0) {
        for (let h = 0; h < hurdleZs.length; h++) {
          const dz = b.pos.z - hurdleZs[h];
          if (dz > 0.3 && dz < 2.2) {
            const isCanyonPad = hurdleZs[h] === -73 || hurdleZs[h] === -89;
            b.velY = isCanyonPad ? 16.5 : 11.2;
            b.hopCooldown = 0.65;
            break;
          }
        }
      }

      b.velY -= 30 * dt;
      b.pos.y += b.velY * dt;
      if (b.pos.y < floorY) {
        b.pos.y = floorY;
        b.velY = 0;
      }

      if (b.pos.z <= RACE_FINISH_Z - 1.5) {
        b.finished = true;
        b.pos.y = 1.1;
      }

      const animState = b.pos.y > floorY + 0.15 ? (b.velY > 0 ? 'jump' : 'fall') : 'run';
      b.avatar.update(dt, b.pos, Math.PI, {
        state: animState,
        horizSpeed: speed,
        isSprinting: true,
      });
    }
  }

  dispose() {
    this.racers.forEach((b) => {
      this.group.remove(b.avatar.root);
      b.avatar.dispose();
    });
    this.racers = [];
    this.scene.remove(this.group);
    this.ownedGeometries.forEach((g) => g.dispose());
    this.ownedMaterials.forEach((m) => m.dispose());
    this.ownedGeometries = [];
    this.ownedMaterials = [];
    this.spinners = [];
    this.coins = [];
  }
}
