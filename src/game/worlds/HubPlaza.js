import * as THREE from 'three';

/**
 * Central 3D Spawn Hub Plaza
 * Main walkable island surface sits at Y = 0.5 (matching AI Bot ground height).
 * Connects all 4 game modes via glowing 3D walk-in Portals + Avatar Wardrobe Booth.
 */
export class HubPlaza {
  constructor(scene, textures, collision) {
    this.scene = scene;
    this.textures = textures;
    this.collision = collision;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.ownedGeometries = [];
    this.ownedMaterials = [];

    this.animatedRings = [];
    this.floatingCoins = [];
    this.driftingClouds = [];
    this.centerCrystal = null;
    this.elapsed = 0;

    // Default player spawn facing North (-Z) toward Central Monument & Mega Obby Portal
    this.spawnPoint = { x: 0, y: 0.65, z: 8.5, yaw: Math.PI };

    this._buildIslandBase();
    this._buildCentralMonument();
    this._buildPortals();
    this._buildWardrobeBooth();
    this._buildLeaderboardBoard();
    this._buildSkyDecksAndJumpPads();
    this._buildSceneryAndClouds();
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
   * Helper to add a collidable static 3D block to the Hub.
   * (x, y, z) is the box CENTER.
   */
  _addBlock({ x, y, z, w, h, d, color = '#38bdf8', texture = 'stud', surface = 'normal', tag = 'block', solid = true, castShadow = true }) {
    const geo = this._trackGeo(new THREE.BoxGeometry(w, h, d));
    const repX = Math.max(1, Math.round(w / 2));
    const repZ = Math.max(1, Math.round(d / 2));
    const mat = this.textures.createBlockMaterial(texture, color, repX, repZ);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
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
        tag,
        mesh,
      });
    }
    return mesh;
  }

  /**
   * Builds the floating main plaza island (top surface = Y 0.5) & glowing walkways.
   */
  _buildIslandBase() {
    // Primary Plaza Floor (44 x 2 x 44 centered at Y = -0.5 -> top at Y = +0.5)
    this._addBlock({
      x: 0,
      y: -0.5,
      z: 0,
      w: 44,
      h: 2,
      d: 44,
      color: '#22c55e',
      texture: 'grass-top',
      castShadow: false,
    });

    // Stylized sculpted rock under-island tiers (non-collidable decorative depth)
    this._addBlock({
      x: 0,
      y: -2.8,
      z: 0,
      w: 36,
      h: 2.6,
      d: 36,
      color: '#78716c',
      texture: 'stud',
      solid: false,
      castShadow: false,
    });
    this._addBlock({
      x: 0,
      y: -5.2,
      z: 0,
      w: 24,
      h: 2.4,
      d: 24,
      color: '#57534e',
      texture: 'stud',
      solid: false,
      castShadow: false,
    });
    this._addBlock({
      x: 0,
      y: -7.2,
      z: 0,
      w: 12,
      h: 2.0,
      d: 12,
      color: '#44403c',
      texture: 'stud',
      solid: false,
      castShadow: false,
    });

    // Stone cross walkways leading to the 4 portals (flush visual inlay at Y = 0.51)
    const walkwayMat = this.textures.createBlockMaterial('stud', '#cbd5e1', 2, 16);
    const nsPath = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(5.2, 0.04, 34)), walkwayMat);
    nsPath.position.set(0, 0.51, 0);
    nsPath.receiveShadow = true;
    this.group.add(nsPath);

    const ewPath = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(34, 0.04, 5.2)), walkwayMat);
    ewPath.position.set(0, 0.51, 0);
    ewPath.receiveShadow = true;
    this.group.add(ewPath);

    // Center circular paved ring
    const ringGeo = this._trackGeo(new THREE.CylinderGeometry(6.8, 6.8, 0.05, 24));
    const ringMat = this.textures.createBlockMaterial('stud', '#e2e8f0', 4, 4);
    const centerPad = new THREE.Mesh(ringGeo, ringMat);
    centerPad.position.set(0, 0.515, 0);
    centerPad.receiveShadow = true;
    this.group.add(centerPad);

    // Low decorative outer border curbs with corner openings
    const borderConfigs = [
      { x: 0, z: -21.6, w: 44, d: 0.8 },
      { x: 0, z: 21.6, w: 44, d: 0.8 },
      { x: -21.6, z: 0, w: 0.8, d: 42.4 },
      { x: 21.6, z: 0, w: 0.8, d: 42.4 },
    ];
    borderConfigs.forEach((b) => {
      this._addBlock({
        x: b.x,
        y: 0.85,
        z: b.z,
        w: b.w,
        h: 0.7,
        d: b.d,
        color: '#94a3b8',
        texture: 'stud',
      });
    });
  }

  /**
   * Central Star Monument with rotating golden crystal & Gamerkie Present Hub sign.
   */
  _buildCentralMonument() {
    // Stepped stone pedestal
    this._addBlock({
      x: 0,
      y: 0.9,
      z: 0,
      w: 4.8,
      h: 0.8,
      d: 4.8,
      color: '#475569',
      texture: 'stud',
    });
    this._addBlock({
      x: 0,
      y: 1.65,
      z: 0,
      w: 3.0,
      h: 0.7,
      d: 3.0,
      color: '#38bdf8',
      texture: 'neon',
    });

    // Floating spinning golden star-octahedron crystal
    const crystalGeo = this._trackGeo(new THREE.OctahedronGeometry(1.15, 0));
    const crystalMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#eab308',
        emissiveIntensity: 0.55,
        metalness: 0.65,
        roughness: 0.2,
      })
    );
    this.centerCrystal = new THREE.Mesh(crystalGeo, crystalMat);
    this.centerCrystal.position.set(0, 3.8, 0);
    this.centerCrystal.castShadow = true;
    this.group.add(this.centerCrystal);

    // Orbiting neon halo ring around crystal
    const orbitGeo = this._trackGeo(new THREE.TorusGeometry(1.85, 0.08, 10, 32));
    const orbitMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0ea5e9',
        emissiveIntensity: 0.8,
      })
    );
    const orbitRing = new THREE.Mesh(orbitGeo, orbitMat);
    orbitRing.position.set(0, 3.8, 0);
    orbitRing.rotation.x = Math.PI / 3;
    this.group.add(orbitRing);
    this.animatedRings.push({ mesh: orbitRing, speedY: 1.1, speedZ: 0.7 });

    // Overhead Hub Sign Sprite
    const signTex = this.textures.createSignTexture(
      'BRICKVERSE WORLD 3D',
      'GAMERKIE PRESENT • CHOOSE A PORTAL',
      '#0f172a',
      '#facc15'
    );
    const signMat = this._trackMat(new THREE.SpriteMaterial({ map: signTex, transparent: true }));
    const sign = new THREE.Sprite(signMat);
    sign.scale.set(7.6, 2.35, 1);
    sign.position.set(0, 6.2, 0);
    this.group.add(sign);
  }

  /**
   * Builds the 4 Walk-In Glowing World Portals at North, East, South, West.
   */
  _buildPortals() {
    const portals = [
      {
        mode: 'obby',
        title: 'MEGA OBBY TOWER',
        subtitle: '25 STAGES • JUMP & CLIMB',
        color: '#38bdf8',
        x: 0,
        z: -16.5,
        rotY: 0,
      },
      {
        mode: 'sandbox',
        title: 'SANDBOX STUDIO',
        subtitle: 'BUILD & PLAY YOUR WORLD',
        color: '#a855f7',
        x: 16.5,
        z: 0,
        rotY: -Math.PI / 2,
      },
      {
        mode: 'lava',
        title: 'FLOOR IS LAVA',
        subtitle: 'SURVIVE THE RISING TOWER',
        color: '#f97316',
        x: 0,
        z: 16.5,
        rotY: Math.PI,
      },
      {
        mode: 'tycoon',
        title: 'COIN TYCOON',
        subtitle: 'UPGRADE YOUR 3D BASE',
        color: '#10b981',
        x: -16.5,
        z: 0,
        rotY: Math.PI / 2,
      },
    ];

    portals.forEach((p) => {
      const portalGroup = new THREE.Group();
      portalGroup.position.set(p.x, 0.5, p.z);
      portalGroup.rotation.y = p.rotY;
      this.group.add(portalGroup);

      const frameMat = this.textures.createBlockMaterial('stud', '#1e293b', 1, 2);
      const trimMat = this._trackMat(
        new THREE.MeshStandardMaterial({
          color: p.color,
          emissive: p.color,
          emissiveIntensity: 0.75,
          roughness: 0.25,
        })
      );

      // Base step pad
      const baseMesh = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(5.6, 0.3, 3.2)), frameMat);
      baseMesh.position.set(0, 0.15, 0);
      baseMesh.receiveShadow = true;
      portalGroup.add(baseMesh);

      // Left & Right arch pillars
      const pillarGeo = this._trackGeo(new THREE.BoxGeometry(0.85, 5.2, 1.1));
      const leftPillar = new THREE.Mesh(pillarGeo, frameMat);
      leftPillar.position.set(-2.3, 2.75, 0);
      leftPillar.castShadow = true;
      portalGroup.add(leftPillar);

      const rightPillar = new THREE.Mesh(pillarGeo, frameMat);
      rightPillar.position.set(2.3, 2.75, 0);
      rightPillar.castShadow = true;
      portalGroup.add(rightPillar);

      // Top beam
      const topBeam = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(5.8, 0.9, 1.3)), frameMat);
      topBeam.position.set(0, 5.5, 0);
      topBeam.castShadow = true;
      portalGroup.add(topBeam);

      // Glowing neon inner strips
      const neonTop = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(4.2, 0.2, 1.36)), trimMat);
      neonTop.position.set(0, 5.05, 0);
      portalGroup.add(neonTop);

      // Translucent shimmering portal curtain
      const curtainMat = this._trackMat(
        new THREE.MeshStandardMaterial({
          color: p.color,
          emissive: p.color,
          emissiveIntensity: 0.9,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
        })
      );
      const curtain = new THREE.Mesh(this._trackGeo(new THREE.PlaneGeometry(3.8, 4.7)), curtainMat);
      curtain.position.set(0, 2.65, 0);
      portalGroup.add(curtain);

      // Spinning inner vortex ring
      const vortexRing = new THREE.Mesh(this._trackGeo(new THREE.TorusGeometry(1.45, 0.11, 10, 28)), trimMat);
      vortexRing.position.set(0, 2.65, 0.05);
      portalGroup.add(vortexRing);
      this.animatedRings.push({ mesh: vortexRing, speedY: 0, speedZ: 1.9 });

      // Floating 3D Sign above the arch
      const signTex = this.textures.createSignTexture(p.title, p.subtitle, '#0f172a', p.color);
      const signMat = this._trackMat(new THREE.SpriteMaterial({ map: signTex, transparent: true }));
      const sign = new THREE.Sprite(signMat);
      sign.scale.set(5.4, 1.7, 1);
      sign.position.set(0, 7.1, 0);
      portalGroup.add(sign);

      // Register solid colliders for left/right pillars (world-oriented)
      const isEastWest = Math.abs(Math.sin(p.rotY)) > 0.5;
      const p1x = p.x + (isEastWest ? 0 : -2.3);
      const p1z = p.z + (isEastWest ? -2.3 : 0);
      const p2x = p.x + (isEastWest ? 0 : 2.3);
      const p2z = p.z + (isEastWest ? 2.3 : 0);

      this.collision.addSolid({ x: p1x, y: 3.1, z: p1z, w: 1.0, h: 5.2, d: 1.0 });
      this.collision.addSolid({ x: p2x, y: 3.1, z: p2z, w: 1.0, h: 5.2, d: 1.0 });

      // Register walk-in trigger volume right inside the portal arch
      this.collision.addTrigger({
        id: `portal_${p.mode}`,
        kind: 'portal',
        x: p.x,
        y: 2.3,
        z: p.z,
        w: isEastWest ? 2.2 : 3.4,
        h: 3.8,
        d: isEastWest ? 3.4 : 2.2,
        userData: { targetMode: p.mode, title: p.title },
      });
    });
  }

  /**
   * Builds the Northeast Interactive 3D Avatar Wardrobe Booth.
   * Walking onto its glowing platform triggers the Wardrobe Shop Modal.
   */
  _buildWardrobeBooth() {
    const bx = 11.5;
    const bz = -11.5;

    // Platform & canopy
    this._addBlock({
      x: bx,
      y: 0.72,
      z: bz,
      w: 5.2,
      h: 0.44,
      d: 5.2,
      color: '#ec4899',
      texture: 'neon',
    });

    // Display stand backdrop wall
    this._addBlock({
      x: bx + 1.8,
      y: 2.7,
      z: bz - 1.8,
      w: 1.1,
      h: 3.8,
      d: 1.1,
      color: '#1e293b',
      texture: 'stud',
    });

    // Glowing holographic showcase ring
    const ringMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f472b6',
        emissive: '#ec4899',
        emissiveIntensity: 0.85,
      })
    );
    const ring = new THREE.Mesh(this._trackGeo(new THREE.TorusGeometry(1.75, 0.08, 10, 28)), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(bx, 1.1, bz);
    this.group.add(ring);
    this.animatedRings.push({ mesh: ring, speedY: 0, speedZ: 1.2 });

    // Overhead Wardrobe Sign
    const signTex = this.textures.createSignTexture(
      'AVATAR WARDROBE',
      'STEP IN TO CUSTOMIZE STYLE',
      '#0f172a',
      '#f472b6'
    );
    const signMat = this._trackMat(new THREE.SpriteMaterial({ map: signTex, transparent: true }));
    const sign = new THREE.Sprite(signMat);
    sign.scale.set(4.8, 1.5, 1);
    sign.position.set(bx, 4.6, bz);
    this.group.add(sign);

    // Interactive trigger pad -> opens shop modal
    this.collision.addTrigger({
      id: 'portal_shop_booth',
      kind: 'portal',
      x: bx,
      y: 1.9,
      z: bz,
      w: 3.4,
      h: 2.4,
      d: 3.4,
      userData: { targetMode: 'shop', title: 'Avatar Wardrobe' },
    });
  }

  /**
   * Builds the Northwest Floating 3D Leaderboard Monument.
   */
  _buildLeaderboardBoard() {
    const lx = -12;
    const lz = -12;

    this._addBlock({
      x: lx,
      y: 0.9,
      z: lz,
      w: 5.5,
      h: 0.8,
      d: 2.2,
      color: '#334155',
      texture: 'stud',
    });

    // Twin trophy pillars
    this._addBlock({ x: lx - 2.2, y: 2.8, z: lz, w: 0.6, h: 3.2, d: 0.6, color: '#facc15', texture: 'neon' });
    this._addBlock({ x: lx + 2.2, y: 2.8, z: lz, w: 0.6, h: 3.2, d: 0.6, color: '#facc15', texture: 'neon' });

    // Billboard panel
    const boardTex = this.textures.createSignTexture(
      'HALL OF CHAMPIONS',
      'CONQUER 25 OBBY STAGES',
      '#1e293b',
      '#facc15'
    );
    const boardMat = this._trackMat(new THREE.MeshBasicMaterial({ map: boardTex }));
    const board = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(4.6, 2.2, 0.25)), boardMat);
    board.position.set(lx, 3.6, lz);
    board.rotation.y = Math.PI / 4;
    this.group.add(board);
  }

  /**
   * Adds playful Hub Neon Jump Pads & elevated floating Sky-Decks with collectible StarCoins.
   */
  _buildSkyDecksAndJumpPads() {
    const jumpSpots = [
      { x: 11.5, z: 11.5, deckX: 15, deckY: 6.2, deckZ: 15, color: '#38bdf8' },
      { x: -11.5, z: 11.5, deckX: -15, deckY: 6.2, deckZ: 15, color: '#c084fc' },
    ];

    jumpSpots.forEach((spot, idx) => {
      // Visual neon trampoline pad
      const padMat = this.textures.createBlockMaterial('neon', spot.color, 1, 1);
      const padMesh = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(2.8, 0.3, 2.8)), padMat);
      padMesh.position.set(spot.x, 0.65, spot.z);
      this.group.add(padMesh);

      this.collision.addTrigger({
        id: `hub_jumppad_${idx}`,
        kind: 'jumppad',
        x: spot.x,
        y: 0.9,
        z: spot.z,
        w: 2.8,
        h: 0.7,
        d: 2.8,
        bounce: 21.5,
      });

      // Elevated floating sky-deck platform
      this._addBlock({
        x: spot.deckX,
        y: spot.deckY,
        z: spot.deckZ,
        w: 5.5,
        h: 0.9,
        d: 5.5,
        color: spot.color,
        texture: 'stud',
      });

      // Bonus StarCoins floating above each sky-deck
      this._addHubCoin(spot.deckX - 1.2, spot.deckY + 1.5, spot.deckZ);
      this._addHubCoin(spot.deckX + 1.2, spot.deckY + 1.5, spot.deckZ);
      this._addHubCoin(spot.deckX, spot.deckY + 1.5, spot.deckZ - 1.2);
    });

    // Scatter a few welcome StarCoins around the main plaza corners
    this._addHubCoin(-7.5, 1.6, 7.5);
    this._addHubCoin(7.5, 1.6, 7.5);
    this._addHubCoin(0, 1.6, -8.5);
  }

  _addHubCoin(x, y, z) {
    const coinGeo = this._trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.16, 14));
    const coinMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#ca8a04',
        emissiveIntensity: 0.45,
        metalness: 0.6,
        roughness: 0.25,
      })
    );
    const mesh = new THREE.Mesh(coinGeo, coinMat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, z);
    this.group.add(mesh);

    const id = `hub_coin_${this.floatingCoins.length}`;
    const trigger = this.collision.addTrigger({
      id,
      kind: 'coin',
      x,
      y,
      z,
      w: 1.2,
      h: 1.4,
      d: 1.2,
      mesh,
      userData: { value: 5, baseY: y, mesh },
    });

    this.floatingCoins.push({ mesh, trigger, baseY: y, phase: Math.random() * Math.PI * 2 });
  }

  /**
   * Builds stylized blocky trees, plaza lamps & drifting low-poly clouds.
   */
  _buildSceneryAndClouds() {
    const treePositions = [
      [-18, -18],
      [18, -18],
      [-18, 18],
      [18, 18],
      [-18.5, -7],
      [18.5, 7],
      [-7, -18.5],
      [7, 18.5],
    ];

    const trunkMat = this.textures.createBlockMaterial('wood', '#92400e', 1, 2);
    const leafMat1 = this.textures.createBlockMaterial('stud', '#16a34a', 1, 1);
    const leafMat2 = this.textures.createBlockMaterial('stud', '#22c55e', 1, 1);
    const trunkGeo = this._trackGeo(new THREE.BoxGeometry(0.9, 3.2, 0.9));
    const canopyLowGeo = this._trackGeo(new THREE.BoxGeometry(3.2, 2.0, 3.2));
    const canopyTopGeo = this._trackGeo(new THREE.BoxGeometry(2.0, 1.5, 2.0));

    treePositions.forEach(([tx, tz]) => {
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.set(tx, 2.1, tz);
      trunk.castShadow = true;
      this.group.add(trunk);

      const c1 = new THREE.Mesh(canopyLowGeo, leafMat1);
      c1.position.set(tx, 4.3, tz);
      c1.castShadow = true;
      this.group.add(c1);

      const c2 = new THREE.Mesh(canopyTopGeo, leafMat2);
      c2.position.set(tx, 5.8, tz);
      c2.castShadow = true;
      this.group.add(c2);

      // Trunk solid collider
      this.collision.addSolid({ x: tx, y: 2.1, z: tz, w: 1.0, h: 3.2, d: 1.0 });
    });

    // Stylized floating sky clouds circling the outer horizon
    const cloudMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.9,
        transparent: true,
        opacity: 0.9,
      })
    );
    const cloudGeo = this._trackGeo(new THREE.BoxGeometry(1, 1, 1));

    for (let i = 0; i < 10; i++) {
      const cGroup = new THREE.Group();
      const angle = (Math.PI * 2 * i) / 10;
      const dist = 34 + (i % 3) * 10;
      const y = 13 + (i % 4) * 3.5;

      const puff1 = new THREE.Mesh(cloudGeo, cloudMat);
      puff1.scale.set(7, 2.2, 4.2);
      const puff2 = new THREE.Mesh(cloudGeo, cloudMat);
      puff2.scale.set(4.5, 2.8, 3.6);
      puff2.position.set(1.5, 1.1, 0);
      cGroup.add(puff1, puff2);

      cGroup.position.set(Math.cos(angle) * dist, y, Math.sin(angle) * dist);
      this.group.add(cGroup);
      this.driftingClouds.push({ group: cGroup, angle, dist, y, speed: 0.03 + (i % 3) * 0.01 });
    }
  }

  /**
   * Called every render frame to animate portal rings, monument crystal, coins & clouds.
   */
  update(dt) {
    this.elapsed += dt;

    if (this.centerCrystal) {
      this.centerCrystal.rotation.y += dt * 1.2;
      this.centerCrystal.rotation.x = Math.sin(this.elapsed * 1.5) * 0.25;
      this.centerCrystal.position.y = 3.8 + Math.sin(this.elapsed * 2.2) * 0.28;
    }

    for (let i = 0; i < this.animatedRings.length; i++) {
      const r = this.animatedRings[i];
      if (r.speedY) r.mesh.rotation.y += dt * r.speedY;
      if (r.speedZ) r.mesh.rotation.z += dt * r.speedZ;
    }

    for (let i = 0; i < this.floatingCoins.length; i++) {
      const c = this.floatingCoins[i];
      if (!c.trigger.active) continue;
      c.mesh.rotation.z += dt * 2.8;
      c.mesh.position.y = c.baseY + Math.sin(this.elapsed * 3.2 + c.phase) * 0.22;
    }

    for (let i = 0; i < this.driftingClouds.length; i++) {
      const cl = this.driftingClouds[i];
      cl.angle += dt * cl.speed;
      cl.group.position.x = Math.cos(cl.angle) * cl.dist;
      cl.group.position.z = Math.sin(cl.angle) * cl.dist;
    }
  }

  /**
   * Cleanly removes Hub Plaza from scene and frees owned GPU resources.
   */
  dispose() {
    this.scene.remove(this.group);
    this.ownedGeometries.forEach((g) => g.dispose());
    this.ownedMaterials.forEach((m) => m.dispose());
    this.ownedGeometries = [];
    this.ownedMaterials = [];
    this.animatedRings = [];
    this.floatingCoins = [];
    this.driftingClouds = [];
  }
}
