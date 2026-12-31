import * as THREE from 'three';

/**
 * 8-Stage Progressive 3D Tycoon Upgrades
 */
export const TYCOON_UPGRADES = [
  {
    id: 'pad_base',
    title: 'Starter Coin Dropper',
    cost: 0,
    incomeBonus: 4,
    padPos: { x: -4, z: -2 },
    color: '#38bdf8',
  },
  {
    id: 'pad_walls',
    title: 'Neon Base Walls',
    cost: 40,
    incomeBonus: 3,
    padPos: { x: -9, z: 6 },
    color: '#22c55e',
  },
  {
    id: 'pad_dropper2',
    title: 'Twin Turbo Dropper',
    cost: 80,
    incomeBonus: 6,
    padPos: { x: -4, z: -8 },
    color: '#facc15',
  },
  {
    id: 'pad_bridge',
    title: 'Rainbow Sky Bridge',
    cost: 120,
    incomeBonus: 6,
    padPos: { x: 10, z: 0 },
    color: '#ec4899',
  },
  {
    id: 'pad_fountain',
    title: 'StarCoin Fountain',
    cost: 175,
    incomeBonus: 9,
    padPos: { x: 22, z: 0 },
    color: '#38bdf8',
  },
  {
    id: 'pad_watchtower',
    title: 'Lookout Sky Tower',
    cost: 240,
    incomeBonus: 12,
    padPos: { x: 9, z: -10 },
    color: '#a855f7',
  },
  {
    id: 'pad_hyperdropper',
    title: 'Quantum Core Dropper',
    cost: 320,
    incomeBonus: 18,
    padPos: { x: -10, z: -10 },
    color: '#14b8a6',
  },
  {
    id: 'pad_monument',
    title: 'Golden Crown Monument',
    cost: 450,
    incomeBonus: 30,
    padPos: { x: 22, z: -10 },
    color: '#facc15',
  },
];

/**
 * Mini Coin Tycoon Island
 * Step onto the glowing Collector Vault pad to claim passive StarCoins,
 * and step onto glowing Unlock Pads to construct your 3D Tycoon empire piece by piece.
 */
