import * as THREE from 'three';

/**
 * High-Performance 3D AABB, Rotating Hazard & Camera Raycast Collision System
 * Supports solid blocks, moving platforms, ladders, hazards, pads, portals & collectibles.
 */
export class CollisionSystem {
  constructor() {
    this.solids = [];
    this.triggers = [];
    this.spinners = [];
    this.pendulums = [];
    this._tempMin = new THREE.Vector3();
    this._tempMax = new THREE.Vector3();
  }

  /**
   * Registers a solid collidable box (static, moving, ice, conveyor, falling, glass).
   * (x, y, z) is the box center; (w, h, d) are full dimensions.
   */
  addSolid(config) {
    const collider = {
      id: config.id || `solid_${this.solids.length}`,
      x: config.x,
      y: config.y,
      z: config.z,
      w: config.w,
      h: config.h,
      d: config.d,
      prevX: config.x,
      prevY: config.y,
      prevZ: config.z,
      deltaX: 0,
      deltaY: 0,
      deltaZ: 0,
      surface: config.surface || 'normal', // 'normal' | 'ice' | 'conveyor'
      conveyorDir: config.conveyorDir || null, // [dx, dz]
      conveyorForce: config.conveyorForce || 0,
      active: config.active !== false,
      tag: config.tag || 'block',
      mesh: config.mesh || null,
      userData: config.userData || null,
    };
    this.solids.push(collider);
    return collider;
  }

  /**
   * Registers a trigger volume (lava, jumppad, speedpad, ladder, checkpoint, portal, coin, trophy, tycoonPad).
   */
  addTrigger(config) {
    const trigger = {
      id: config.id || `trigger_${this.triggers.length}`,
      kind: config.kind,
      x: config.x,
      y: config.y,
      z: config.z,
      w: config.w,
      h: config.h,
      d: config.d,
      active: config.active !== false,
      bounce: config.bounce || 22,
      speedBoost: config.speedBoost || 18.5,
      mesh: config.mesh || null,
      userData: config.userData || null,
    };
    this.triggers.push(trigger);
    return trigger;
  }

  /**
   * Registers a rotating sweeper bar hazard around a vertical Y pivot.
   */
  addSpinner(config) {
    const spinner = {
      id: config.id || `spinner_${this.spinners.length}`,
      x: config.x,
      y: config.y,
      z: config.z,
      halfLength: (config.length || 6) * 0.5,
      radius: config.radius || 0.34,
      angle: config.phase || 0,
      speed: config.speed || 2.0,
      active: config.active !== false,
      mesh: config.mesh || null,
    };
    this.spinners.push(spinner);
    return spinner;
  }

  /**
   * Registers a swinging pendulum hazard bob.
   */
  addPendulum(config) {
    const pendulum = {
      id: config.id || `pendulum_${this.pendulums.length}`,
      pivotX: config.x,
      pivotY: config.y,
      pivotZ: config.z,
      armLength: config.armLength || 5.8,
      bobRadius: config.bobRadius || 0.85,
      bobX: config.x,
      bobY: config.y - (config.armLength || 5.8),
      bobZ: config.z,
      speed: config.speed || 2.0,
      maxAngle: config.maxAngle || 0.9,
      phase: config.phase || 0,
      active: config.active !== false,
      mesh: config.mesh || null,
    };
    this.pendulums.push(pendulum);
    return pendulum;
  }

  /**
   * Removes a solid or trigger collider by id (used by Sandbox Builder block deletion).
   */
  removeById(id) {
    this.solids = this.solids.filter((c) => c.id !== id);
    this.triggers = this.triggers.filter((t) => t.id !== id);
    this.spinners = this.spinners.filter((s) => s.id !== id);
    this.pendulums = this.pendulums.filter((p) => p.id !== id);
  }

  /**
   * Updates a moving solid collider's world center and computes per-step delta for platform stickiness.
   */
  updateSolidPosition(collider, newX, newY, newZ) {
    collider.deltaX = newX - collider.x;
    collider.deltaY = newY - collider.y;
    collider.deltaZ = newZ - collider.z;
    collider.prevX = collider.x;
    collider.prevY = collider.y;
    collider.prevZ = collider.z;
    collider.x = newX;
    collider.y = newY;
    collider.z = newZ;
  }

  /**
   * Resets per-step deltas on all static solids before a physics sub-step.
   */
  beginStep() {
    for (let i = 0; i < this.solids.length; i++) {
      const s = this.solids[i];
      s.deltaX = 0;
      s.deltaY = 0;
      s.deltaZ = 0;
    }
  }

