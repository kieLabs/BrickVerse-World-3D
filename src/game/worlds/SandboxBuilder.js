import * as THREE from 'three';
import { SANDBOX_BLOCKS } from '@/data/shopItems';

const BLOCK_SIZE = 2;
const GRID_HALF_EXTENT = 16; // 32x32 buildable grid (-16..15 -> 64x64 world units)
const MAX_BUILD_HEIGHT = 18; // Up to 36 units high
const MAX_TOTAL_BLOCKS = 450;

/**
 * Block Builder Sandbox Studio
 * Supports 3D grid-snapped building, instant Play Test switching,
 * Desktop mouse + Mobile camera-aim raycasting, Undo & localStorage Save/Load.
 */
export class SandboxBuilder {
  constructor(scene, textures, collision, particles, audio, options = {}) {
    this.scene = scene;
    this.textures = textures;
    this.collision = collision;
    this.particles = particles;
    this.audio = audio;

    this.onSave = options.onSave || null;
    this.onBlockCountChange = options.onBlockCountChange || null;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.ownedGeometries = [];
    this.ownedMaterials = [];

    // Shared geometry for all placed blocks (keeps memory low even with 450 blocks)
    this.blockGeo = this._trackGeo(new THREE.BoxGeometry(BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE));
    this.padGeo = this._trackGeo(new THREE.BoxGeometry(BLOCK_SIZE * 0.96, 0.4, BLOCK_SIZE * 0.96));

    this.blocks = new Map(); // key "gx,gy,gz" -> block record
    this.raycastMeshes = [];
    this.undoStack = [];

    this.selectedBlockId = SANDBOX_BLOCKS[0].id;
    this.buildMode = true; // true = Build Mode, false = Play Test Mode
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 26;
    this._ndc = new THREE.Vector2(0, 0);

    // Default spawn & custom checkpoint tracking
    this.defaultSpawn = { x: 0, y: 0.25, z: 12, yaw: Math.PI };
    this.activeCheckpoint = { ...this.defaultSpawn };
    this.spawnPoint = { ...this.defaultSpawn };

    this.elapsed = 0;

    this._buildStudioBase();
    this._buildGhostPreview();

    const saved = Array.isArray(options.initialBlocks) ? options.initialBlocks : [];
    if (saved.length > 0) {
      this.loadBlocks(saved, false);
    } else {
      this.loadStarterTemplate(false);
    }
  }

  _trackGeo(geo) {
    this.ownedGeometries.push(geo);
    return geo;
  }

  _trackMat(mat) {
    this.ownedMaterials.push(mat);
    return mat;
  }

  _gridKey(gx, gy, gz) {
    return `${gx},${gy},${gz}`;
  }

  _gridToWorld(gx, gy, gz) {
    return {
      x: gx * BLOCK_SIZE,
      y: gy * BLOCK_SIZE + BLOCK_SIZE * 0.5,
      z: gz * BLOCK_SIZE,
    };
  }

  _worldToGrid(wx, wy, wz) {
    return {
      gx: Math.round(wx / BLOCK_SIZE),
      gy: Math.floor(Math.max(0, wy) / BLOCK_SIZE),
      gz: Math.round(wz / BLOCK_SIZE),
    };
  }

