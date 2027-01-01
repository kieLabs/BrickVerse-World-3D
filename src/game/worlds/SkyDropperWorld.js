import * as THREE from 'three';

const TOTAL_DROPPER_STAGES = 5;
const SHAFT_HALF = 10; // 20x20 interior drop shaft (-10..+10)
const DROP_START_Y = 74;

/**
 * Game 9: Sky Dropper Dive
 * Leap from the 74-meter Sky Diving Deck through 5 distinct vertical obstacle shafts.
 * Dodge glowing hazard beams & rotating drop sweepers, collect mid-air StarCoins,
 * and splash cleanly into the glowing Cyan Landing Pool at the bottom!
 */
export class SkyDropperWorld {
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
    this.dynamicGeometries = [];
    this.dynamicMaterials = [];

    // High diving board facing inward (-Z) over the drop shaft
    this.spawnPoint = { x: 0, y: DROP_START_Y + 0.75, z: 7.4, yaw: Math.PI };
    this.voidY = -12;

    this.dynamicColliderIds = [];
    this.spinners = [];
    this.coins = [];
    this.poolRing = null;

    this.stage = 1;
    this.clears = 0;
    this.currentAltitude = DROP_START_Y;
    this.victoryCooldown = 0;
    this.elapsed = 0;

    // Shared coin mesh resources
    this.coinGeo = this._trackGeo(new THREE.CylinderGeometry(0.5, 0.5, 0.16, 14));
    this.coinMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#ca8a04',
        emissiveIntensity: 0.6,
        metalness: 0.68,
        roughness: 0.2,
      })
    );

    this._buildStaticShaft();
    this._buildStage(1);
  }

  _trackGeo(geo) {
    this.ownedGeometries.push(geo);
    return geo;
  }

  _trackMat(mat) {
    this.ownedMaterials.push(mat);
    return mat;
  }

  _trackDynGeo(geo) {
    this.dynamicGeometries.push(geo);
    return geo;
  }

  _trackDynMat(mat) {
    this.dynamicMaterials.push(mat);
    return mat;
  }

  getVoidY() {
    return this.voidY;
  }

  /**
   * Builds the permanent vertical skyscraper shaft walls, neon depth markers & top Diving Deck.
   */
  _buildStaticShaft() {
    const shaftHeight = DROP_START_Y + 12;
    const wallCenterY = shaftHeight * 0.5 - 2;
    const wallMat = this.textures.createBlockMaterial('stud', '#1e293b', 4, 14);
    const glassWallMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#312e81',
        transparent: true,
        opacity: 0.22,
        roughness: 0.2,
      })
    );

    // 4 enclosing invisible/semi-translucent boundary walls so player stays cleanly inside shaft
    const wallSpecs = [
      { id: 'drop_wall_n', x: 0, z: -SHAFT_HALF - 0.6, w: SHAFT_HALF * 2 + 2.4, d: 1.2, mat: wallMat },
      { id: 'drop_wall_s', x: 0, z: SHAFT_HALF + 0.6, w: SHAFT_HALF * 2 + 2.4, d: 1.2, mat: glassWallMat },
      { id: 'drop_wall_w', x: -SHAFT_HALF - 0.6, z: 0, w: 1.2, d: SHAFT_HALF * 2, mat: wallMat },
      { id: 'drop_wall_e', x: SHAFT_HALF + 0.6, z: 0, w: 1.2, d: SHAFT_HALF * 2, mat: wallMat },
    ];

    wallSpecs.forEach((ws) => {
      const mesh = new THREE.Mesh(
        this._trackGeo(new THREE.BoxGeometry(ws.w, shaftHeight, ws.d)),
        ws.mat
      );
      mesh.position.set(ws.x, wallCenterY, ws.z);
      this.group.add(mesh);

      this.collision.addSolid({
        id: ws.id,
        x: ws.x,
        y: wallCenterY,
        z: ws.z,
        w: ws.w,
        h: shaftHeight,
        d: ws.d,
        tag: 'shaft_wall',
        mesh,
      });
    });

    // Horizontal Neon Altitude Ring Strips down the shaft for awesome sense of speed
    const ringColors = ['#818cf8', '#38bdf8', '#c084fc', '#f472b6', '#22d3ee'];
    for (let i = 0; i < 6; i++) {
      const ry = 12 + i * 11;
      const col = ringColors[i % ringColors.length];
      const stripMat = this._trackMat(
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.75,
        })
      );
      const backStrip = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(20, 0.35, 0.35)), stripMat);
      backStrip.position.set(0, ry, -SHAFT_HALF + 0.15);
      const leftStrip = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.35, 0.35, 20)), stripMat);
      leftStrip.position.set(-SHAFT_HALF + 0.15, ry, 0);
      const rightStrip = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.35, 0.35, 20)), stripMat);
      rightStrip.position.set(SHAFT_HALF - 0.15, ry, 0);
      this.group.add(backStrip, leftStrip, rightStrip);
    }

    // Top Diving Board Platform (Y center = DROP_START_Y -> top at DROP_START_Y + 0.5)
    const ledgeGeo = this._trackGeo(new THREE.BoxGeometry(8.5, 1.0, 5.2));
    const ledgeMat = this.textures.createBlockMaterial('neon', '#818cf8', 2, 1);
    const ledgeMesh = new THREE.Mesh(ledgeGeo, ledgeMat);
    ledgeMesh.position.set(0, DROP_START_Y, 7.2);
    ledgeMesh.receiveShadow = true;
    this.group.add(ledgeMesh);

    this.collision.addSolid({
      id: 'drop_start_ledge',
      x: 0,
      y: DROP_START_Y,
      z: 7.2,
      w: 8.5,
      h: 1.0,
      d: 5.2,
      tag: 'block',
      mesh: ledgeMesh,
    });

    // Overhead Diving Sign
    const signTex = this.textures.createSignTexture(
      'SKY DROPPER DIVE',
      'JUMP OFF & LAND INSIDE THE CYAN WATER POOL!',
      '#0f172a',
      '#818cf8'
    );
    const sign = new THREE.Sprite(
      this._trackMat(new THREE.SpriteMaterial({ map: signTex, transparent: true }))
    );
    sign.scale.set(8.4, 2.4, 1);
    sign.position.set(0, DROP_START_Y + 4.2, 2.5);
    this.group.add(sign);
  }

  _clearDynamicStage() {
    while (this.dynamicGroup.children.length > 0) {
      this.dynamicGroup.remove(this.dynamicGroup.children[0]);
    }
    this.dynamicColliderIds.forEach((id) => this.collision.removeById(id));
    this.dynamicColliderIds = [];
    this.dynamicGeometries.forEach((g) => g.dispose());
    this.dynamicMaterials.forEach((m) => m.dispose());
    this.dynamicGeometries = [];
    this.dynamicMaterials = [];
    this.spinners = [];
    this.coins = [];
    this.poolRing = null;
  }

  /**
   * Builds a mid-air glowing obstacle hazard (touching resets dive to top ledge cleanly).
   */
  _addDropObstacle(id, x, y, z, w, h, d, color = '#ef4444') {
    const geo = this._trackDynGeo(new THREE.BoxGeometry(w, h, d));
    const mat = this.textures.createBlockMaterial('neon', color, Math.max(1, Math.round(w / 3)), 1);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    this.dynamicGroup.add(mesh);

    this.collision.addTrigger({
      id,
      kind: 'lava',
      x,
      y,
      z,
      w: Math.max(0.5, w - 0.12),
      h: Math.max(0.5, h - 0.08),
      d: Math.max(0.5, d - 0.12),
      mesh,
    });
    this.dynamicColliderIds.push(id);
  }

  _addDropSpinner(id, y, length, speed, color = '#f43f5e') {
    const geo = this._trackDynGeo(new THREE.BoxGeometry(length, 0.8, 0.8));
    const mat = this._trackDynMat(
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.85,
      })
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, y, 0);
    this.dynamicGroup.add(mesh);

    const collider = this.collision.addSpinner({
      id,
      x: 0,
      y,
      z: 0,
      length,
      radius: 0.45,
      speed,
      phase: 0,
      mesh,
    });
    this.dynamicColliderIds.push(id);
    this.spinners.push({ mesh, collider });
  }

  _addDropCoin(id, x, y, z) {
    const mesh = new THREE.Mesh(this.coinGeo, this.coinMat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, z);
    this.dynamicGroup.add(mesh);

    const trigger = this.collision.addTrigger({
      id,
      kind: 'coin',
      x,
      y,
      z,
      w: 1.8,
      h: 2.2,
      d: 1.8,
      mesh,
      userData: { value: 15, mesh },
    });
    this.dynamicColliderIds.push(id);
    this.coins.push({ mesh, trigger, baseY: y, phase: Math.random() * Math.PI * 2 });
  }

  /**
   * Builds the bottom floor with 4 exact non-overlapping Lava Panels framing a Safe Cyan Water Pool.
   */
  _buildBottomPool(poolX, poolZ, poolSize) {
    const half = poolSize * 0.5;
    const minX = -SHAFT_HALF;
    const maxX = SHAFT_HALF;
    const minZ = -SHAFT_HALF;
    const maxZ = SHAFT_HALF;

    const pMinX = poolX - half;
    const pMaxX = poolX + half;
    const pMinZ = poolZ - half;
    const pMaxZ = poolZ + half;

    // 4 non-overlapping rectangular lava borders around the safe water pool
    const lavaRects = [
      // North strip (full width)
      { x1: minX, x2: maxX, z1: minZ, z2: pMinZ },
      // South strip (full width)
      { x1: minX, x2: maxX, z1: pMaxZ, z2: maxZ },
      // West strip (between pMinZ & pMaxZ)
      { x1: minX, x2: pMinX, z1: pMinZ, z2: pMaxZ },
      // East strip (between pMinZ & pMaxZ)
      { x1: pMaxX, x2: maxX, z1: pMinZ, z2: pMaxZ },
    ];

    lavaRects.forEach((r, idx) => {
      const w = r.x2 - r.x1;
      const d = r.z2 - r.z1;
      if (w <= 0.2 || d <= 0.2) return;
      const cx = (r.x1 + r.x2) * 0.5;
      const cz = (r.z1 + r.z2) * 0.5;
      const id = `drop_floor_lava_${idx}`;

      const geo = this._trackDynGeo(new THREE.BoxGeometry(w, 1.0, d));
      const mat = this.textures.createBlockMaterial(
        'lava',
        '#f97316',
        Math.max(1, Math.round(w / 3)),
        Math.max(1, Math.round(d / 3))
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(cx, 0, cz);
      this.dynamicGroup.add(mesh);

      this.collision.addTrigger({
        id,
        kind: 'lava',
        x: cx,
        y: 0.25,
        z: cz,
        w: Math.max(0.2, w - 0.16),
        h: 1.2,
        d: Math.max(0.2, d - 0.16),
        mesh,
      });
      this.dynamicColliderIds.push(id);
    });

    // Safe Glowing Cyan Water Pool Base
    const poolGeo = this._trackDynGeo(new THREE.BoxGeometry(poolSize, 1.0, poolSize));
    const poolMat = this._trackDynMat(
      new THREE.MeshStandardMaterial({
        color: '#22d3ee',
        emissive: '#06b6d4',
        emissiveIntensity: 0.8,
        roughness: 0.15,
      })
    );
    const poolMesh = new THREE.Mesh(poolGeo, poolMat);
    poolMesh.position.set(poolX, 0, poolZ);
    this.dynamicGroup.add(poolMesh);

    const poolSolidId = 'drop_safe_pool_solid';
    this.collision.addSolid({
      id: poolSolidId,
      x: poolX,
      y: 0,
      z: poolZ,
      w: poolSize,
      h: 1.0,
      d: poolSize,
      tag: 'block',
      mesh: poolMesh,
    });
    this.dynamicColliderIds.push(poolSolidId);

    // Glowing vertical target beacon ring hovering over the safe pool so player can aim from 74m up
    const ringGeo = this._trackDynGeo(new THREE.TorusGeometry(half * 0.92, 0.22, 10, 28));
    const ringMat = this._trackDynMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#eab308',
        emissiveIntensity: 0.9,
      })
    );
    this.poolRing = new THREE.Mesh(ringGeo, ringMat);
    this.poolRing.rotation.x = Math.PI / 2;
    this.poolRing.position.set(poolX, 1.8, poolZ);
    this.dynamicGroup.add(this.poolRing);

    // Tall Safe Pool Landing Trigger (catches fast-falling players cleanly before floor hit)
    const goalId = 'drop_pool_goal';
    this.collision.addTrigger({
      id: goalId,
      kind: 'trophy',
      x: poolX,
      y: 2.0,
      z: poolZ,
      w: poolSize - 0.15,
      h: 3.4,
      d: poolSize - 0.15,
      userData: { modeFinish: true },
    });
    this.dynamicColliderIds.push(goalId);
  }

  /**
   * Constructs one of the 5 progressive vertical Sky Dropper obstacle shafts.
   */
  _buildStage(stageNum) {
    this._clearDynamicStage();
    this.stage = stageNum;

    if (stageNum === 1) {
      // Stage 1: Wide Center Pool + Simple Colorful Crossbars
      this._buildBottomPool(0, -1, 7.2);
      this._addDropObstacle('d1_1', -4.5, 58, -1, 9, 1.4, 3.6, '#f43f5e');
      this._addDropObstacle('d1_2', 4.5, 44, -2, 9, 1.4, 3.6, '#f97316');
      this._addDropObstacle('d1_3', 0, 30, 4.5, 13, 1.4, 4.2, '#ec4899');
      this._addDropObstacle('d1_4', 0, 17, -6.0, 13, 1.4, 4.2, '#ef4444');
      this._addDropCoin('d1_c1', 3.5, 52, -1);
      this._addDropCoin('d1_c2', -3.5, 36, -1);
      this._addDropCoin('d1_c3', 0, 22, -1);
    } else if (stageNum === 2) {
      // Stage 2: Offset Pool + Staggered Floating Platforms
      this._buildBottomPool(-3.8, -3.5, 6.2);
      this._addDropObstacle('d2_1', 0, 60, -2, 7.5, 1.5, 7.5, '#fb7185');
      this._addDropObstacle('d2_2', -5.5, 48, 3.5, 7.5, 1.5, 7.5, '#f97316');
      this._addDropObstacle('d2_3', 4.5, 36, -4.5, 8.5, 1.5, 7.5, '#ef4444');
      this._addDropObstacle('d2_4', -4.5, 24, -4.0, 6.5, 1.5, 6.5, '#ec4899');
      this._addDropObstacle('d2_5', 3.5, 14, 3.5, 8.5, 1.5, 7.5, '#f43f5e');
      this._addDropCoin('d2_c1', -5, 54, -4);
      this._addDropCoin('d2_c2', 0, 40, 2);
      this._addDropCoin('d2_c3', -3.8, 16, -3.5);
    } else if (stageNum === 3) {
      // Stage 3: Rotating Drop Spinners + Medium Pool
      this._buildBottomPool(3.5, -2.5, 5.8);
      this._addDropSpinner('d3_s1', 56, 18.5, 1.35, '#ef4444');
      this._addDropObstacle('d3_1', -4.5, 43, -3, 8.5, 1.5, 5.0, '#f97316');
      this._addDropSpinner('d3_s2', 31, 18.5, -1.65, '#f43f5e');
      this._addDropObstacle('d3_2', 4.0, 19, 3.5, 8.5, 1.5, 5.5, '#ec4899');
      this._addDropCoin('d3_c1', 0, 49, -2);
      this._addDropCoin('d3_c2', 3.5, 25, -2.5);
    } else if (stageNum === 4) {
      // Stage 4: Neon Laser Lattice Grid + Corner Pool
      this._buildBottomPool(-4.5, 2.5, 5.4);
      this._addDropObstacle('d4_1', 0, 60, -4, 19, 1.3, 3.2, '#ef4444');
      this._addDropObstacle('d4_2', 3.5, 50, 0, 3.4, 1.3, 19, '#f97316');
      this._addDropObstacle('d4_3', 0, 39, 3.5, 19, 1.3, 3.4, '#ec4899');
      this._addDropObstacle('d4_4', -3.5, 28, 0, 3.4, 1.3, 19, '#f43f5e');
      this._addDropObstacle('d4_5', 2.5, 17, -2.5, 11, 1.4, 7.5, '#ef4444');
      this._addDropCoin('d4_c1', -4.5, 45, 2.5);
      this._addDropCoin('d4_c2', 4.5, 33, -3.5);
      this._addDropCoin('d4_c3', -4.5, 18, 2.5);
    } else {
      // Stage 5: Master Sky Plunge (Spinners + Pillars + Compact Center Pool)
      this._buildBottomPool(0, -1, 5.0);
      this._addDropObstacle('d5_1', 0, 61, -1, 6.2, 1.5, 6.2, '#ef4444');
      this._addDropSpinner('d5_s1', 50, 18.8, 1.8, '#f43f5e');
      this._addDropObstacle('d5_2', -5.2, 39, -5.2, 7.6, 1.5, 7.6, '#f97316');
      this._addDropObstacle('d5_3', 5.2, 39, 4.5, 7.6, 1.5, 7.6, '#f97316');
      this._addDropSpinner('d5_s2', 27, 18.8, -2.0, '#ec4899');
      this._addDropObstacle('d5_4', 0, 16, 4.8, 14, 1.4, 3.8, '#ef4444');
      this._addDropObstacle('d5_5', 0, 16, -6.5, 14, 1.4, 3.8, '#ef4444');
      this._addDropCoin('d5_c1', 4.5, 55, -2);
      this._addDropCoin('d5_c2', -4.5, 32, 2);
      this._addDropCoin('d5_c3', 0, 19, -1);
    }
  }

  handleGoalReached() {
    if (this.victoryCooldown > 0) return null;
    this.victoryCooldown = 1.6;

    const clearedStage = this.stage;
    const isFinal = clearedStage >= TOTAL_DROPPER_STAGES;
    const reward = isFinal ? 160 : 45 + clearedStage * 10;

    if (this.particles && this.poolRing) {
      this.particles.emitConfetti(this.poolRing.position, 32);
    }

    if (isFinal) {
      this.clears += 1;
      this._buildStage(1);
      return {
        reward,
        message: `ALL 5 SKY DROPPERS CONQUERED! +${reward} StarCoins!`,
        respawn: true,
      };
    }

    this._buildStage(clearedStage + 1);
    return {
      reward,
      message: `Splashdown! Stage ${clearedStage} Cleared (+${reward} SC) — Drop ${clearedStage + 1} Ready!`,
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
      badge: `SKY DROPPER • STAGE ${this.stage}/${TOTAL_DROPPER_STAGES}`,
      primary: `Altitude: ${this.currentAltitude}m`,
      secondary: `Full Clears: ${this.clears}`,
      accent: '#818cf8',
    };
  }

  update(dt, playerPos) {
    this.elapsed += dt;
    if (this.victoryCooldown > 0) {
      this.victoryCooldown = Math.max(0, this.victoryCooldown - dt);
    }

    if (playerPos) {
      this.currentAltitude = Math.max(0, Math.round(playerPos.y));
    }

    if (this.poolRing) {
      this.poolRing.rotation.z += dt * 1.8;
      this.poolRing.position.y = 1.8 + Math.sin(this.elapsed * 3.5) * 0.25;
    }

    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i];
      if (!c.trigger.active) continue;
      c.mesh.rotation.z += dt * 3;
      c.mesh.position.y = c.baseY + Math.sin(this.elapsed * 3.4 + c.phase) * 0.24;
    }
  }

  dispose() {
    this._clearDynamicStage();
    this.scene.remove(this.group);
    this.ownedGeometries.forEach((g) => g.dispose());
    this.ownedMaterials.forEach((m) => m.dispose());
    this.ownedGeometries = [];
    this.ownedMaterials = [];
  }
}