  /**
   * Helper: AABB overlap check between player bounds and a box center/size.
   */
  _overlapsPlayer(px, py, pz, radius, height, box) {
    const halfW = box.w * 0.5;
    const halfH = box.h * 0.5;
    const halfD = box.d * 0.5;

    if (px + radius <= box.x - halfW || px - radius >= box.x + halfW) return false;
    if (pz + radius <= box.z - halfD || pz - radius >= box.z + halfD) return false;
    if (py + height <= box.y - halfH || py >= box.y + halfH) return false;
    return true;
  }

  /**
   * Resolves horizontal (X, Z) collisions with smooth wall sliding and optional step-up.
   */
  resolveHorizontal(pos, radius, height, stepHeight = 0.28) {
    for (let i = 0; i < this.solids.length; i++) {
      const s = this.solids[i];
      if (!s.active) continue;

      const halfW = s.w * 0.5;
      const halfH = s.h * 0.5;
      const halfD = s.d * 0.5;
      const boxTop = s.y + halfH;
      const boxBottom = s.y - halfH;

      // Vertical overlap check (ignore tiny ledges that player can step up onto)
      if (pos.y + height <= boxBottom + 0.02 || pos.y >= boxTop - 0.02) continue;

      const dx = pos.x - s.x;
      const dz = pos.z - s.z;
      const overlapX = halfW + radius - Math.abs(dx);
      const overlapZ = halfD + radius - Math.abs(dz);

      if (overlapX > 0 && overlapZ > 0) {
        // Auto step-up for low lips/stairs
        const liftNeeded = boxTop - pos.y;
        if (liftNeeded > 0 && liftNeeded <= stepHeight) {
          pos.y = boxTop;
          continue;
        }

        // Push out along minimum penetration axis for clean wall sliding
        if (overlapX < overlapZ) {
          pos.x += dx >= 0 ? overlapX : -overlapX;
        } else {
          pos.z += dz >= 0 ? overlapZ : -overlapZ;
        }
      }
    }
  }

  /**
   * Resolves vertical (Y) collisions — floor landing & ceiling head-bonks.
   * Returns { grounded, groundCollider, hitCeiling }.
   */
  resolveVertical(pos, vel, radius, height, prevY) {
    let grounded = false;
    let groundCollider = null;
    let hitCeiling = false;

    for (let i = 0; i < this.solids.length; i++) {
      const s = this.solids[i];
      if (!s.active) continue;

      const halfW = s.w * 0.5;
      const halfH = s.h * 0.5;
      const halfD = s.d * 0.5;

      // Slight horizontal shrink avoids catching on adjacent vertical walls
      const checkR = radius * 0.92;
      if (pos.x + checkR <= s.x - halfW || pos.x - checkR >= s.x + halfW) continue;
      if (pos.z + checkR <= s.z - halfD || pos.z - checkR >= s.z + halfD) continue;

      const boxTop = s.y + halfH;
      const boxBottom = s.y - halfH;

      // Landing on top of platform
      if (vel.y <= 0 && prevY >= boxTop - 0.35 && pos.y <= boxTop + 0.04) {
        if (!grounded || boxTop > pos.y) {
          pos.y = boxTop;
          vel.y = 0;
          grounded = true;
          groundCollider = s;
        }
      }
      // Head bonk on underside of ceiling
      else if (vel.y > 0 && prevY + height <= boxBottom + 0.25 && pos.y + height >= boxBottom) {
        pos.y = boxBottom - height;
        vel.y = 0;
        hitCeiling = true;
      }
    }

    // Extra ground snap check for moving platforms descending smoothly
    if (!grounded && vel.y <= 0 && vel.y > -4) {
      for (let i = 0; i < this.solids.length; i++) {
        const s = this.solids[i];
        if (!s.active) continue;
        const halfW = s.w * 0.5;
        const halfH = s.h * 0.5;
        const halfD = s.d * 0.5;
        const checkR = radius * 0.9;
        if (pos.x + checkR <= s.x - halfW || pos.x - checkR >= s.x + halfW) continue;
        if (pos.z + checkR <= s.z - halfD || pos.z - checkR >= s.z + halfD) continue;

        const boxTop = s.y + halfH;
        const distToTop = pos.y - boxTop;
        if (distToTop >= -0.08 && distToTop <= 0.14) {
          pos.y = boxTop;
          vel.y = 0;
          grounded = true;
          groundCollider = s;
          break;
        }
      }
    }

    return { grounded, groundCollider, hitCeiling };
  }

