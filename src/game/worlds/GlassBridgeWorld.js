import * as THREE from 'three';

const TOTAL_ROWS = 12;

/**
 * Game 2: Glass Bridge Arena
 * 12 pairs of high-altitude crystal glass panels. One pane per row is solid,
 * the other shatters on contact. Memorize the path and claim the Sky Crown!
 */
export class GlassBridgeWorld {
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
    this.voidY = -16;

    this.panels = [];
    this.coins = [];
    this.trophyGroup = null;
    this.trophyTrigger = null;

    this.furthestRow = 0;
    this.clears = 0;
    this.roundTimer = 0;
    this.victoryCooldown = 0;
    this.elapsed = 0;

    this._buildBridgeCourse();
    this._randomizePattern();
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

  _buildBridgeCourse() {
    // Start Platform (top at Y = 0.5)
    const startGeo = this._trackGeo(new THREE.BoxGeometry(10, 1.2, 8));
    const deckMat = this.textures.createBlockMaterial('stud', '#1e293b', 3, 2);
    const startMesh = new THREE.Mesh(startGeo, deckMat);
    startMesh.position.set(0, -0.1, 6.5);
    startMesh.receiveShadow = true;
    this.group.add(startMesh);
    this.collision.addSolid({ x: 0, y: -0.1, z: 6.5, w: 10, h: 1.2, d: 8, mesh: startMesh });

    // Overhead Start Sign
    const signTex = this.textures.createSignTexture(
      'GLASS BRIDGE ARENA',
      '12 ROWS • PICK THE SOLID CRYSTAL PANE!',
      '#0f172a',
      '#38bdf8'
    );
    const signMat = this._trackMat(new THREE.SpriteMaterial({ map: signTex, transparent: true }));
    const sign = new THREE.Sprite(signMat);
    sign.scale.set(7.8, 2.3, 1);
    sign.position.set(0, 5.2, 3.0);
    this.group.add(sign);

    // Side structural neon rails spanning the 12 rows (visual framing)
    const bridgeLength = TOTAL_ROWS * 5.0 + 4;
    const railMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 0.7,
      })
    );
    const railGeo = this._trackGeo(new THREE.BoxGeometry(0.32, 0.32, bridgeLength));
    const leftRail = new THREE.Mesh(railGeo, railMat);
    leftRail.position.set(-4.35, 0.2, -bridgeLength * 0.5 + 3);
    const rightRail = new THREE.Mesh(railGeo, railMat);
    rightRail.position.set(4.35, 0.2, -bridgeLength * 0.5 + 3);
    this.group.add(leftRail, rightRail);

    // 12 Pairs of Glass Panels (z = -1, -6, -11, ..., -56)
    const panelGeo = this._trackGeo(new THREE.BoxGeometry(3.3, 0.42, 3.5));
    const glassTex = this.textures.getBaseTexture('glass');

    for (let row = 0; row < TOTAL_ROWS; row++) {
      const z = -1 - row * 5.0;

      // Subtle center divider beam (non-walkable thin aesthetic beam below)
      const beam = new THREE.Mesh(
        this._trackGeo(new THREE.BoxGeometry(0.24, 0.2, 3.5)),
        railMat
      );
      beam.position.set(0, -0.35, z);
      this.group.add(beam);

      [-2.1, 2.1].forEach((x, sideIdx) => {
        const mat = this._trackMat(
          new THREE.MeshStandardMaterial({
            map: glassTex,
            color: new THREE.Color('#bae6fd'),
            transparent: true,
            opacity: 0.62,
            roughness: 0.12,
            metalness: 0.15,
          })
        );
        const mesh = new THREE.Mesh(panelGeo, mat);
        mesh.position.set(x, 0.29, z);
        this.group.add(mesh);

        const panelData = {
          row: row + 1,
          side: sideIdx,
          safe: false,
          broken: false,
          respawnTimer: 0,
          mesh,
          mat,
          pos: new THREE.Vector3(x, 0.29, z),
          collider: null,
        };

        const collider = this.collision.addSolid({
          id: `gb_panel_${row}_${sideIdx}`,
          x,
          y: 0.29,
          z,
          w: 3.3,
          h: 0.42,
          d: 3.5,
          tag: 'glass',
          mesh,
          userData: panelData,
        });

        panelData.collider = collider;
        this.panels.push(panelData);
      });
    }

    // Grand Finish Victory Deck
    const endZ = -1 - TOTAL_ROWS * 5.0 - 3.5; // -64.5
    const finishGeo = this._trackGeo(new THREE.BoxGeometry(12, 1.2, 10));
    const finishMat = this.textures.createBlockMaterial('checker', '#facc15', 3, 3);
    const finishMesh = new THREE.Mesh(finishGeo, finishMat);
    finishMesh.position.set(0, -0.1, endZ);
    finishMesh.receiveShadow = true;
    this.group.add(finishMesh);
    this.collision.addSolid({ x: 0, y: -0.1, z: endZ, w: 12, h: 1.2, d: 10, mesh: finishMesh });

    // Golden Victory Crown Cup on Finish Deck
    this.trophyGroup = new THREE.Group();
    this.trophyGroup.position.set(0, 2.1, endZ);
    this.group.add(this.trophyGroup);

    const goldMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#eab308',
        emissiveIntensity: 0.6,
        metalness: 0.72,
        roughness: 0.2,
      })
    );
    const cup = new THREE.Mesh(this._trackGeo(new THREE.CylinderGeometry(1.1, 0.7, 1.4, 14)), goldMat);
    const ring = new THREE.Mesh(this._trackGeo(new THREE.TorusGeometry(1.4, 0.14, 10, 24)), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.9;
    this.trophyGroup.add(cup, ring);

    this.trophyTrigger = this.collision.addTrigger({
      id: 'gb_finish_trophy',
      kind: 'trophy',
      x: 0,
      y: 2.0,
      z: endZ,
      w: 3.8,
      h: 3.5,
      d: 3.8,
      userData: { modeFinish: true, reward: 120 },
    });

    // Bonus StarCoins flanking finish platform
    const coinGeo = this._trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.16, 14));
    [
      [-3.5, 1.7, endZ + 1.5],
      [3.5, 1.7, endZ + 1.5],
      [-3.5, 1.7, endZ - 2.0],
      [3.5, 1.7, endZ - 2.0],
    ].forEach(([cx, cy, cz], idx) => {
      const m = new THREE.Mesh(coinGeo, goldMat);
      m.rotation.x = Math.PI / 2;
      m.position.set(cx, cy, cz);
      this.group.add(m);

      const trigger = this.collision.addTrigger({
        id: `gb_coin_${idx}`,
        kind: 'coin',
        x: cx,
        y: cy,
        z: cz,
        w: 1.3,
        h: 1.5,
        d: 1.3,
        mesh: m,
        userData: { value: 15, mesh: m },
      });
      this.coins.push({ mesh: m, trigger, baseY: cy, phase: idx });
    });
  }

  _randomizePattern() {
    for (let row = 0; row < TOTAL_ROWS; row++) {
      const safeSide = Math.random() < 0.5 ? 0 : 1;
      const pLeft = this.panels[row * 2];
      const pRight = this.panels[row * 2 + 1];

      [pLeft, pRight].forEach((p, idx) => {
        p.safe = idx === safeSide;
        p.broken = false;
        p.respawnTimer = 0;
        p.collider.active = true;
        p.mesh.visible = true;
        p.mat.emissive.set('#000000');
        p.mat.emissiveIntensity = 0;
      });
    }

    this.coins.forEach((c) => {
      c.trigger.active = true;
      c.mesh.visible = true;
    });
    this.furthestRow = 0;
    this.roundTimer = 0;
  }

  /**
   * Called by PhysicsEngine when player lands on a glass panel.
   */
  handleTileStep(collider) {
    const p = collider?.userData;
    if (!p || p.broken) return;

    if (!p.safe) {
      p.broken = true;
      p.respawnTimer = 14.0; // Stays broken briefly so player remembers safe side
      p.collider.active = false;
      p.mesh.visible = false;
      if (this.audio) this.audio.playFail();
      if (this.particles) this.particles.emitBlockPuff(p.pos, '#bae6fd');
    } else {
      p.mat.emissive.set('#22c55e');
      p.mat.emissiveIntensity = 0.48;
      if (p.row > this.furthestRow) {
        this.furthestRow = p.row;
      }
    }
  }

  /**
   * Called by ThreeSceneManager when player touches the Finish Crown.
   */
  handleGoalReached() {
    if (this.victoryCooldown > 0) return null;
    this.victoryCooldown = 3.5;
    this.clears += 1;
    const reward = 120;
    if (this.particles && this.trophyGroup) {
      this.particles.emitFirework({
        x: this.trophyGroup.position.x,
        y: this.trophyGroup.position.y + 4,
        z: this.trophyGroup.position.z,
      });
    }
    this._randomizePattern();
    return {
      reward,
      message: `Glass Bridge Cleared (#${this.clears})! +${reward} StarCoins — New Pattern Ready!`,
      respawn: true,
    };
  }

  getHudState() {
    return {
      badge: `GLASS BRIDGE • WINS ${this.clears}`,
      primary: `Row ${this.furthestRow} / ${TOTAL_ROWS}`,
      secondary: `Time: ${Math.floor(this.roundTimer)}s`,
      accent: '#38bdf8',
    };
  }

  update(dt) {
    this.elapsed += dt;
    this.roundTimer += dt;
    if (this.victoryCooldown > 0) {
      this.victoryCooldown = Math.max(0, this.victoryCooldown - dt);
    }

    for (let i = 0; i < this.panels.length; i++) {
      const p = this.panels[i];
      if (!p.broken) continue;
      p.respawnTimer -= dt;
      if (p.respawnTimer <= 0) {
        p.broken = false;
        p.mesh.visible = true;
        p.collider.active = true;
      }
    }

    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i];
      if (!c.trigger.active) continue;
      c.mesh.rotation.z += dt * 3;
      c.mesh.position.y = c.baseY + Math.sin(this.elapsed * 3 + c.phase) * 0.22;
    }

    if (this.trophyGroup) {
      this.trophyGroup.rotation.y += dt * 1.4;
      this.trophyGroup.position.y = 2.1 + Math.sin(this.elapsed * 2.4) * 0.25;
    }
  }

  dispose() {
    this.scene.remove(this.group);
    this.ownedGeometries.forEach((g) => g.dispose());
    this.ownedMaterials.forEach((m) => m.dispose());
    this.ownedGeometries = [];
    this.ownedMaterials = [];
    this.panels = [];
    this.coins = [];
  }
}