  /**
   * Builds the 64x64 Sandbox baseplate (top at Y = 0), decorative border, sky sign & grid helper.
   */
  _buildStudioBase() {
    const floorSize = GRID_HALF_EXTENT * 2 * BLOCK_SIZE; // 64
    const floorGeo = this._trackGeo(new THREE.BoxGeometry(floorSize, 2, floorSize));
    const floorMat = this.textures.createBlockMaterial('stud', '#475569', 16, 16);
    this.baseplateMesh = new THREE.Mesh(floorGeo, floorMat);
    this.baseplateMesh.position.set(0, -1, 0);
    this.baseplateMesh.receiveShadow = true;
    this.baseplateMesh.userData = { isBaseplate: true };
    this.group.add(this.baseplateMesh);
    this.raycastMeshes.push(this.baseplateMesh);

    this.collision.addSolid({
      id: 'sandbox_baseplate',
      x: 0,
      y: -1,
      z: 0,
      w: floorSize,
      h: 2,
      d: floorSize,
      tag: 'baseplate',
      mesh: this.baseplateMesh,
    });

    // Subtle neon studio boundary frame around the floor
    const trimMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#a855f7',
        emissive: '#9333ea',
        emissiveIntensity: 0.55,
      })
    );
    const half = floorSize * 0.5;
    const borders = [
      { x: 0, z: -half - 0.35, w: floorSize + 1.4, d: 0.7 },
      { x: 0, z: half + 0.35, w: floorSize + 1.4, d: 0.7 },
      { x: -half - 0.35, z: 0, w: 0.7, d: floorSize },
      { x: half + 0.35, z: 0, w: 0.7, d: floorSize },
    ];
    borders.forEach((b) => {
      const m = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(b.w, 0.5, b.d)), trimMat);
      m.position.set(b.x, 0.1, b.z);
      this.group.add(m);
    });

    // Crisp 2x2 studio grid lines visible during Build Mode
    this.gridHelper = new THREE.GridHelper(floorSize, GRID_HALF_EXTENT * 2, '#c084fc', '#64748b');
    this.gridHelper.position.set(0, 0.025, 0);
    if (Array.isArray(this.gridHelper.material)) {
      this.gridHelper.material.forEach((mat) => {
        mat.transparent = true;
        mat.opacity = 0.45;
      });
    } else {
      this.gridHelper.material.transparent = true;
      this.gridHelper.material.opacity = 0.45;
    }
    this.group.add(this.gridHelper);

    // Floating Sandbox Studio welcome sign
    const signTex = this.textures.createSignTexture(
      'SANDBOX STUDIO',
      'BUILD YOUR OWN 3D OBBY • SWITCH TO PLAY TEST',
      '#0f172a',
      '#c084fc'
    );
    const signMat = this._trackMat(new THREE.SpriteMaterial({ map: signTex, transparent: true }));
    const sign = new THREE.Sprite(signMat);
    sign.scale.set(7.4, 2.2, 1);
    sign.position.set(0, 7.5, -24);
    this.group.add(sign);
  }

  /**
   * Holographic ghost cube showing exact snapped placement position in Build Mode.
   */
  _buildGhostPreview() {
    const ghostGeo = this._trackGeo(new THREE.BoxGeometry(BLOCK_SIZE + 0.05, BLOCK_SIZE + 0.05, BLOCK_SIZE + 0.05));
    this.ghostMat = this._trackMat(
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      })
    );
    this.ghostMesh = new THREE.Mesh(ghostGeo, this.ghostMat);
    this.ghostMesh.visible = false;

    const edgesGeo = this._trackGeo(new THREE.EdgesGeometry(ghostGeo));
    const edgesMat = this._trackMat(new THREE.LineBasicMaterial({ color: '#ffffff' }));
    const wireframe = new THREE.LineSegments(edgesGeo, edgesMat);
    this.ghostMesh.add(wireframe);

    this.group.add(this.ghostMesh);
  }

  setSelectedBlock(blockId) {
    const spec = SANDBOX_BLOCKS.find((b) => b.id === blockId);
    if (!spec) return;
    this.selectedBlockId = spec.id;
    this.ghostMat.color.set(spec.color);
  }

  /**
   * Instant toggle between Build Mode (grid + ghost + safe lava) and Play Test Mode (live hazards).
   */
  setBuildMode(isBuilding) {
    this.buildMode = Boolean(isBuilding);
    this.gridHelper.visible = this.buildMode;
    if (!this.buildMode) {
      this.ghostMesh.visible = false;
    }

    // Activate or deactivate lava triggers depending on mode
    this.blocks.forEach((rec) => {
      if (rec.spec.kind === 'lava' && rec.trigger) {
        rec.trigger.active = !this.buildMode;
      }
    });
  }

  getSpawnPoint() {
    return { ...this.activeCheckpoint };
  }

  setCheckpointPosition(pos) {
    this.activeCheckpoint = {
      x: pos.x,
      y: pos.y + 0.25,
      z: pos.z,
      yaw: Math.PI,
    };
  }

  /**
   * Places a single snapped 3D block at integer grid coordinates (gx, gy, gz).
   */
  placeBlockAtGrid(gx, gy, gz, blockId = this.selectedBlockId, recordUndo = true, emitFx = true) {
    if (
      gx < -GRID_HALF_EXTENT ||
      gx >= GRID_HALF_EXTENT ||
      gz < -GRID_HALF_EXTENT ||
      gz >= GRID_HALF_EXTENT ||
      gy < 0 ||
      gy >= MAX_BUILD_HEIGHT
    ) {
      return false;
    }

    if (this.blocks.size >= MAX_TOTAL_BLOCKS) {
      return false;
    }

    const key = this._gridKey(gx, gy, gz);
    if (this.blocks.has(key)) return false;

    const spec = SANDBOX_BLOCKS.find((b) => b.id === blockId) || SANDBOX_BLOCKS[0];
    const worldPos = this._gridToWorld(gx, gy, gz);
    const id = `sb_${key}`;

    const mat = this.textures.createBlockMaterial(spec.texture || 'stud', spec.color, 1, 1);
    const mesh = new THREE.Mesh(this.blockGeo, mat);
    mesh.position.set(worldPos.x, worldPos.y, worldPos.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { isSandboxBlock: true, gridKey: key, gx, gy, gz };
    this.group.add(mesh);
    this.raycastMeshes.push(mesh);

    // Register solid collider for every block so player can walk/build on top of it
    const solid = this.collision.addSolid({
      id,
      x: worldPos.x,
      y: worldPos.y,
      z: worldPos.z,
      w: BLOCK_SIZE,
      h: BLOCK_SIZE,
      d: BLOCK_SIZE,
      tag: spec.id === 'glass' ? 'glass' : 'sandbox_block',
      mesh,
    });

    // Optional functional trigger overlay for Jump Pad, Speed Pad, Lava, or Checkpoint blocks
    let trigger = null;
    if (spec.kind === 'jumppad') {
      trigger = this.collision.addTrigger({
        id,
        kind: 'jumppad',
        x: worldPos.x,
        y: worldPos.y + BLOCK_SIZE * 0.5 + 0.2,
        z: worldPos.z,
        w: BLOCK_SIZE,
        h: 0.65,
        d: BLOCK_SIZE,
        bounce: 23,
        mesh,
      });
    } else if (spec.kind === 'speedpad') {
      trigger = this.collision.addTrigger({
        id,
        kind: 'speedpad',
        x: worldPos.x,
        y: worldPos.y + BLOCK_SIZE * 0.5 + 0.25,
        z: worldPos.z,
        w: BLOCK_SIZE,
        h: 0.75,
        d: BLOCK_SIZE,
        mesh,
      });
    } else if (spec.kind === 'lava') {
      trigger = this.collision.addTrigger({
        id,
        kind: 'lava',
        x: worldPos.x,
        y: worldPos.y + 0.1,
        z: worldPos.z,
        w: BLOCK_SIZE + 0.08,
        h: BLOCK_SIZE + 0.25,
        d: BLOCK_SIZE + 0.08,
        active: !this.buildMode,
        mesh,
      });
    } else if (spec.kind === 'checkpoint') {
      trigger = this.collision.addTrigger({
        id,
        kind: 'checkpoint',
        x: worldPos.x,
        y: worldPos.y + BLOCK_SIZE * 0.5 + 0.9,
        z: worldPos.z,
        w: BLOCK_SIZE + 0.2,
        h: 1.8,
        d: BLOCK_SIZE + 0.2,
        mesh,
        userData: {
          isSandboxCheckpoint: true,
          pos: { x: worldPos.x, y: worldPos.y + BLOCK_SIZE * 0.5 + 0.2, z: worldPos.z },
        },
      });
    }

    this.blocks.set(key, {
      key,
      id,
      gx,
      gy,
      gz,
      blockId: spec.id,
      spec,
      mesh,
      solid,
      trigger,
      worldPos,
    });

    if (recordUndo) {
      this.undoStack.push({ action: 'place', gx, gy, gz, blockId: spec.id });
      if (this.undoStack.length > 60) this.undoStack.shift();
      this._notifyChange();
    }

    if (emitFx) {
      if (this.particles) this.particles.emitBlockPuff(worldPos, spec.color);
      if (this.audio) this.audio.playPlace();
    }

    return true;
  }

  /**
   * Removes a placed block at (gx, gy, gz) and frees its colliders.
   */
  removeBlockAtGrid(gx, gy, gz, recordUndo = true, emitFx = true) {
    const key = this._gridKey(gx, gy, gz);
    const rec = this.blocks.get(key);
    if (!rec) return false;

    this.group.remove(rec.mesh);
    this.raycastMeshes = this.raycastMeshes.filter((m) => m !== rec.mesh);
    this.collision.removeById(rec.id);
    this.blocks.delete(key);

    if (recordUndo) {
      this.undoStack.push({ action: 'delete', gx, gy, gz, blockId: rec.blockId });
      if (this.undoStack.length > 60) this.undoStack.shift();
      this._notifyChange();
    }

    if (emitFx) {
      if (this.particles) this.particles.emitBlockPuff(rec.worldPos, rec.spec.color);
      if (this.audio) this.audio.playDelete();
    }

    return true;
  }

  /**
   * Checks whether placing a block at (gx, gy, gz) would trap the player inside it.
   */
  _overlapsPlayer(gx, gy, gz, playerPos) {
    if (!playerPos) return false;
    const wp = this._gridToWorld(gx, gy, gz);
    const half = BLOCK_SIZE * 0.5 + 0.35;
    const hitX = Math.abs(playerPos.x - wp.x) < half;
    const hitZ = Math.abs(playerPos.z - wp.z) < half;
    const hitY = playerPos.y + 1.8 > wp.y - BLOCK_SIZE * 0.5 && playerPos.y < wp.y + BLOCK_SIZE * 0.5;
    return hitX && hitZ && hitY;
  }

  /**
   * Raycasts from NDC coordinates against baseplate & placed blocks to find placement/delete target.
   */
  _raycastTarget(camera, ndcX = 0, ndcY = 0) {
    this._ndc.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this._ndc, camera);
    const hits = this.raycaster.intersectObjects(this.raycastMeshes, false);
    if (!hits.length) return null;

    const hit = hits[0];
    const obj = hit.object;
    const normal = hit.face ? hit.face.normal.clone() : new THREE.Vector3(0, 1, 0);

    // Target grid cell for placing a new block adjacent to the struck face
    let placeGrid;
    if (obj.userData?.isSandboxBlock) {
      placeGrid = {
        gx: obj.userData.gx + Math.round(normal.x),
        gy: obj.userData.gy + Math.round(normal.y),
        gz: obj.userData.gz + Math.round(normal.z),
      };
    } else {
      // Struck the baseplate floor
      placeGrid = this._worldToGrid(hit.point.x, 0.1, hit.point.z);
      placeGrid.gy = 0;
    }

    const deleteGrid = obj.userData?.isSandboxBlock
      ? { gx: obj.userData.gx, gy: obj.userData.gy, gz: obj.userData.gz }
      : null;

    return { placeGrid, deleteGrid, point: hit.point };
  }

  /**
   * Desktop viewport click handler (Left click = Place, Right click = Delete).
   */
  handleViewportClick(camera, domElement, clientX, clientY, button, playerPos) {
    if (!this.buildMode || !domElement) return false;
    const rect = domElement.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;

    const target = this._raycastTarget(camera, ndcX, ndcY);
    if (!target) return false;

    if (button === 2) {
      if (target.deleteGrid) {
        return this.removeBlockAtGrid(target.deleteGrid.gx, target.deleteGrid.gy, target.deleteGrid.gz);
      }
      return false;
    }

    if (button === 0 && target.placeGrid) {
      const { gx, gy, gz } = target.placeGrid;
      if (this._overlapsPlayer(gx, gy, gz, playerPos)) return false;
      return this.placeBlockAtGrid(gx, gy, gz, this.selectedBlockId);
    }

    return false;
  }

  /**
   * Mobile / Keyboard quick-action (E / Build Button or Q / Delete Button) using screen center aim.
   */
  performAimAction(action, camera, playerPos) {
    if (!this.buildMode) return false;

    const target = this._raycastTarget(camera, 0, -0.06);
    if (action === 'delete') {
      if (target && target.deleteGrid) {
        return this.removeBlockAtGrid(target.deleteGrid.gx, target.deleteGrid.gy, target.deleteGrid.gz);
      }
      return false;
    }

    if (action === 'place') {
      if (target && target.placeGrid) {
        const { gx, gy, gz } = target.placeGrid;
        if (!this._overlapsPlayer(gx, gy, gz, playerPos)) {
          return this.placeBlockAtGrid(gx, gy, gz, this.selectedBlockId);
        }
      }
      // Fallback: place 1 block ahead of player feet if aiming toward open sky
      if (playerPos) {
        const forward = new THREE.Vector3();
        camera.getWorldDirection(forward);
        forward.y = 0;
        if (forward.lengthSq() > 0.001) forward.normalize();
        const wx = playerPos.x + forward.x * (BLOCK_SIZE * 1.4);
        const wz = playerPos.z + forward.z * (BLOCK_SIZE * 1.4);
        const g = this._worldToGrid(wx, playerPos.y, wz);
        if (!this._overlapsPlayer(g.gx, g.gy, g.gz, playerPos)) {
          return this.placeBlockAtGrid(g.gx, g.gy, g.gz, this.selectedBlockId);
        }
      }
    }

    return false;
  }

  /**
   * Reverts the latest build or delete operation.
   */
  undo() {
    if (this.undoStack.length === 0) return false;
    const last = this.undoStack.pop();
    if (last.action === 'place') {
      this.removeBlockAtGrid(last.gx, last.gy, last.gz, false, true);
    } else if (last.action === 'delete') {
      this.placeBlockAtGrid(last.gx, last.gy, last.gz, last.blockId, false, true);
    }
    this._notifyChange();
    return true;
  }

  /**
   * Clears all custom blocks on the baseplate.
   */
  clearAll(persist = true) {
    const keys = Array.from(this.blocks.keys());
    keys.forEach((key) => {
      const rec = this.blocks.get(key);
      if (!rec) return;
      this.group.remove(rec.mesh);
      this.collision.removeById(rec.id);
    });
    this.blocks.clear();
    this.raycastMeshes = [this.baseplateMesh];
    this.undoStack = [];
    this.activeCheckpoint = { ...this.defaultSpawn };
    if (persist) this._notifyChange();
  }

  /**
   * Loads an array of serialized { gx, gy, gz, blockId } records.
   */
  loadBlocks(blockList, persist = false) {
    this.clearAll(false);
    if (!Array.isArray(blockList)) return;
    blockList.forEach((item) => {
      if (typeof item.gx === 'number' && typeof item.gy === 'number' && typeof item.gz === 'number') {
        this.placeBlockAtGrid(item.gx, item.gy, item.gz, item.blockId || 'grass', false, false);
      }
    });
    if (persist) this._notifyChange();
    else if (this.onBlockCountChange) this.onBlockCountChange(this.blocks.size);
  }

  /**
   * Places a fun starter mini-obby sample when opening Sandbox Studio for the first time.
   */
  loadStarterTemplate(persist = true) {
    const starter = [
      { gx: 0, gy: 0, gz: 2, blockId: 'grass' },
      { gx: 0, gy: 0, gz: 0, blockId: 'blue' },
      { gx: 0, gy: 1, gz: -2, blockId: 'yellow' },
      { gx: 0, gy: 1, gz: -4, blockId: 'jumppad' },
      { gx: 0, gy: 4, gz: -7, blockId: 'neon' },
      { gx: -1, gy: 4, gz: -7, blockId: 'purple' },
      { gx: 1, gy: 4, gz: -7, blockId: 'purple' },
      { gx: 0, gy: 4, gz: -9, blockId: 'checkpoint' },
      { gx: -2, gy: 0, gz: -4, blockId: 'lava' },
      { gx: 2, gy: 0, gz: -4, blockId: 'lava' },
    ];
    this.loadBlocks(starter, persist);
  }

  serialize() {
    const list = [];
    this.blocks.forEach((rec) => {
      list.push({ gx: rec.gx, gy: rec.gy, gz: rec.gz, blockId: rec.blockId });
    });
    return list;
  }

  getBlockCount() {
    return this.blocks.size;
  }

  _notifyChange() {
    if (this.onBlockCountChange) {
      this.onBlockCountChange(this.blocks.size);
    }
    if (this.onSave) {
      this.onSave(this.serialize());
    }
  }

  /**
   * Updates the translucent ghost preview block every frame in Build Mode.
   */
  update(dt, camera, playerPos) {
    this.elapsed += dt;

    if (!this.buildMode || !camera) {
      this.ghostMesh.visible = false;
      return;
    }

    const target = this._raycastTarget(camera, 0, -0.06);
    if (target && target.placeGrid) {
      const { gx, gy, gz } = target.placeGrid;
      const inBounds =
        gx >= -GRID_HALF_EXTENT &&
        gx < GRID_HALF_EXTENT &&
        gz >= -GRID_HALF_EXTENT &&
        gz < GRID_HALF_EXTENT &&
        gy >= 0 &&
        gy < MAX_BUILD_HEIGHT;

      if (inBounds && !this._overlapsPlayer(gx, gy, gz, playerPos)) {
        const wp = this._gridToWorld(gx, gy, gz);
        this.ghostMesh.position.set(wp.x, wp.y, wp.z);
        this.ghostMat.opacity = 0.28 + Math.sin(this.elapsed * 5.5) * 0.08;
        this.ghostMesh.visible = true;
        return;
      }
    }

    this.ghostMesh.visible = false;
  }

  dispose() {
    this.scene.remove(this.group);
    this.blocks.clear();
    this.raycastMeshes = [];
    this.undoStack = [];
    this.ownedGeometries.forEach((g) => g.dispose());
    this.ownedMaterials.forEach((m) => m.dispose());
    this.ownedGeometries = [];
    this.ownedMaterials = [];
  }
}