  /**
   * Returns all active triggers currently overlapping the player.
   */
  getOverlappingTriggers(pos, radius, height) {
    const hits = [];
    for (let i = 0; i < this.triggers.length; i++) {
      const t = this.triggers[i];
      if (!t.active) continue;
      if (this._overlapsPlayer(pos.x, pos.y, pos.z, radius, height, t)) {
        hits.push(t);
      }
    }
    return hits;
  }

  /**
   * Checks player collision against rotating sweeper bars.
   * Returns knockback vector { x, y, z } if hit, else null.
   */
  checkSpinnerHits(pos, radius, height) {
    for (let i = 0; i < this.spinners.length; i++) {
      const sp = this.spinners[i];
      if (!sp.active) continue;

      // Vertical overlap with bar
      if (pos.y > sp.y + sp.radius + 0.12 || pos.y + height < sp.y - sp.radius) continue;

      // Bar endpoints in XZ plane
      const cosA = Math.cos(sp.angle);
      const sinA = Math.sin(sp.angle);
      const ax = sp.x - cosA * sp.halfLength;
      const az = sp.z - sinA * sp.halfLength;
      const bx = sp.x + cosA * sp.halfLength;
      const bz = sp.z + sinA * sp.halfLength;

      // Closest point on 2D segment AB to player XZ
      const abx = bx - ax;
      const abz = bz - az;
      const apx = pos.x - ax;
      const apz = pos.z - az;
      const abLenSq = abx * abx + abz * abz;
      const t = Math.max(0, Math.min(1, (apx * abx + apz * abz) / abLenSq));
      const cx = ax + abx * t;
      const cz = az + abz * t;

      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const distSq = dx * dx + dz * dz;
      const hitDist = radius + sp.radius;

      if (distSq < hitDist * hitDist) {
        const dist = Math.sqrt(distSq) || 0.001;
        // Tangential push + outward push
        const pushX = dx / dist;
        const pushZ = dz / dist;
        return {
          x: pushX * 13.5,
          y: 9.5,
          z: pushZ * 13.5,
          spinner: sp,
        };
      }
    }
    return null;
  }

  /**
   * Checks player collision against swinging pendulum bobs.
   * Returns knockback vector { x, y, z } if hit, else null.
   */
  checkPendulumHits(pos, radius, height) {
    const playerCenterY = pos.y + height * 0.5;
    for (let i = 0; i < this.pendulums.length; i++) {
      const p = this.pendulums[i];
      if (!p.active) continue;

      const dx = pos.x - p.bobX;
      const dy = playerCenterY - p.bobY;
      const dz = pos.z - p.bobZ;
      const hitR = radius + p.bobRadius;

      if (dx * dx + dy * dy + dz * dz < hitR * hitR) {
        const horiz = Math.sqrt(dx * dx + dz * dz) || 0.001;
        return {
          x: (dx / horiz) * 14.5,
          y: 10.5,
          z: (dz / horiz) * 14.5,
          pendulum: p,
        };
      }
    }
    return null;
  }

  /**
   * Analytical Ray-vs-AABB test for Third-Person Camera Wall Collision.
   * Returns closest safe distance <= maxDist so camera never clips inside blocks.
   */
  raycastCamera(origin, dir, maxDist) {
    let closest = maxDist;
    const invX = Math.abs(dir.x) > 1e-6 ? 1 / dir.x : 1e9;
    const invY = Math.abs(dir.y) > 1e-6 ? 1 / dir.y : 1e9;
    const invZ = Math.abs(dir.z) > 1e-6 ? 1 / dir.z : 1e9;

    for (let i = 0; i < this.solids.length; i++) {
      const s = this.solids[i];
      if (!s.active || s.tag === 'glass') continue;

      const minX = s.x - s.w * 0.5;
      const maxX = s.x + s.w * 0.5;
      const minY = s.y - s.h * 0.5;
      const maxY = s.y + s.h * 0.5;
      const minZ = s.z - s.d * 0.5;
      const maxZ = s.z + s.d * 0.5;

      const t1 = (minX - origin.x) * invX;
      const t2 = (maxX - origin.x) * invX;
      const t3 = (minY - origin.y) * invY;
      const t4 = (maxY - origin.y) * invY;
      const t5 = (minZ - origin.z) * invZ;
      const t6 = (maxZ - origin.z) * invZ;

      const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4), Math.min(t5, t6));
      const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4), Math.max(t5, t6));

      if (tmax >= 0 && tmin <= tmax && tmin > 0.25 && tmin < closest) {
        closest = Math.max(1.2, tmin - 0.35);
      }
    }

    return closest;
  }

  /**
   * Clears all registered colliders when transitioning between game worlds.
   */
  clear() {
    this.solids = [];
    this.triggers = [];
    this.spinners = [];
    this.pendulums = [];
  }
}