export class CoinTycoon {
  constructor(scene, textures, collision, particles, audio, unlockedIds = ['pad_base']) {
    this.scene = scene;
    this.textures = textures;
    this.collision = collision;
    this.particles = particles;
    this.audio = audio;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.ownedGeometries = [];
    this.ownedMaterials = [];

    this.spawnPoint = { x: 0, y: 0.7, z: 12, yaw: Math.PI };

    this.unlockedSet = new Set(Array.isArray(unlockedIds) && unlockedIds.length > 0 ? unlockedIds : ['pad_base']);
    this.unlockedSet.add('pad_base');

    this.padVisuals = new Map();
    this.builtUpgrades = new Set();

    // Live coin dropper & collector vault state
    this.vaultCoins = 20;
    this.dropTimer = 0;
    this.droppedCubes = [];
    this.cubeGeo = this._trackGeo(new THREE.BoxGeometry(0.65, 0.65, 0.65));
    this.cubeMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#eab308',
        emissiveIntensity: 0.5,
        metalness: 0.65,
        roughness: 0.2,
      })
    );

    this.padCooldown = 0;
    this.fountainWater = null;
    this.monumentCrown = null;
    this.collectorBeam = null;
    this.elapsed = 0;

    this._buildMainIsland();
    this._buildCollectorVault();
    this._buildAllPadsAndUnlockedStructures();
  }

  _trackGeo(geo) {
    this.ownedGeometries.push(geo);
    return geo;
  }

  _trackMat(mat) {
    this.ownedMaterials.push(mat);
    return mat;
  }

  _addSolidBlock({ x, y, z, w, h, d, color = '#38bdf8', texture = 'stud', solid = true, castShadow = true }) {
    const repX = Math.max(1, Math.round(w / 2));
    const repZ = Math.max(1, Math.round(d / 2));
    const geo = this._trackGeo(new THREE.BoxGeometry(w, h, d));
    const mat = this.textures.createBlockMaterial(texture, color, repX, repZ);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    if (solid) {
      this.collision.addSolid({ x, y, z, w, h, d, mesh });
    }
    return mesh;
  }

  _buildMainIsland() {
    // Primary Tycoon Island (30x30, top surface = Y 0.5)
    this._addSolidBlock({
      x: 0,
      y: -0.5,
      z: 0,
      w: 30,
      h: 2,
      d: 30,
      color: '#22c55e',
      texture: 'grass-top',
      castShadow: false,
    });

    // Under-island rock tier
    this._addSolidBlock({
      x: 0,
      y: -3.0,
      z: 0,
      w: 22,
      h: 3.0,
      d: 22,
      color: '#78716c',
      texture: 'stud',
      solid: false,
      castShadow: false,
    });

    // Secondary Annex Island (reachable once Rainbow Sky Bridge is unlocked)
    this._addSolidBlock({
      x: 24,
      y: -0.5,
      z: -3,
      w: 16,
      h: 2,
      d: 22,
      color: '#10b981',
      texture: 'grass-top',
      castShadow: false,
    });
    this._addSolidBlock({
      x: 24,
      y: -2.8,
      z: -3,
      w: 11,
      h: 2.6,
      d: 15,
      color: '#57534e',
      texture: 'stud',
      solid: false,
      castShadow: false,
    });

    // Welcome sign
    const signTex = this.textures.createSignTexture(
      'COIN TYCOON ISLAND',
      'STEP ON GREEN PADS TO BUILD YOUR EMPIRE!',
      '#0f172a',
      '#10b981'
    );
    const signMat = this._trackMat(new THREE.SpriteMaterial({ map: signTex, transparent: true }));
    const sign = new THREE.Sprite(signMat);
    sign.scale.set(7.4, 2.2, 1);
    sign.position.set(0, 6.8, -14.5);
    this.group.add(sign);
  }

  /**
   * Builds the Central Conveyor Collector Vault & glowing golden Collect Pad.
   */
  _buildCollectorVault() {
    // Conveyor track feeding coins from droppers at z=-9 to collector vault at z=+5
    const beltMat = this.textures.createBlockMaterial('conveyor', '#ffffff', 1, 6);
    const beltMesh = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(2.8, 0.45, 13.5)), beltMat);
    beltMesh.position.set(-4, 0.72, -1.5);
    this.group.add(beltMesh);

    this.collision.addSolid({
      x: -4,
      y: 0.72,
      z: -1.5,
      w: 2.8,
      h: 0.45,
      d: 13.5,
      surface: 'conveyor',
      conveyorDir: [0, 1],
      conveyorForce: 4.5,
    });

    // Glowing Collector Vault Machine at end of conveyor (x=-4, z=6.2)
    this._addSolidBlock({ x: -4, y: 1.75, z: 6.2, w: 3.4, h: 2.5, d: 2.4, color: '#1e293b', texture: 'stud' });

    const beamMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#eab308',
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.65,
      })
    );
    this.collectorBeam = new THREE.Mesh(this._trackGeo(new THREE.CylinderGeometry(0.9, 1.1, 2.4, 14)), beamMat);
    this.collectorBeam.position.set(0.2, 1.8, 6.2);
    this.group.add(this.collectorBeam);

    // Golden Step-On Collect Pad right next to the vault (x=0.2, z=6.2)
    const padMat = this.textures.createBlockMaterial('neon', '#facc15', 1, 1);
    const padMesh = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(3.2, 0.25, 3.2)), padMat);
    padMesh.position.set(0.2, 0.62, 6.2);
    this.group.add(padMesh);

    const signTex = this.textures.createSignTexture(
      'COLLECT STARCOINS',
      'STEP ON GOLD PAD TO CLAIM',
      '#0f172a',
      '#facc15'
    );
    const signMat = this._trackMat(new THREE.SpriteMaterial({ map: signTex, transparent: true }));
    const sign = new THREE.Sprite(signMat);
    sign.scale.set(4.5, 1.4, 1);
    sign.position.set(0.2, 3.8, 6.2);
    this.group.add(sign);

    this.collision.addTrigger({
      id: 'tycoon_collector_vault',
      kind: 'tycoonPad',
      x: 0.2,
      y: 1.5,
      z: 6.2,
      w: 3.2,
      h: 2.0,
      d: 3.2,
      userData: {
        isCollector: true,
        padId: 'collector',
        title: 'StarCoin Vault',
      },
    });
  }

  _buildAllPadsAndUnlockedStructures() {
    TYCOON_UPGRADES.forEach((up) => {
      if (this.unlockedSet.has(up.id)) {
        this._constructUpgrade3D(up.id, false);
      } else {
        this._createBuyPad(up);
      }
    });
  }

  _createBuyPad(up) {
    const padGroup = new THREE.Group();
    padGroup.position.set(up.padPos.x, 0.5, up.padPos.z);
    this.group.add(padGroup);

    const padMat = this.textures.createBlockMaterial('neon', up.color, 1, 1);
    const padMesh = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(3.2, 0.28, 3.2)), padMat);
    padMesh.position.set(0, 0.14, 0);
    padGroup.add(padMesh);

    const signTex = this.textures.createSignTexture(
      up.title.toUpperCase(),
      `BUY: ${up.cost} STARCOINS (+${up.incomeBonus}/TICK)`,
      '#0f172a',
      up.color
    );
    const signMat = this._trackMat(new THREE.SpriteMaterial({ map: signTex, transparent: true }));
    const sign = new THREE.Sprite(signMat);
    sign.scale.set(4.8, 1.5, 1);
    sign.position.set(0, 2.3, 0);
    padGroup.add(sign);

    const trigger = this.collision.addTrigger({
      id: `tycoon_buy_${up.id}`,
      kind: 'tycoonPad',
      x: up.padPos.x,
      y: 1.4,
      z: up.padPos.z,
      w: 3.2,
      h: 2.0,
      d: 3.2,
      userData: {
        isCollector: false,
        padId: up.id,
        cost: up.cost,
        title: up.title,
      },
    });

    this.padVisuals.set(up.id, { group: padGroup, trigger });
  }

  /**
   * Builds the actual 3D architecture for each unlocked Tycoon upgrade.
   */
  _constructUpgrade3D(id, withFx = true) {
    if (this.builtUpgrades.has(id)) return;
    this.builtUpgrades.add(id);

    // Hide & disable buy pad if present
    const pad = this.padVisuals.get(id);
    if (pad) {
      pad.group.visible = false;
      pad.trigger.active = false;
    }

    let fxPos = new THREE.Vector3(0, 2, 0);

    if (id === 'pad_base') {
      // Starter Dropper Machine feeding conveyor at x=-4, z=-3.5
      this._addSolidBlock({ x: -6.2, y: 2.0, z: -3.5, w: 2.2, h: 3.0, d: 2.2, color: '#38bdf8', texture: 'stud' });
      this._addSolidBlock({ x: -4.8, y: 2.8, z: -3.5, w: 1.6, h: 0.9, d: 1.2, color: '#1e293b', texture: 'neon' });
      fxPos.set(-5.5, 2.5, -3.5);
    } else if (id === 'pad_walls') {
      // Perimeter Neon Walls around Main Island
      this._addSolidBlock({ x: -14.4, y: 2.0, z: 0, w: 1.0, h: 3.0, d: 29, color: '#334155', texture: 'stud' });
      this._addSolidBlock({ x: 0, y: 2.0, z: -14.4, w: 29, h: 3.0, d: 1.0, color: '#334155', texture: 'stud' });
      this._addSolidBlock({ x: -8.5, y: 2.0, z: 14.4, w: 12, h: 3.0, d: 1.0, color: '#334155', texture: 'stud' });
      this._addSolidBlock({ x: 8.5, y: 2.0, z: 14.4, w: 12, h: 3.0, d: 1.0, color: '#334155', texture: 'stud' });
      // Neon corner beacons
      [
        [-14.2, -14.2],
        [14.2, -14.2],
        [-14.2, 14.2],
        [14.2, 14.2],
      ].forEach(([cx, cz]) => {
        this._addSolidBlock({ x: cx, y: 4.3, z: cz, w: 1.4, h: 1.6, d: 1.4, color: '#22c55e', texture: 'neon' });
      });
      fxPos.set(-9, 2.5, 6);
    } else if (id === 'pad_dropper2') {
      // Twin Turbo Dropper on opposite conveyor side
      this._addSolidBlock({ x: -1.8, y: 2.3, z: -6.5, w: 2.2, h: 3.6, d: 2.2, color: '#facc15', texture: 'neon' });
      this._addSolidBlock({ x: -3.2, y: 3.1, z: -6.5, w: 1.6, h: 0.9, d: 1.2, color: '#0f172a', texture: 'stud' });
      fxPos.set(-3, 3, -6.5);
    } else if (id === 'pad_bridge') {
      // Glowing Rainbow Sky Bridge connecting Main Island (x=15) to Annex Island (x=16)
      const colors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
      colors.forEach((col, i) => {
        this._addSolidBlock({
          x: 11.5 + i * 1.45,
          y: 0.35,
          z: 0,
          w: 1.5,
          h: 0.6,
          d: 4.8,
          color: col,
          texture: 'neon',
        });
      });
      fxPos.set(14.5, 2, 0);
    } else if (id === 'pad_fountain') {
      // Animated 3D StarCoin Fountain on the Annex Island
      this._addSolidBlock({ x: 24, y: 1.0, z: 1.5, w: 6.4, h: 1.0, d: 6.4, color: '#cbd5e1', texture: 'stud' });
      this._addSolidBlock({ x: 24, y: 2.4, z: 1.5, w: 2.2, h: 2.6, d: 2.2, color: '#38bdf8', texture: 'neon' });
      const waterMat = this._trackMat(
        new THREE.MeshStandardMaterial({
          color: '#38bdf8',
          emissive: '#0ea5e9',
          emissiveIntensity: 0.65,
          transparent: true,
          opacity: 0.8,
        })
      );
      this.fountainWater = new THREE.Mesh(this._trackGeo(new THREE.OctahedronGeometry(1.15, 0)), waterMat);
      this.fountainWater.position.set(24, 4.8, 1.5);
      this.group.add(this.fountainWater);
      fxPos.set(24, 3.5, 1.5);
    } else if (id === 'pad_watchtower') {
      // Climbable 3D Lookout Watchtower with Neon Jump Pad on roof
      this._addSolidBlock({ x: 9, y: 5.5, z: -10, w: 4.8, h: 10, d: 4.8, color: '#475569', texture: 'stud' });
      this._addSolidBlock({ x: 9, y: 10.9, z: -10, w: 6.4, h: 0.9, d: 6.4, color: '#a855f7', texture: 'neon' });

      // Ladder on South side of watchtower
      const railMat = this._trackMat(new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#ca8a04', emissiveIntensity: 0.3 }));
      const ladder = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(2.0, 9.8, 0.3)), railMat);
      ladder.position.set(9, 5.5, -7.45);
      this.group.add(ladder);
      this.collision.addTrigger({
        kind: 'ladder',
        x: 9,
        y: 5.8,
        z: -7.1,
        w: 2.4,
        h: 10.5,
        d: 1.2,
      });

      // Roof Jump Pad
      this.collision.addTrigger({
        kind: 'jumppad',
        x: 9,
        y: 11.6,
        z: -10,
        w: 2.6,
        h: 0.7,
        d: 2.6,
        bounce: 23,
      });
      fxPos.set(9, 11.5, -10);
    } else if (id === 'pad_hyperdropper') {
      // Mega Quantum Core Dropper at back of conveyor
      this._addSolidBlock({ x: -4, y: 2.8, z: -10.5, w: 4.2, h: 4.6, d: 3.4, color: '#0f172a', texture: 'stud' });
      this._addSolidBlock({ x: -4, y: 5.6, z: -10.5, w: 2.4, h: 1.4, d: 2.4, color: '#14b8a6', texture: 'neon' });
      fxPos.set(-4, 4.5, -10.5);
    } else if (id === 'pad_monument') {
      // Grand Golden Crown Sky Monument on Annex North
      this._addSolidBlock({ x: 24, y: 1.2, z: -9.5, w: 7.4, h: 1.4, d: 7.4, color: '#f59e0b', texture: 'checker' });
      this._addSolidBlock({ x: 24, y: 3.4, z: -9.5, w: 4.0, h: 3.2, d: 4.0, color: '#1e293b', texture: 'stud' });
      const crownMat = this._trackMat(
        new THREE.MeshStandardMaterial({
          color: '#facc15',
          emissive: '#eab308',
          emissiveIntensity: 0.65,
          metalness: 0.7,
          roughness: 0.2,
        })
      );
      this.monumentCrown = new THREE.Mesh(this._trackGeo(new THREE.TorusKnotGeometry(1.4, 0.36, 48, 8)), crownMat);
      this.monumentCrown.position.set(24, 7.2, -9.5);
      this.group.add(this.monumentCrown);
      fxPos.set(24, 6.5, -9.5);
    }

    if (withFx && this.particles) {
      this.particles.emitConfetti(fxPos, 32);
    }
  }

  getIncomePerTick() {
    let total = 0;
    TYCOON_UPGRADES.forEach((up) => {
      if (this.unlockedSet.has(up.id)) {
        total += up.incomeBonus;
      }
    });
    return total;
  }

  /**
   * Called by ThreeSceneManager when player steps on either the Collector Pad or a Buy Pad.
   */
  handlePadStep(trigger, playerStarCoins) {
    if (this.padCooldown > 0 || !trigger?.userData) return null;
    const data = trigger.userData;

    if (data.isCollector) {
      if (this.vaultCoins <= 0) return null;
      const amount = this.vaultCoins;
      this.vaultCoins = 0;
      this.padCooldown = 0.6;
      if (this.audio) this.audio.playCoin();
      if (this.particles) this.particles.emitCoinSparkle(new THREE.Vector3(0.2, 1.5, 6.2));
      return { action: 'collect', amount };
    }

    if (this.unlockedSet.has(data.padId)) return null;

    if (playerStarCoins >= data.cost) {
      this.padCooldown = 0.7;
      this.unlockedSet.add(data.padId);
      this._constructUpgrade3D(data.padId, true);
      if (this.audio) this.audio.playCheckpoint();
      return {
        action: 'unlock',
        padId: data.padId,
        cost: data.cost,
        title: data.title,
        unlockedList: Array.from(this.unlockedSet),
        allComplete: this.unlockedSet.size >= TYCOON_UPGRADES.length,
      };
    }

    this.padCooldown = 1.6;
    return {
      action: 'insufficient',
      needed: data.cost - playerStarCoins,
      cost: data.cost,
      title: data.title,
    };
  }

  getHudState() {
    return {
      vaultCoins: this.vaultCoins,
      incomePerTick: this.getIncomePerTick(),
      unlockedCount: this.unlockedSet.size,
      totalUpgrades: TYCOON_UPGRADES.length,
    };
  }

  update(dt) {
    this.elapsed += dt;
    if (this.padCooldown > 0) {
      this.padCooldown = Math.max(0, this.padCooldown - dt);
    }

    // Spawn physical golden coin cubes from unlocked droppers onto the conveyor belt
    const dropInterval = this.unlockedSet.has('pad_hyperdropper')
      ? 0.9
      : this.unlockedSet.has('pad_dropper2')
      ? 1.4
      : 2.1;

    this.dropTimer += dt;
    if (this.dropTimer >= dropInterval) {
      this.dropTimer = 0;
      const cube = new THREE.Mesh(this.cubeGeo, this.cubeMat);
      const startZ = this.unlockedSet.has('pad_hyperdropper')
        ? -8.2
        : this.unlockedSet.has('pad_dropper2')
        ? -6.5
        : -3.5;
      cube.position.set(-4 + (Math.random() - 0.5) * 0.7, 2.5, startZ);
      this.group.add(cube);

      this.droppedCubes.push({
        mesh: cube,
        vy: 0,
        value: this.getIncomePerTick(),
      });
    }

    // Move dropped coin cubes down conveyor into the Collector Vault
    for (let i = this.droppedCubes.length - 1; i >= 0; i--) {
      const c = this.droppedCubes[i];
      if (c.mesh.position.y > 1.28) {
        c.vy -= 18 * dt;
        c.mesh.position.y = Math.max(1.28, c.mesh.position.y + c.vy * dt);
      } else {
        c.mesh.position.z += 3.8 * dt;
        c.mesh.rotation.y += dt * 2.5;
      }

      if (c.mesh.position.z >= 5.1) {
        this.vaultCoins = Math.min(9999, this.vaultCoins + c.value);
        if (this.particles) {
          this.particles.emitCoinSparkle(c.mesh.position);
        }
        this.group.remove(c.mesh);
        this.droppedCubes.splice(i, 1);
      }
    }

    // Animate Collector Vault beam, Fountain crystal & Golden Crown Monument
    if (this.collectorBeam) {
      this.collectorBeam.rotation.y += dt * 1.4;
      this.collectorBeam.scale.y = 1 + Math.sin(this.elapsed * 3.5) * 0.08;
    }

    if (this.fountainWater) {
      this.fountainWater.rotation.y += dt * 1.8;
      this.fountainWater.position.y = 4.8 + Math.sin(this.elapsed * 2.8) * 0.35;
    }

    if (this.monumentCrown) {
      this.monumentCrown.rotation.y += dt * 1.0;
      this.monumentCrown.rotation.x += dt * 0.5;
      this.monumentCrown.position.y = 7.2 + Math.sin(this.elapsed * 2.2) * 0.32;
    }
  }

  dispose() {
    this.droppedCubes.forEach((c) => this.group.remove(c.mesh));
    this.droppedCubes = [];
    this.scene.remove(this.group);
    this.ownedGeometries.forEach((g) => g.dispose());
    this.ownedMaterials.forEach((m) => m.dispose());
    this.ownedGeometries = [];
    this.ownedMaterials = [];
    this.padVisuals.clear();
  }
}
