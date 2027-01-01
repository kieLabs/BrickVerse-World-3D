import * as THREE from 'three';

const START_Z = 6;
const FINISH_Z = -202;

/**
 * Game 7: Glacier Ice Slalom
 * High-speed downhill icy obstacle track using low-friction ice physics,
 * neon slalom gates, split twin routes, canyon jump ramp, frost sweepers & lodge finish.
 */
export class IceSlalomWorld {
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

    this.spawnPoint = { x: 0, y: 15.25, z: START_Z, yaw: Math.PI };
    this.voidY = -6;

    this.spinners = [];
    this.coins = [];
    this.trophyGroup = null;

    this.runTime = 0;
    this.bestTime = null;
    this.clears = 0;
    this.progressPct = 0;
    this.victoryCooldown = 0;
    this.elapsed = 0;

    this._buildGlacierCourse();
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

  _addTrackBlock({
    x,
    y,
    z,
    w,
    h,
    d,
    color = '#bae6fd',
    texture = 'ice',
    surface = 'ice',
    solid = true,
  }) {
    const repX = Math.max(1, Math.round(w / 3));
    const repZ = Math.max(1, Math.round(d / 3));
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
        tag: surface === 'ice' ? 'ice_track' : 'block',
        mesh,
      });
    }
    return mesh;
  }

  _addLavaBarrier(x, y, z, w, d) {
    const geo = this._trackGeo(new THREE.BoxGeometry(w, 0.55, d));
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
      h: 0.7,
      d: Math.max(0.4, d - 0.14),
      mesh,
    });
  }

  _addSpeedPad(x, y, z, w = 3.4, d = 4.2) {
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

  _addJumpPad(x, y, z, w = 5.4, d = 3.6, bounce = 20.5) {
    const padMat = this.textures.createBlockMaterial('neon', '#c084fc', 1, 1);
    const mesh = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(w, 0.28, d)), padMat);
    mesh.position.set(x, y, z);
    this.group.add(mesh);

    this.collision.addTrigger({
      kind: 'jumppad',
      x,
      y: y + 0.32,
      z,
      w,
      h: 0.8,
      d,
      bounce,
      mesh,
    });
  }

  /**
   * Builds a bright alpine slalom ski gate (2 poles + overhead banner + centered StarCoin).
   */
  _addSlalomGate(x, floorTopY, z, color, coinGeo, coinMat) {
    const poleMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.65,
        roughness: 0.25,
      })
    );
    const poleGeo = this._trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 3.6, 8));
    const leftPole = new THREE.Mesh(poleGeo, poleMat);
    leftPole.position.set(x - 2.1, floorTopY + 1.8, z);
    const rightPole = new THREE.Mesh(poleGeo, poleMat);
    rightPole.position.set(x + 2.1, floorTopY + 1.8, z);

    const banner = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(4.4, 0.45, 0.22)), poleMat);
    banner.position.set(x, floorTopY + 3.45, z);
    this.group.add(leftPole, rightPole, banner);

    this._addCoin(x, floorTopY + 1.25, z, 10, coinGeo, coinMat);
  }

  _addCoin(x, y, z, value, coinGeo, coinMat) {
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
      userData: { value, mesh },
    });

    this.coins.push({ mesh, trigger, baseY: y, phase: Math.random() * Math.PI * 2 });
  }

  _addFrostSpinner(x, y, z, length, speed) {
    const hub = new THREE.Mesh(
      this._trackGeo(new THREE.CylinderGeometry(0.5, 0.6, 0.9, 10)),
      this._trackMat(new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3 }))
    );
    hub.position.set(x, y - 0.1, z);
    this.group.add(hub);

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

  _addFrostPine(x, y, z, trunkMat, snowMat) {
    const trunk = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.7, 2.2, 0.7)), trunkMat);
    trunk.position.set(x, y + 1.1, z);
    const c1 = new THREE.Mesh(this._trackGeo(new THREE.ConeGeometry(2.1, 3.0, 6)), snowMat);
    c1.position.set(x, y + 3.2, z);
    const c2 = new THREE.Mesh(this._trackGeo(new THREE.ConeGeometry(1.4, 2.4, 6)), snowMat);
    c2.position.set(x, y + 4.9, z);
    this.group.add(trunk, c1, c2);
  }

  _buildGlacierCourse() {
    const coinGeo = this._trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 14));
    const coinMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#ca8a04',
        emissiveIntensity: 0.55,
        metalness: 0.68,
        roughness: 0.2,
      })
    );
    const trunkMat = this.textures.createBlockMaterial('wood', '#78350f', 1, 1);
    const snowMat = this._trackMat(new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.5 }));

    // --- START DECK (Normal grip so player aligns cleanly, top at Y = 15.0) ---
    this._addTrackBlock({
      x: 0,
      y: 14.5,
      z: 6,
      w: 11,
      h: 1.0,
      d: 8,
      color: '#1e293b',
      texture: 'stud',
      surface: 'normal',
    });

    const signTex = this.textures.createSignTexture(
      'GLACIER ICE SLALOM',
      'CARVE THROUGH GATES • DODGE LAVA BUMPERS!',
      '#0f172a',
      '#22d3ee'
    );
    const sign = new THREE.Sprite(
      this._trackMat(new THREE.SpriteMaterial({ map: signTex, transparent: true }))
    );
    sign.scale.set(8.6, 2.5, 1);
    sign.position.set(0, 19.8, 2.2);
    this.group.add(sign);

    // --- SECTION 1: Alpine Straightaway (z: +2 to -26, top at Y = 15.0) ---
    this._addTrackBlock({ x: 0, y: 14.5, z: -12, w: 10.5, h: 1.0, d: 28, color: '#bae6fd' });
    this._addSpeedPad(0, 15.09, -2, 3.8, 4.0);
    this._addSlalomGate(-2.4, 15.0, -10, '#38bdf8', coinGeo, coinMat);
    this._addLavaBarrier(2.6, 15.25, -10, 3.4, 1.4);
    this._addSlalomGate(2.4, 15.0, -20, '#f43f5e', coinGeo, coinMat);
    this._addLavaBarrier(-2.6, 15.25, -20, 3.4, 1.4);

    // --- SECTION 2: S-Bend Glacier Carve (drops 2m down to top Y = 13.0 -> 12.0) ---
    this._addTrackBlock({ x: -2.2, y: 12.5, z: -42, w: 11, h: 1.0, d: 28, color: '#7dd3fc' });
    this._addSlalomGate(-4.2, 13.0, -35, '#22d3ee', coinGeo, coinMat);
    this._addLavaBarrier(0.6, 13.25, -39, 3.6, 1.6);
    this._addSlalomGate(-1.5, 13.0, -49, '#38bdf8', coinGeo, coinMat);

    this._addTrackBlock({ x: 2.2, y: 11.5, z: -66, w: 11, h: 1.0, d: 24, color: '#bae6fd' });
    this._addSpeedPad(2.2, 12.09, -59, 3.6, 4.0);
    this._addSlalomGate(4.2, 12.0, -68, '#f43f5e', coinGeo, coinMat);
    this._addLavaBarrier(-0.8, 12.25, -68, 3.6, 1.5);

    // --- SECTION 3: Twin Split Ice Lanes (top at Y = 10.5) ---
    // Entry collector deck
    this._addTrackBlock({ x: 0, y: 10.0, z: -79.5, w: 15.5, h: 1.0, d: 5, color: '#67e8f9' });
    // Left Fast Narrow Lane (extra coins!)
    this._addTrackBlock({ x: -5.4, y: 10.0, z: -97, w: 4.6, h: 1.0, d: 30, color: '#38bdf8' });
    this._addSlalomGate(-5.4, 10.5, -90, '#facc15', coinGeo, coinMat);
    this._addSlalomGate(-5.4, 10.5, -103, '#facc15', coinGeo, coinMat);
    // Right Wide Safe Lane
    this._addTrackBlock({ x: 5.4, y: 10.0, z: -97, w: 5.2, h: 1.0, d: 30, color: '#bae6fd' });
    this._addSlalomGate(5.4, 10.5, -96, '#22d3ee', coinGeo, coinMat);
    // Rejoin Launch Deck with Canyon Jump Pad
    this._addTrackBlock({ x: 0, y: 10.0, z: -115, w: 15.5, h: 1.0, d: 6.5, color: '#67e8f9' });
    this._addJumpPad(0, 10.64, -116.2, 6.2, 3.4, 19.5);
    // Mid-air StarCoin Arc over the Ice Canyon
    this._addCoin(0, 14.5, -120, 15, coinGeo, coinMat);

    // --- SECTION 4: Frost Sweeper Straight (z: -122 to -158, top at Y = 9.5) ---
    this._addTrackBlock({ x: 0, y: 9.0, z: -140, w: 11.2, h: 1.0, d: 36, color: '#bae6fd' });
    this._addFrostSpinner(0, 10.15, -134, 8.6, 1.75);
    this._addCoin(0, 11.8, -134, 10, coinGeo, coinMat);
    this._addFrostSpinner(0, 10.15, -148, 8.6, -1.95);
    this._addCoin(0, 11.8, -148, 10, coinGeo, coinMat);

    // --- SECTION 5: Turbo Slalom Finale (z: -159 to -193, top at Y = 7.5) ---
    this._addTrackBlock({ x: 0, y: 7.0, z: -176, w: 11.0, h: 1.0, d: 34, color: '#7dd3fc' });
    this._addSpeedPad(0, 7.59, -163, 4.2, 4.2);
    this._addSlalomGate(-2.6, 7.5, -172, '#38bdf8', coinGeo, coinMat);
    this._addLavaBarrier(2.6, 7.75, -172, 3.8, 1.5);
    this._addSlalomGate(2.6, 7.5, -182, '#f43f5e', coinGeo, coinMat);
    this._addLavaBarrier(-2.6, 7.75, -182, 3.8, 1.5);
    this._addSpeedPad(0, 7.59, -190, 4.2, 3.6);

    // --- FINISH LODGE DECK (Normal Grip Checker Deck at Y top = 6.5) ---
    this._addTrackBlock({
      x: 0,
      y: 6.0,
      z: FINISH_Z,
      w: 15,
      h: 1.0,
      d: 14,
      color: '#facc15',
      texture: 'checker',
      surface: 'normal',
    });

    // Protective back snow wall so fast sliding players never fly past the finish
    this._addTrackBlock({
      x: 0,
      y: 8.2,
      z: FINISH_Z - 6.6,
      w: 15,
      h: 3.4,
      d: 0.9,
      color: '#1e293b',
      texture: 'stud',
      surface: 'normal',
    });

    // Victory Golden Slalom Trophy
    this.trophyGroup = new THREE.Group();
    this.trophyGroup.position.set(0, 8.2, FINISH_Z - 1.2);
    this.group.add(this.trophyGroup);

    const cup = new THREE.Mesh(this._trackGeo(new THREE.CylinderGeometry(1.15, 0.72, 1.5, 14)), coinMat);
    const ring = new THREE.Mesh(this._trackGeo(new THREE.TorusGeometry(1.5, 0.14, 10, 24)), coinMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.95;
    this.trophyGroup.add(cup, ring);

    const finTex = this.textures.createSignTexture(
      'GLACIER FINISH LINE',
      'TOUCH CUP FOR +140 STARCOINS!',
      '#0f172a',
      '#facc15'
    );
    const finSign = new THREE.Sprite(
      this._trackMat(new THREE.SpriteMaterial({ map: finTex, transparent: true }))
    );
    finSign.scale.set(6.4, 1.9, 1);
    finSign.position.set(0, 3.2, 0);
    this.trophyGroup.add(finSign);

    this.collision.addTrigger({
      id: 'ice_finish_trophy',
      kind: 'trophy',
      x: 0,
      y: 8.0,
      z: FINISH_Z - 1.2,
      w: 4.5,
      h: 3.8,
      d: 4.5,
      userData: { modeFinish: true, reward: 140 },
    });

    // Decorative Snow Pines along the Glacier Ridges
    const treeSpots = [
      [-9, 14, -8],
      [9, 14, -18],
      [-11, 12, -40],
      [11, 11, -66],
      [-12, 9.5, -96],
      [12, 9.5, -96],
      [-10, 8.5, -140],
      [10, 8.5, -146],
      [-10, 6.5, -176],
      [10, 6.5, -182],
    ];
    treeSpots.forEach(([tx, ty, tz]) => this._addFrostPine(tx, ty, tz, trunkMat, snowMat));
  }

  onPlayerHazard() {
    this.runTime = 0;
  }

  handleGoalReached() {
    if (this.victoryCooldown > 0) return null;
    this.victoryCooldown = 3.5;
    this.clears += 1;

    const clearSec = Math.max(1, Math.round(this.runTime));
    const isBest = this.bestTime === null || clearSec < this.bestTime;
    if (isBest) this.bestTime = clearSec;

    const speedBonus = clearSec <= 26 ? 40 : 0;
    const reward = 140 + speedBonus;

    if (this.particles && this.trophyGroup) {
      this.particles.emitFirework({
        x: 0,
        y: 12.5,
        z: FINISH_Z - 1.2,
      });
    }

    // Reset coins & timer for next run
    this.coins.forEach((c) => {
      c.trigger.active = true;
      c.mesh.visible = true;
    });
    this.runTime = 0;

    return {
      reward,
      message: `Slalom Finish in ${clearSec}s! +${reward} StarCoins${isBest ? ' (NEW RECORD!)' : ''}`,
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
    return {
      badge: `ICE SLALOM • ${this.progressPct}%`,
      primary: `Time: ${this.runTime.toFixed(1)}s`,
      secondary:
        this.bestTime !== null ? `Best: ${this.bestTime}s • Clears: ${this.clears}` : `Clears: ${this.clears}`,
      accent: '#22d3ee',
    };
  }

  update(dt, playerPos) {
    this.elapsed += dt;
    this.runTime += dt;
    if (this.victoryCooldown > 0) {
      this.victoryCooldown = Math.max(0, this.victoryCooldown - dt);
    }

    if (playerPos) {
      const raw = (START_Z - playerPos.z) / (START_Z - FINISH_Z);
      this.progressPct = Math.max(0, Math.min(100, Math.round(raw * 100)));
    }

    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i];
      if (!c.trigger.active) continue;
      c.mesh.rotation.z += dt * 3;
      c.mesh.position.y = c.baseY + Math.sin(this.elapsed * 3.4 + c.phase) * 0.22;
    }

    if (this.trophyGroup) {
      this.trophyGroup.rotation.y += dt * 1.5;
      this.trophyGroup.position.y = 8.2 + Math.sin(this.elapsed * 2.5) * 0.24;
    }
  }

  dispose() {
    this.scene.remove(this.group);
    this.ownedGeometries.forEach((g) => g.dispose());
    this.ownedMaterials.forEach((m) => m.dispose());
    this.ownedGeometries = [];
    this.ownedMaterials = [];
    this.spinners = [];
    this.coins = [];
  }
}
