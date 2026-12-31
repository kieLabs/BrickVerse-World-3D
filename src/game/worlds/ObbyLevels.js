import * as THREE from 'three';
import { OBBY_LEVELS } from '@/data/levelsConfig';

/**
 * Mega Obby Tower — 25-Stage 3D Obstacle Course World Builder
 * Syncs dynamic obstacles (moving platforms, spinners, pendulums) inside the
 * fixed physics sub-step for rock-solid collision and platform stickiness.
 */
export class ObbyLevels {
  constructor(scene, textures, collision, particles, initialStage = 1) {
    this.scene = scene;
    this.textures = textures;
    this.collision = collision;
    this.particles = particles;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.ownedGeometries = [];
    this.ownedMaterials = [];

    this.checkpoints = new Map();
    this.movingPlatforms = [];
    this.spinners = [];
    this.pendulums = [];
    this.fallingTiles = [];
    this.glassTiles = [];
    this.coins = [];
    this.trophy = null;

    this.currentStage = Math.max(1, Math.min(OBBY_LEVELS.length, initialStage));
    this.victoryCelebration = false;
    this.fireworkTimer = 0;
    this.physicsTime = 0;
    this.visualTime = 0;

    this._buildAllStages();
    this._buildFloatingBackdrop();
    this.syncCheckpointVisuals(this.currentStage);
  }

  _trackGeo(geo) {
    this.ownedGeometries.push(geo);
    return geo;
  }

  _trackMat(mat) {
    this.ownedMaterials.push(mat);
    return mat;
  }

  /**
   * Returns exact player spawn coordinates for any Obby stage (1..25).
   */
  getCheckpointSpawn(stageNumber = this.currentStage) {
    const idx = Math.max(0, Math.min(OBBY_LEVELS.length - 1, stageNumber - 1));
    const cp = OBBY_LEVELS[idx].checkpoint;
    return {
      x: cp.x,
      y: cp.y + 0.65,
      z: cp.z,
      yaw: Math.PI, // Face -Z along the Obby course
    };
  }

  /**
   * Dynamic void fall threshold so falling on higher sky stages respawns fast.
   */
  getVoidYForStage(stageNumber = this.currentStage) {
    const idx = Math.max(0, Math.min(OBBY_LEVELS.length - 1, stageNumber - 1));
    return OBBY_LEVELS[idx].checkpoint.y - 16;
  }

  getStageInfo(stageNumber = this.currentStage) {
    const idx = Math.max(0, Math.min(OBBY_LEVELS.length - 1, stageNumber - 1));
    return OBBY_LEVELS[idx];
  }

