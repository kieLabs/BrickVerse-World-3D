import * as THREE from 'three';

/**
 * High-Performance Object-Pooled InstancedMesh Particle System
 * Renders up to 360 active 3D voxel particles in a SINGLE GPU draw call.
 */
export class ParticleSystem {
  constructor(scene, maxParticles = 360) {
    this.scene = scene;
    this.maxParticles = maxParticles;
    this.cursor = 0;

    this.geometry = new THREE.BoxGeometry(1, 1, 1);
    this.material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
    });

    this.mesh = new THREE.InstancedMesh(this.geometry, this.material, this.maxParticles);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    this.dummy = new THREE.Object3D();
    this.tempColor = new THREE.Color();
    this.particles = [];

    for (let i = 0; i < this.maxParticles; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 0.2,
        gravity: -16,
        rx: 0,
        ry: 0,
        spinX: 0,
        spinY: 0,
      });

      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, this.tempColor.set('#ffffff'));
    }

    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
    }

    this.scene.add(this.mesh);
  }

  _spawnOne({
    x,
    y,
    z,
    vx = 0,
    vy = 4,
    vz = 0,
    life = 0.7,
    scale = 0.22,
    gravity = -16,
    color = '#ffffff',
  }) {
    const idx = this.cursor;
    this.cursor = (this.cursor + 1) % this.maxParticles;

    const p = this.particles[idx];
    p.active = true;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = life;
    p.maxLife = life;
    p.scale = scale;
    p.gravity = gravity;
    p.rx = Math.random() * Math.PI;
    p.ry = Math.random() * Math.PI;
    p.spinX = (Math.random() - 0.5) * 10;
    p.spinY = (Math.random() - 0.5) * 10;

    this.tempColor.set(color);
    this.mesh.setColorAt(idx, this.tempColor);
    if (this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  emitJumpDust(pos) {
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
      const spd = 1.4 + Math.random() * 1.6;
      this._spawnOne({
        x: pos.x + (Math.random() - 0.5) * 0.3,
        y: pos.y + 0.1,
        z: pos.z + (Math.random() - 0.5) * 0.3,
        vx: Math.cos(angle) * spd,
        vy: 1.2 + Math.random() * 1.2,
        vz: Math.sin(angle) * spd,
        life: 0.38,
        scale: 0.18,
        gravity: -4,
        color: '#e2e8f0',
      });
    }
  }

  emitCoinSparkle(pos) {
    const palette = ['#fef08a', '#facc15', '#ffffff', '#fbbf24'];
    for (let i = 0; i < 14; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 3.5;
      this._spawnOne({
        x: pos.x,
        y: pos.y,
        z: pos.z,
        vx: Math.cos(angle) * spd,
        vy: 3 + Math.random() * 4,
        vz: Math.sin(angle) * spd,
        life: 0.55 + Math.random() * 0.25,
        scale: 0.16 + Math.random() * 0.1,
        gravity: -12,
        color: palette[i % palette.length],
      });
    }
  }

  emitConfetti(pos, count = 28) {
    const palette = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#c084fc', '#fb7185'];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 5.2;
      this._spawnOne({
        x: pos.x + (Math.random() - 0.5) * 0.6,
        y: pos.y + 1.2,
        z: pos.z + (Math.random() - 0.5) * 0.6,
        vx: Math.cos(angle) * spd,
        vy: 5.5 + Math.random() * 6.5,
        vz: Math.sin(angle) * spd,
        life: 1.0 + Math.random() * 0.7,
        scale: 0.2 + Math.random() * 0.12,
        gravity: -10,
        color: palette[i % palette.length],
      });
    }
  }

  emitLavaSplash(pos) {
    const palette = ['#ef4444', '#f97316', '#facc15', '#7f1d1d'];
    for (let i = 0; i < 20; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 4.5;
      this._spawnOne({
        x: pos.x,
        y: pos.y + 0.5,
        z: pos.z,
        vx: Math.cos(angle) * spd,
        vy: 4 + Math.random() * 5,
        vz: Math.sin(angle) * spd,
        life: 0.55 + Math.random() * 0.25,
        scale: 0.22,
        gravity: -18,
        color: palette[i % palette.length],
      });
    }
  }

  emitBlockPuff(pos, color = '#38bdf8') {
    for (let i = 0; i < 10; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 1.5 + Math.random() * 2.5;
      this._spawnOne({
        x: pos.x + (Math.random() - 0.5) * 0.5,
        y: pos.y + (Math.random() - 0.5) * 0.5,
        z: pos.z + (Math.random() - 0.5) * 0.5,
        vx: Math.cos(angle) * spd,
        vy: 2 + Math.random() * 2.5,
        vz: Math.sin(angle) * spd,
        life: 0.42,
        scale: 0.18,
        gravity: -12,
        color,
      });
    }
  }

  emitFirework(pos) {
    const palette = ['#facc15', '#38bdf8', '#f472b6', '#4ade80', '#ffffff', '#c084fc'];
    const baseColor = palette[Math.floor(Math.random() * palette.length)];
    for (let i = 0; i < 36; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = 5 + Math.random() * 6;
      this._spawnOne({
        x: pos.x,
        y: pos.y,
        z: pos.z,
        vx: Math.sin(phi) * Math.cos(theta) * spd,
        vy: Math.cos(phi) * spd + 2,
        vz: Math.sin(phi) * Math.sin(theta) * spd,
        life: 1.1 + Math.random() * 0.6,
        scale: 0.24,
        gravity: -7.5,
        color: i % 3 === 0 ? '#ffffff' : baseColor,
      });
    }
  }

  emitTrail(pos, color = '#38bdf8') {
    this._spawnOne({
      x: pos.x + (Math.random() - 0.5) * 0.35,
      y: pos.y + 0.55 + (Math.random() - 0.5) * 0.35,
      z: pos.z + (Math.random() - 0.5) * 0.35,
      vx: (Math.random() - 0.5) * 0.5,
      vy: 0.4 + Math.random() * 0.6,
      vz: (Math.random() - 0.5) * 0.5,
      life: 0.45,
      scale: 0.19,
      gravity: 0,
      color,
    });
  }

  update(dt) {
    let dirty = false;

    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) continue;

      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this.dummy.position.set(0, -999, 0);
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        dirty = true;
        continue;
      }

      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rx += p.spinX * dt;
      p.ry += p.spinY * dt;

      const t = Math.max(0, p.life / p.maxLife);
      const s = p.scale * t;

      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(p.rx, p.ry, 0);
      this.dummy.scale.set(s, s, s);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      dirty = true;
    }

    if (dirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  clear() {
    for (let i = 0; i < this.maxParticles; i++) {
      this.particles[i].active = false;
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.scene.remove(this.mesh);
    this.geometry.dispose();
    this.material.dispose();
  }
}
