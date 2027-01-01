import * as THREE from 'three';

const ROUND_DURATION = 60.0;

/**
 * Game 4: Sky Coin Blitz
 * 60-second high-energy arcade rush across 9 floating islands connected by
 * Speed-Boost bridges and Neon Jump Pads. Grab Gold Coins & Cyan Diamonds to build Combos!
 */
export class CoinRushWorld {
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

    this.spawnPoint = { x: 0, y: 0.75, z: 4.5, yaw: Math.PI };
    this.voidY = -16;

    this.collectibles = [];
    this.phase = 'active'; // 'active' | 'intermission'
    this.timer = ROUND_DURATION;
    this.roundNumber = 1;
    this.roundScore = 0;
    this.bestScore = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.elapsed = 0;

    this._buildIslands();
    this._spawnAllCollectibles();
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

  _addIsland({ x, y, z, w, h, d, color = '#22c55e', texture = 'grass-top' }) {
    const repX = Math.max(1, Math.round(w / 2));
    const repZ = Math.max(1, Math.round(d / 2));
    const geo = this._trackGeo(new THREE.BoxGeometry(w, h, d));
    const mat = this.textures.createBlockMaterial(texture, color, repX, repZ);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    this.collision.addSolid({ x, y, z, w, h, d, tag: 'block', mesh });

    // Decorative rock underside
    const rockGeo = this._trackGeo(new THREE.BoxGeometry(w * 0.72, 1.8, d * 0.72));
    const rockMat = this.textures.createBlockMaterial('stud', '#57534e', 2, 2);
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.position.set(x, y - h * 0.5 - 0.9, z);
    this.group.add(rock);
  }