  _buildAllStages() {
    // Shared coin geometry & material across all 25 stages
    const coinGeo = this._trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.16, 14));
    const coinMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#ca8a04',
        emissiveIntensity: 0.48,
        metalness: 0.62,
        roughness: 0.22,
      })
    );

    OBBY_LEVELS.forEach((stageData) => {
      this._buildCheckpointPad(stageData);

      stageData.elements.forEach((el, elIdx) => {
        const uid = `s${stageData.stage}_${el.type}_${elIdx}`;
        switch (el.type) {
          case 'block':
            this._buildStaticBlock(el, uid);
            break;
          case 'lava':
            this._buildLavaHazard(el, uid);
            break;
          case 'moving':
            this._buildMovingPlatform(el, uid);
            break;
          case 'spinner':
            this._buildSpinner(el, uid);
            break;
          case 'pendulum':
            this._buildPendulum(el, uid);
            break;
          case 'falling':
            this._buildFallingTile(el, uid);
            break;
          case 'glass':
            this._buildGlassPanel(el, uid);
            break;
          case 'jumppad':
            this._buildJumpPad(el, uid);
            break;
          case 'speedpad':
            this._buildSpeedPad(el, uid);
            break;
          case 'conveyor':
            this._buildConveyor(el, uid);
            break;
          case 'ladder':
            this._buildLadder(el, uid);
            break;
          case 'coin':
            this._buildCoin(el, uid, coinGeo, coinMat);
            break;
          case 'trophy':
            this._buildVictoryTrophy(el, uid);
            break;
          default:
            break;
        }
      });
    });
  }

  /**
   * Builds each stage's Checkpoint Deck, glowing beacon pad, flag post & stage sign.
   */
  _buildCheckpointPad(stageData) {
    const { stage, name, themeColor, reward, checkpoint } = stageData;
    const isStart = stage === 1;
    const deckW = isStart ? 9.5 : 5.4;
    const deckD = isStart ? 8.0 : 4.8;
    const deckH = 1.0;

    // Main checkpoint deck block (top surface at checkpoint.y + 0.5)
    const deckGeo = this._trackGeo(new THREE.BoxGeometry(deckW, deckH, deckD));
    const deckMat = this.textures.createBlockMaterial('stud', isStart ? '#1e293b' : '#334155', 2, 2);
    const deckMesh = new THREE.Mesh(deckGeo, deckMat);
    deckMesh.position.set(checkpoint.x, checkpoint.y, checkpoint.z);
    deckMesh.receiveShadow = true;
    deckMesh.castShadow = true;
    this.group.add(deckMesh);

    this.collision.addSolid({
      id: `cp_deck_${stage}`,
      x: checkpoint.x,
      y: checkpoint.y,
      z: checkpoint.z,
      w: deckW,
      h: deckH,
      d: deckD,
      tag: 'checkpoint_deck',
      mesh: deckMesh,
    });

    // Glowing inner checkpoint activation pad
    const padMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 0.65,
        roughness: 0.25,
      })
    );
    const padMesh = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(2.8, 0.14, 2.8)), padMat);
    padMesh.position.set(checkpoint.x, checkpoint.y + 0.57, checkpoint.z);
    this.group.add(padMesh);

    // Side Checkpoint Flag Pole
    const poleX = checkpoint.x + deckW * 0.5 - 0.6;
    const poleZ = checkpoint.z - deckD * 0.5 + 0.6;
    const poleMat = this._trackMat(new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.4, roughness: 0.3 }));
    const poleMesh = new THREE.Mesh(this._trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 8)), poleMat);
    poleMesh.position.set(poleX, checkpoint.y + 2.1, poleZ);
    this.group.add(poleMesh);

    const flagMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: themeColor || '#38bdf8',
        emissive: themeColor || '#38bdf8',
        emissiveIntensity: 0.45,
      })
    );
    const flagMesh = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(1.1, 0.65, 0.1)), flagMat);
    flagMesh.position.set(poleX + 0.55, checkpoint.y + 3.25, poleZ);
    this.group.add(flagMesh);

    // Overhead Stage Sign Sprite
    const signTex = this.textures.createSignTexture(
      `STAGE ${stage}`,
      name.toUpperCase(),
      '#0f172a',
      themeColor || '#38bdf8'
    );
    const signMat = this._trackMat(new THREE.SpriteMaterial({ map: signTex, transparent: true }));
    const sign = new THREE.Sprite(signMat);
    sign.scale.set(4.1, 1.3, 1);
    sign.position.set(checkpoint.x, checkpoint.y + 3.6, checkpoint.z - deckD * 0.5 + 0.3);
    this.group.add(sign);

    // Checkpoint Trigger Volume
    const trigger = this.collision.addTrigger({
      id: `cp_trigger_${stage}`,
      kind: 'checkpoint',
      x: checkpoint.x,
      y: checkpoint.y + 1.5,
      z: checkpoint.z,
      w: deckW - 0.6,
      h: 2.2,
      d: deckD - 0.6,
      userData: {
        stage,
        name,
        reward: reward || 20,
        pos: { x: checkpoint.x, y: checkpoint.y + 0.65, z: checkpoint.z },
      },
    });

    this.checkpoints.set(stage, {
      stage,
      padMat,
      flagMat,
      flagMesh,
      trigger,
      checkpoint,
    });
  }

  /**
   * Highlights all checkpoints <= reachedStage in bright emerald green.
   */
  syncCheckpointVisuals(reachedStage) {
    this.currentStage = Math.max(1, Math.min(OBBY_LEVELS.length, reachedStage));
    this.checkpoints.forEach((cp, stageNum) => {
      if (stageNum <= this.currentStage) {
        cp.padMat.color.set('#4ade80');
        cp.padMat.emissive.set('#16a34a');
        cp.padMat.emissiveIntensity = 0.85;
        cp.flagMat.color.set('#22c55e');
        cp.flagMat.emissive.set('#16a34a');
      } else {
        cp.padMat.color.set('#38bdf8');
        cp.padMat.emissive.set('#0284c7');
        cp.padMat.emissiveIntensity = 0.55;
      }
    });
  }

  _buildStaticBlock(el, uid) {
    const texType = el.texture || 'stud';
    const repX = Math.max(1, Math.round(el.w / 2));
    const repZ = Math.max(1, Math.round(el.d / 2));
    const geo = this._trackGeo(new THREE.BoxGeometry(el.w, el.h, el.d));
    const mat = this.textures.createBlockMaterial(texType, el.color || '#38bdf8', repX, repZ);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(el.x, el.y, el.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    this.collision.addSolid({
      id: uid,
      x: el.x,
      y: el.y,
      z: el.z,
      w: el.w,
      h: el.h,
      d: el.d,
      surface: texType === 'ice' ? 'ice' : 'normal',
      tag: 'block',
      mesh,
    });
  }

  _buildLavaHazard(el, uid) {
    const repX = Math.max(1, Math.round(el.w / 2));
    const repZ = Math.max(1, Math.round(el.d / 2));
    const geo = this._trackGeo(new THREE.BoxGeometry(el.w, el.h, el.d));
    const mat = this.textures.createBlockMaterial('lava', '#f97316', repX, repZ);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(el.x, el.y, el.z);
    this.group.add(mesh);

    this.collision.addTrigger({
      id: uid,
      kind: 'lava',
      x: el.x,
      y: el.y + 0.05,
      z: el.z,
      w: Math.max(0.4, el.w - 0.12),
      h: el.h + 0.18,
      d: Math.max(0.4, el.d - 0.12),
      mesh,
    });
  }

  _buildMovingPlatform(el, uid) {
    const geo = this._trackGeo(new THREE.BoxGeometry(el.w, el.h, el.d));
    const mat = this.textures.createBlockMaterial('neon', el.color || '#14b8a6', 1, 1);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(el.x, el.y, el.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    const collider = this.collision.addSolid({
      id: uid,
      x: el.x,
      y: el.y,
      z: el.z,
      w: el.w,
      h: el.h,
      d: el.d,
      tag: 'moving',
      mesh,
    });

    this.movingPlatforms.push({
      mesh,
      collider,
      baseX: el.x,
      baseY: el.y,
      baseZ: el.z,
      axis: el.axis || 'x',
      range: el.range || 4,
      speed: el.speed || 1.5,
      phase: el.phase || 0,
    });
  }

  _buildSpinner(el, uid) {
    const length = el.length || 6.0;
    const radius = el.radius || 0.32;
    const phase = el.phase || 0;

    // Central pivot hub
    const hubMat = this._trackMat(
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.5, roughness: 0.3 })
    );
    const hubMesh = new THREE.Mesh(this._trackGeo(new THREE.CylinderGeometry(0.55, 0.65, 1.0, 12)), hubMat);
    hubMesh.position.set(el.x, el.y - 0.15, el.z);
    this.group.add(hubMesh);

    // Glowing sweeper bar oriented along local X so rotation.y = -angle matches CollisionSystem
    const barMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: el.color || '#ef4444',
        emissive: el.color || '#ef4444',
        emissiveIntensity: 0.65,
        roughness: 0.25,
      })
    );
    const barMesh = new THREE.Mesh(
      this._trackGeo(new THREE.BoxGeometry(length, radius * 2, radius * 2)),
      barMat
    );
    barMesh.position.set(el.x, el.y, el.z);
    barMesh.rotation.y = -phase;
    barMesh.castShadow = true;
    this.group.add(barMesh);

    const collider = this.collision.addSpinner({
      id: uid,
      x: el.x,
      y: el.y,
      z: el.z,
      length,
      radius,
      speed: el.speed || 2.0,
      phase,
      mesh: barMesh,
    });

    this.spinners.push({ mesh: barMesh, collider });
  }

  _buildPendulum(el, uid) {
    const armLength = el.armLength || 5.8;
    const bobRadius = 0.85;

    // Overhead support beam frame
    const frameMat = this._trackMat(new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4 }));
    const beam = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(5.8, 0.55, 0.6)), frameMat);
    beam.position.set(el.x, el.y + 0.25, el.z);
    this.group.add(beam);

    // Swinging pivot group
    const pivotGroup = new THREE.Group();
    pivotGroup.position.set(el.x, el.y, el.z);
    this.group.add(pivotGroup);

    const rodMat = this._trackMat(new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.6, roughness: 0.25 }));
    const rod = new THREE.Mesh(this._trackGeo(new THREE.CylinderGeometry(0.11, 0.11, armLength, 8)), rodMat);
    rod.position.set(0, -armLength * 0.5, 0);
    pivotGroup.add(rod);

    const bobMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: el.color || '#ef4444',
        emissive: el.color || '#ea580c',
        emissiveIntensity: 0.65,
        roughness: 0.25,
      })
    );
    const bob = new THREE.Mesh(this._trackGeo(new THREE.DodecahedronGeometry(bobRadius, 0)), bobMat);
    bob.position.set(0, -armLength, 0);
    bob.castShadow = true;
    pivotGroup.add(bob);

    const collider = this.collision.addPendulum({
      id: uid,
      x: el.x,
      y: el.y,
      z: el.z,
      armLength,
      bobRadius,
      speed: el.speed || 2.0,
      maxAngle: el.maxAngle || 0.9,
      phase: el.phase || 0,
      mesh: pivotGroup,
    });

    this.pendulums.push({ pivotGroup, bob, collider });
  }

  _buildFallingTile(el, uid) {
    const geo = this._trackGeo(new THREE.BoxGeometry(el.w, el.h, el.d));
    const baseTex = this.textures.getBaseTexture('stud');
    const mat = this._trackMat(
      new THREE.MeshStandardMaterial({
        map: baseTex,
        color: new THREE.Color(el.color || '#fbbf24'),
        roughness: 0.4,
        transparent: true,
        opacity: 1,
      })
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(el.x, el.y, el.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    const tileObj = {
      mesh,
      mat,
      baseX: el.x,
      baseY: el.y,
      baseZ: el.z,
      state: 'idle', // 'idle' | 'shaking' | 'falling' | 'respawning'
      timer: 0,
      fallVel: 0,
      collider: null,
    };

    const collider = this.collision.addSolid({
      id: uid,
      x: el.x,
      y: el.y,
      z: el.z,
      w: el.w,
      h: el.h,
      d: el.d,
      tag: 'falling',
      mesh,
      userData: tileObj,
    });

    tileObj.collider = collider;
    this.fallingTiles.push(tileObj);
  }

  _buildGlassPanel(el, uid) {
    const geo = this._trackGeo(new THREE.BoxGeometry(el.w, el.h, el.d));
    const glassTex = this.textures.getBaseTexture('glass');
    const mat = this._trackMat(
      new THREE.MeshStandardMaterial({
        map: glassTex,
        color: new THREE.Color('#bae6fd'),
        transparent: true,
        opacity: 0.56,
        roughness: 0.12,
        metalness: 0.12,
      })
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(el.x, el.y, el.z);
    this.group.add(mesh);

    const glassObj = {
      mesh,
      mat,
      safe: Boolean(el.safe),
      broken: false,
      respawnTimer: 0,
      pos: new THREE.Vector3(el.x, el.y, el.z),
      collider: null,
    };

    const collider = this.collision.addSolid({
      id: uid,
      x: el.x,
      y: el.y,
      z: el.z,
      w: el.w,
      h: el.h,
      d: el.d,
      tag: 'glass',
      mesh,
      userData: glassObj,
    });

    glassObj.collider = collider;
    this.glassTiles.push(glassObj);
  }

  _buildJumpPad(el, uid) {
    // Solid support block underneath jump pad
    const baseGeo = this._trackGeo(new THREE.BoxGeometry(el.w, 0.5, el.d));
    const baseMat = this.textures.createBlockMaterial('stud', '#1e293b', 1, 1);
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.set(el.x, el.y - 0.35, el.z);
    baseMesh.receiveShadow = true;
    this.group.add(baseMesh);

    this.collision.addSolid({
      id: `${uid}_base`,
      x: el.x,
      y: el.y - 0.35,
      z: el.z,
      w: el.w,
      h: 0.5,
      d: el.d,
      tag: 'block',
    });

    // Glowing bouncy top pad
    const padGeo = this._trackGeo(new THREE.BoxGeometry(el.w * 0.92, el.h, el.d * 0.92));
    const padMat = this.textures.createBlockMaterial('neon', el.color || '#c084fc', 1, 1);
    const padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.position.set(el.x, el.y, el.z);
    this.group.add(padMesh);

    this.collision.addTrigger({
      id: uid,
      kind: 'jumppad',
      x: el.x,
      y: el.y + 0.28,
      z: el.z,
      w: el.w,
      h: el.h + 0.55,
      d: el.d,
      bounce: el.bounce || 22.5,
      mesh: padMesh,
    });
  }

  _buildSpeedPad(el, uid) {
    // Solid base beneath speed pad
    const baseGeo = this._trackGeo(new THREE.BoxGeometry(el.w, 0.6, el.d));
    const baseMat = this.textures.createBlockMaterial('stud', '#0f172a', 1, 1);
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.set(el.x, el.y - 0.4, el.z);
    baseMesh.receiveShadow = true;
    this.group.add(baseMesh);

    this.collision.addSolid({
      id: `${uid}_base`,
      x: el.x,
      y: el.y - 0.4,
      z: el.z,
      w: el.w,
      h: 0.6,
      d: el.d,
      tag: 'block',
    });

    const padGeo = this._trackGeo(new THREE.BoxGeometry(el.w * 0.94, el.h, el.d * 0.94));
    const padMat = this.textures.createBlockMaterial('neon', el.color || '#34d399', 1, 1);
    const padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.position.set(el.x, el.y, el.z);
    this.group.add(padMesh);

    this.collision.addTrigger({
      id: uid,
      kind: 'speedpad',
      x: el.x,
      y: el.y + 0.35,
      z: el.z,
      w: el.w,
      h: 0.85,
      d: el.d,
      mesh: padMesh,
    });
  }

  _buildConveyor(el, uid) {
    const dir = el.dir || [0, -1];
    const bodyGeo = this._trackGeo(new THREE.BoxGeometry(el.w, el.h, el.d));
    const bodyMat = this.textures.createBlockMaterial('stud', el.color || '#16a34a', 1, 2);
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.position.set(el.x, el.y, el.z);
    bodyMesh.receiveShadow = true;
    this.group.add(bodyMesh);

    // Directional animated belt overlay plane on top surface
    const isSideways = Math.abs(dir[0]) > Math.abs(dir[1]);
    const beltW = isSideways ? el.d : el.w;
    const beltD = isSideways ? el.w : el.d;
    const beltGeo = this._trackGeo(new THREE.PlaneGeometry(beltW * 0.94, beltD * 0.96));
    const beltMat = this.textures.createBlockMaterial(
      'conveyor',
      '#ffffff',
      1,
      Math.max(1, Math.round(beltD / 2.2))
    );
    const beltMesh = new THREE.Mesh(beltGeo, beltMat);
    beltMesh.rotation.x = -Math.PI / 2;
    if (dir[0] > 0.5) beltMesh.rotation.z = -Math.PI / 2;
    else if (dir[0] < -0.5) beltMesh.rotation.z = Math.PI / 2;
    else if (dir[1] > 0.5) beltMesh.rotation.z = Math.PI;
    beltMesh.position.set(el.x, el.y + el.h * 0.5 + 0.02, el.z);
    this.group.add(beltMesh);

    this.collision.addSolid({
      id: uid,
      x: el.x,
      y: el.y,
      z: el.z,
      w: el.w,
      h: el.h,
      d: el.d,
      surface: 'conveyor',
      conveyorDir: dir,
      conveyorForce: el.force || 6.0,
      tag: 'conveyor',
      mesh: bodyMesh,
    });
  }

  _buildLadder(el, uid) {
    const ladderGroup = new THREE.Group();
    ladderGroup.position.set(el.x, el.y, el.z);
    this.group.add(ladderGroup);

    const railMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: el.color || '#facc15',
        emissive: el.color || '#eab308',
        emissiveIntensity: 0.28,
        roughness: 0.35,
      })
    );

    const halfW = (el.w || 2.2) * 0.42;
    const railGeo = this._trackGeo(new THREE.BoxGeometry(0.18, el.h, 0.22));
    const leftRail = new THREE.Mesh(railGeo, railMat);
    leftRail.position.set(-halfW, 0, 0);
    const rightRail = new THREE.Mesh(railGeo, railMat);
    rightRail.position.set(halfW, 0, 0);
    ladderGroup.add(leftRail, rightRail);

    const rungCount = Math.max(4, Math.floor(el.h / 0.72));
    const rungGeo = this._trackGeo(new THREE.BoxGeometry(halfW * 2, 0.14, 0.18));
    for (let i = 0; i < rungCount; i++) {
      const ry = -el.h * 0.5 + 0.45 + (i / (rungCount - 1)) * (el.h - 0.9);
      const rung = new THREE.Mesh(rungGeo, railMat);
      rung.position.set(0, ry, 0);
      ladderGroup.add(rung);
    }

    // Generous trigger box so climbing up and stepping onto the upper deck feels effortless
    this.collision.addTrigger({
      id: uid,
      kind: 'ladder',
      x: el.x,
      y: el.y + 0.35,
      z: el.z + 0.25,
      w: (el.w || 2.2) + 0.4,
      h: el.h + 1.0,
      d: (el.d || 0.5) + 0.9,
      mesh: ladderGroup,
    });
  }

  _buildCoin(el, uid, coinGeo, coinMat) {
    const mesh = new THREE.Mesh(coinGeo, coinMat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(el.x, el.y, el.z);
    this.group.add(mesh);

    const trigger = this.collision.addTrigger({
      id: uid,
      kind: 'coin',
      x: el.x,
      y: el.y,
      z: el.z,
      w: 1.35,
      h: 1.5,
      d: 1.35,
      mesh,
      userData: { value: 10, mesh },
    });

    this.coins.push({
      mesh,
      trigger,
      baseY: el.y,
      phase: Math.random() * Math.PI * 2,
    });
  }

  _buildVictoryTrophy(el, uid) {
    const trophyGroup = new THREE.Group();
    trophyGroup.position.set(el.x, el.y, el.z);
    this.group.add(trophyGroup);

    const goldMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#eab308',
        emissiveIntensity: 0.55,
        metalness: 0.72,
        roughness: 0.18,
      })
    );

    const base = new THREE.Mesh(this._trackGeo(new THREE.CylinderGeometry(1.1, 1.35, 0.65, 16)), goldMat);
    base.position.set(0, -0.7, 0);
    const cup = new THREE.Mesh(this._trackGeo(new THREE.CylinderGeometry(1.2, 0.75, 1.5, 16)), goldMat);
    cup.position.set(0, 0.35, 0);
    const crownRing = new THREE.Mesh(this._trackGeo(new THREE.TorusGeometry(1.5, 0.14, 10, 28)), goldMat);
    crownRing.rotation.x = Math.PI / 2;
    crownRing.position.set(0, 1.25, 0);
    trophyGroup.add(base, cup, crownRing);

    const signTex = this.textures.createSignTexture(
      'GRAND VICTORY CROWN',
      'TOUCH TO CLAIM +250 STARCOINS!',
      '#0f172a',
      '#facc15'
    );
    const signMat = this._trackMat(new THREE.SpriteMaterial({ map: signTex, transparent: true }));
    const sign = new THREE.Sprite(signMat);
    sign.scale.set(6.2, 1.9, 1);
    sign.position.set(0, 3.3, 0);
    trophyGroup.add(sign);

    this.collision.addTrigger({
      id: uid,
      kind: 'trophy',
      x: el.x,
      y: el.y,
      z: el.z,
      w: 3.4,
      h: 3.5,
      d: 3.4,
      mesh: trophyGroup,
      userData: { reward: 250, pos: { x: el.x, y: el.y + 1, z: el.z } },
    });

    this.trophy = { group: trophyGroup, baseY: el.y, x: el.x, z: el.z };
  }

  /**
   * Adds lightweight stylized distant sky clouds along the 720-unit vertical Obby climb.
   */
  _buildFloatingBackdrop() {
    const cloudMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.92,
        transparent: true,
        opacity: 0.78,
      })
    );
    const cloudGeo = this._trackGeo(new THREE.BoxGeometry(1, 1, 1));

    for (let i = 0; i < 24; i++) {
      const z = -i * 31;
      const y = (i / 24) * 98 + (i % 3) * 4 - 4;
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (18 + (i % 4) * 6);

      const puff = new THREE.Mesh(cloudGeo, cloudMat);
      puff.scale.set(9 + (i % 3) * 3, 2.2, 5 + (i % 2) * 2);
      puff.position.set(x, y, z);
      this.group.add(puff);
    }
  }

  /**
   * Triggered by PhysicsEngine whenever player steps on a falling tile or glass panel.
   */
  handleTileStep(collider) {
    if (!collider || !collider.userData) return;

    if (collider.tag === 'falling') {
      const tile = collider.userData;
      if (tile.state === 'idle') {
        tile.state = 'shaking';
        tile.timer = 0.72;
      }
    } else if (collider.tag === 'glass') {
      const glass = collider.userData;
      if (glass.broken) return;

      if (!glass.safe) {
        glass.broken = true;
        glass.respawnTimer = 4.2;
        glass.collider.active = false;
        glass.mesh.visible = false;
        if (this.particles) {
          this.particles.emitBlockPuff(glass.pos, '#bae6fd');
        }
      } else {
        // Subtle green-cyan highlight to reward finding a safe pane
        glass.mat.emissive.set('#22c55e');
        glass.mat.emissiveIntensity = 0.35;
      }
    }
  }

  startVictoryCelebration() {
    this.victoryCelebration = true;
    this.fireworkTimer = 0;
  }

  /**
   * Runs inside the fixed 60 FPS physics sub-step to update moving platforms,
   * rotating spinners, and swinging pendulums BEFORE player collision runs.
   */
  stepPhysics(dt) {
    this.physicsTime += dt;

    // 1. Moving platforms
    for (let i = 0; i < this.movingPlatforms.length; i++) {
      const mp = this.movingPlatforms[i];
      const offset = Math.sin(this.physicsTime * mp.speed + mp.phase) * mp.range;
      const nx = mp.axis === 'x' ? mp.baseX + offset : mp.baseX;
      const ny = mp.axis === 'y' ? mp.baseY + offset : mp.baseY;
      const nz = mp.axis === 'z' ? mp.baseZ + offset : mp.baseZ;

      this.collision.updateSolidPosition(mp.collider, nx, ny, nz);
      mp.mesh.position.set(nx, ny, nz);
    }

    // 2. Rotating sweeper bars
    for (let i = 0; i < this.spinners.length; i++) {
      const sp = this.spinners[i];
      sp.collider.angle += sp.collider.speed * dt;
      sp.mesh.rotation.y = -sp.collider.angle;
    }

    // 3. Swinging pendulums
    for (let i = 0; i < this.pendulums.length; i++) {
      const p = this.pendulums[i];
      const angle = Math.sin(this.physicsTime * p.collider.speed + p.collider.phase) * p.collider.maxAngle;
      p.pivotGroup.rotation.z = angle;
      p.collider.bobX = p.collider.pivotX + Math.sin(angle) * p.collider.armLength;
      p.collider.bobY = p.collider.pivotY - Math.cos(angle) * p.collider.armLength;
      p.collider.bobZ = p.collider.pivotZ;
    }
  }

  /**
   * Runs every render frame for falling tile lifecycles, glass respawns, coins & fireworks.
   */
  update(dt) {
    this.visualTime += dt;

    // Falling tiles state machine
    for (let i = 0; i < this.fallingTiles.length; i++) {
      const t = this.fallingTiles[i];
      if (t.state === 'shaking') {
        t.timer -= dt;
        t.mesh.position.x = t.baseX + (Math.random() - 0.5) * 0.24;
        t.mesh.position.z = t.baseZ + (Math.random() - 0.5) * 0.24;
        t.mat.emissive.set('#ef4444');
        t.mat.emissiveIntensity = 0.45;
        if (t.timer <= 0) {
          t.state = 'falling';
          t.timer = 3.2;
          t.fallVel = 0;
          t.collider.active = false;
        }
      } else if (t.state === 'falling') {
        t.timer -= dt;
        t.fallVel -= 26 * dt;
        t.mesh.position.y += t.fallVel * dt;
        t.mat.opacity = Math.max(0, t.mat.opacity - dt * 1.6);
        if (t.timer <= 0) {
          t.state = 'idle';
          t.mesh.position.set(t.baseX, t.baseY, t.baseZ);
          t.mat.opacity = 1;
          t.mat.emissive.set('#000000');
          t.mat.emissiveIntensity = 0;
          t.collider.active = true;
        }
      }
    }

    // Shattered glass panels auto-respawn
    for (let i = 0; i < this.glassTiles.length; i++) {
      const g = this.glassTiles[i];
      if (!g.broken) continue;
      g.respawnTimer -= dt;
      if (g.respawnTimer <= 0) {
        g.broken = false;
        g.mesh.visible = true;
        g.collider.active = true;
      }
    }

    // Floating spinning StarCoins
    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i];
      if (!c.trigger.active) continue;
      c.mesh.rotation.z += dt * 3.0;
      c.mesh.position.y = c.baseY + Math.sin(this.visualTime * 3.4 + c.phase) * 0.22;
    }

    // Victory Trophy animation & sky fireworks
    if (this.trophy) {
      this.trophy.group.rotation.y += dt * 1.1;
      this.trophy.group.position.y = this.trophy.baseY + Math.sin(this.visualTime * 2.2) * 0.25;

      if (this.victoryCelebration && this.particles) {
        this.fireworkTimer -= dt;
        if (this.fireworkTimer <= 0) {
          this.fireworkTimer = 0.75;
          this.particles.emitFirework({
            x: this.trophy.x + (Math.random() - 0.5) * 14,
            y: this.trophy.baseY + 5 + Math.random() * 6,
            z: this.trophy.z + (Math.random() - 0.5) * 14,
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
    this.checkpoints.clear();
    this.movingPlatforms = [];
    this.spinners = [];
    this.pendulums = [];
    this.fallingTiles = [];
    this.glassTiles = [];
    this.coins = [];
  }
}