  _addSpeedPad(x, y, z, w, d) {
    const padMat = this.textures.createBlockMaterial('neon', '#34d399', 1, 1);
    const mesh = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(w, 0.22, d)), padMat);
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

  _addJumpPad(x, y, z, bounce = 22.5, color = '#c084fc') {
    const padMat = this.textures.createBlockMaterial('neon', color, 1, 1);
    const mesh = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(3.0, 0.3, 3.0)), padMat);
    mesh.position.set(x, y, z);
    this.group.add(mesh);

    this.collision.addTrigger({
      kind: 'jumppad',
      x,
      y: y + 0.3,
      z,
      w: 3.0,
      h: 0.75,
      d: 3.0,
      bounce,
      mesh,
    });
  }

  _buildIslands() {
    // 1. Central Plaza Island (20 x 2 x 20, top at Y = 0.5)
    this._addIsland({ x: 0, y: -0.5, z: 0, w: 20, h: 2, d: 20, color: '#22c55e', texture: 'grass-top' });

    // Overhead Blitz Sign
    const signTex = this.textures.createSignTexture(
      'SKY COIN BLITZ',
      '60 SECONDS • GRAB GOLD & CYAN DIAMONDS FOR COMBOS!',
      '#0f172a',
      '#facc15'
    );
    const sign = new THREE.Sprite(
      this._trackMat(new THREE.SpriteMaterial({ map: signTex, transparent: true }))
    );
    sign.scale.set(8.6, 2.5, 1);
    sign.position.set(0, 8.2, 0);
    this.group.add(sign);

    // 2. Four Cardinal Islands + Speed-Boost Bridges
    const cardinal = [
      { x: 0, z: -21, bx: 0, bz: -13, bw: 4.0, bd: 7.0, color: '#38bdf8' },
      { x: 0, z: 21, bx: 0, bz: 13, bw: 4.0, bd: 7.0, color: '#fb7185' },
      { x: -21, z: 0, bx: -13, bz: 0, bw: 7.0, bd: 4.0, color: '#facc15' },
      { x: 21, z: 0, bx: 13, bz: 0, bw: 7.0, bd: 4.0, color: '#a855f7' },
    ];

    cardinal.forEach((c) => {
      // Connecting bridge deck
      this._addIsland({
        x: c.bx,
        y: 0.1,
        z: c.bz,
        w: c.bw,
        h: 0.8,
        d: c.bd,
        color: '#475569',
        texture: 'stud',
      });
      this._addSpeedPad(c.bx, 0.58, c.bz, Math.min(c.bw, 3.4), Math.min(c.bd, 3.4));

      // Outer Cardinal Island (top at Y = 0.7)
      this._addIsland({
        x: c.x,
        y: 0.0,
        z: c.z,
        w: 11,
        h: 1.4,
        d: 11,
        color: c.color,
        texture: 'stud',
      });
    });

    // 3. Four High Corner Sky Islands (top at Y = 6.8) + Neon Jump Pads on Central Corners
    const corners = [
      { jx: -7.6, jz: -7.6, ix: -14.5, iz: -14.5, color: '#22d3ee' },
      { jx: 7.6, jz: -7.6, ix: 14.5, iz: -14.5, color: '#f472b6' },
      { jx: -7.6, jz: 7.6, ix: -14.5, iz: 14.5, color: '#fbbf24' },
      { jx: 7.6, jz: 7.6, ix: 14.5, iz: 14.5, color: '#4ade80' },
    ];

    corners.forEach((cn) => {
      this._addJumpPad(cn.jx, 0.65, cn.jz, 22.8, cn.color);
      this._addIsland({
        x: cn.ix,
        y: 6.2,
        z: cn.iz,
        w: 8.6,
        h: 1.2,
        d: 8.6,
        color: cn.color,
        texture: 'neon',
      });
    });
  }

  _spawnAllCollectibles() {
    const goldGeo = this._trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 14));
    const goldMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#ca8a04',
        emissiveIntensity: 0.55,
        metalness: 0.68,
        roughness: 0.2,
      })
    );

    const gemGeo = this._trackGeo(new THREE.OctahedronGeometry(0.62, 0));
    const gemMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#22d3ee',
        emissive: '#06b6d4',
        emissiveIntensity: 0.85,
        metalness: 0.4,
        roughness: 0.15,
      })
    );

    // Gold StarCoin positions across Central & Cardinal Islands
    const goldCoords = [
      // Central ring
      [-5, 1.7, 0],
      [5, 1.7, 0],
      [0, 1.7, -5],
      [0, 1.7, 5],
      // North island
      [-2.5, 1.9, -20],
      [2.5, 1.9, -20],
      [0, 1.9, -23.5],
      // South island
      [-2.5, 1.9, 20],
      [2.5, 1.9, 20],
      [0, 1.9, 23.5],
      // West island
      [-20, 1.9, -2.5],
      [-20, 1.9, 2.5],
      [-23.5, 1.9, 0],
      // East island
      [20, 1.9, -2.5],
      [20, 1.9, 2.5],
      [23.5, 1.9, 0],
      // Bridges
      [0, 1.8, -13],
      [0, 1.8, 13],
      [-13, 1.8, 0],
      [13, 1.8, 0],
    ];

    goldCoords.forEach(([x, y, z], idx) => {
      const mesh = new THREE.Mesh(goldGeo, goldMat);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(x, y, z);
      this.group.add(mesh);

      const trigger = this.collision.addTrigger({
        id: `cr_gold_${idx}`,
        kind: 'coin',
        x,
        y,
        z,
        w: 1.45,
        h: 1.6,
        d: 1.45,
        mesh,
        userData: { value: 5, mesh },
      });

      this.collectibles.push({
        kind: 'gold',
        points: 10,
        mesh,
        trigger,
        baseY: y,
        phase: idx * 0.5,
        collected: false,
        respawnTimer: 0,
      });
    });

    // High-Value Cyan Diamonds on the 4 Elevated Corner Sky Islands
    const gemCoords = [
      [-14.5, 8.2, -14.5],
      [-12.2, 8.2, -16.2],
      [14.5, 8.2, -14.5],
      [16.2, 8.2, -12.2],
      [-14.5, 8.2, 14.5],
      [-16.2, 8.2, 12.2],
      [14.5, 8.2, 14.5],
      [12.2, 8.2, 16.2],
    ];

    gemCoords.forEach(([x, y, z], idx) => {
      const mesh = new THREE.Mesh(gemGeo, gemMat);
      mesh.position.set(x, y, z);
      this.group.add(mesh);

      const trigger = this.collision.addTrigger({
        id: `cr_gem_${idx}`,
        kind: 'coin',
        x,
        y,
        z,
        w: 1.55,
        h: 1.7,
        d: 1.55,
        mesh,
        userData: { value: 15, mesh },
      });

      this.collectibles.push({
        kind: 'diamond',
        points: 30,
        mesh,
        trigger,
        baseY: y,
        phase: idx * 0.9,
        collected: false,
        respawnTimer: 0,
      });
    });
  }

  _resetRound() {
    this.phase = 'active';
    this.timer = ROUND_DURATION;
    this.roundScore = 0;
    this.combo = 0;
    this.comboTimer = 0;

    this.collectibles.forEach((c) => {
      c.collected = false;
      c.respawnTimer = 0;
      c.trigger.active = true;
      c.mesh.visible = true;
    });
  }

  onPlayerHazard() {
    this.combo = 0;
    this.comboTimer = 0;
  }

  getHudState() {
    if (this.phase === 'intermission') {
      return {
        badge: `COIN BLITZ • R${this.roundNumber} DONE`,
        primary: `Score: ${this.roundScore} • Next in ${Math.ceil(this.timer)}s`,
        secondary: `Best: ${this.bestScore}`,
        accent: '#facc15',
      };
    }

    return {
      badge: this.combo >= 3 ? `COIN BLITZ • COMBO x${this.combo}` : `COIN BLITZ • R${this.roundNumber}`,
      primary: `Score: ${this.roundScore} • ${Math.ceil(this.timer)}s`,
      secondary: `Best: ${this.bestScore}`,
      accent: this.combo >= 3 ? '#22d3ee' : '#fbbf24',
    };
  }

  update(dt, playerPos, onEvent = null) {
    this.elapsed += dt;

    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) this.combo = 0;
    }

    // Track pickups & handle auto-respawns
    for (let i = 0; i < this.collectibles.length; i++) {
      const c = this.collectibles[i];

      if (!c.collected && !c.trigger.active) {
        c.collected = true;
        c.respawnTimer = c.kind === 'diamond' ? 11.0 : 8.0;
        if (this.phase === 'active') {
          this.combo += 1;
          this.comboTimer = 4.2;
          const mult = this.combo >= 8 ? 3 : this.combo >= 4 ? 2 : 1;
          this.roundScore += c.points * mult;
          if (this.roundScore > this.bestScore) {
            this.bestScore = this.roundScore;
          }
        }
      } else if (c.collected) {
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0) {
          c.collected = false;
          c.trigger.active = true;
          c.mesh.visible = true;
          if (this.particles) this.particles.emitCoinSparkle(c.mesh.position);
        }
      } else {
        if (c.kind === 'diamond') {
          c.mesh.rotation.y += dt * 2.4;
        } else {
          c.mesh.rotation.z += dt * 3.0;
        }
        c.mesh.position.y = c.baseY + Math.sin(this.elapsed * 3.4 + c.phase) * 0.24;
      }
    }

    // 60-second Blitz round timer
    this.timer -= dt;
    if (this.phase === 'active' && this.timer <= 0) {
      this.phase = 'intermission';
      this.timer = 4.5;
      const bonusCoins = Math.min(180, Math.max(25, Math.floor(this.roundScore / 8)));
      if (this.particles && playerPos) this.particles.emitConfetti(playerPos, 40);
      if (this.audio) this.audio.playVictory();
      if (onEvent) {
        onEvent({
          type: 'reward',
          coins: bonusCoins,
          message: `Blitz Complete! Score ${this.roundScore} (+${bonusCoins} Bonus StarCoins)`,
          tone: 'gold',
        });
      }
    } else if (this.phase === 'intermission' && this.timer <= 0) {
      this.roundNumber += 1;
      this._resetRound();
      if (onEvent) {
        onEvent({
          type: 'toast',
          message: `Round ${this.roundNumber} Coin Blitz GO!`,
          tone: 'sky',
        });
      }
    }
  }

  dispose() {
    this.scene.remove(this.group);
    this.ownedGeometries.forEach((g) => g.dispose());
    this.ownedMaterials.forEach((m) => m.dispose());
    this.ownedGeometries = [];
    this.ownedMaterials = [];
    this.collectibles = [];
  }
}
