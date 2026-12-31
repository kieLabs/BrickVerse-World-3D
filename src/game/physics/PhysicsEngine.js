/**
 * Fixed-Timestep 60 FPS Platformer Physics Engine
 * Features: Coyote Time, Jump Buffering, Moving Platform Stickiness,
 * Conveyors, Ice Low-Friction, Jump/Speed Pads, Ladder Climbing & Knockback.
 */
export class PhysicsEngine {
  constructor(collisionSystem, callbacks = {}) {
    this.collision = collisionSystem;
    this.callbacks = callbacks;

    this.FIXED_DT = 1 / 60;
    this.MAX_FRAME_DT = 0.05;
    this.accumulator = 0;

    // Tuned Roblox-style platformer constants
    this.GRAVITY = -34.0;
    this.MAX_FALL_SPEED = -38.0;
    this.WALK_SPEED = 8.8;
    this.SPRINT_SPEED = 12.8;
    this.BOOST_SPEED = 18.2;
    this.JUMP_VELOCITY = 13.9;
    this.CLIMB_SPEED = 7.2;

    this.COYOTE_DURATION = 0.12;
    this.JUMP_BUFFER_DURATION = 0.13;
    this.VOID_Y = -28;
  }

  setVoidLimit(y) {
    this.VOID_Y = y;
  }

  /**
   * Advances physics using fixed sub-steps to guarantee deterministic collision on all framerates.
   */
  update(frameDt, controller, onSubStepWorld) {
    const clampedDt = Math.min(frameDt, this.MAX_FRAME_DT);
    this.accumulator += clampedDt;

    while (this.accumulator >= this.FIXED_DT) {
      this.collision.beginStep();

      // Let the active world update moving platforms, spinners & pendulums first
      if (onSubStepWorld) {
        onSubStepWorld(this.FIXED_DT);
      }

      this._stepPlayer(this.FIXED_DT, controller);
      this.accumulator -= this.FIXED_DT;
    }
  }

  _stepPlayer(dt, c) {
    const pos = c.position;
    const vel = c.velocity;

    // 1. Carry player cleanly with moving ground platform
    if (c.grounded && c.groundCollider && c.groundCollider.active) {
      pos.x += c.groundCollider.deltaX;
      pos.y += c.groundCollider.deltaY;
      pos.z += c.groundCollider.deltaZ;
    }

    // 2. Tick timers
    if (c.coyoteTimer > 0) c.coyoteTimer = Math.max(0, c.coyoteTimer - dt);
    if (c.jumpBufferTimer > 0) c.jumpBufferTimer = Math.max(0, c.jumpBufferTimer - dt);
    if (c.speedBoostTimer > 0) c.speedBoostTimer = Math.max(0, c.speedBoostTimer - dt);
    if (c.knockbackTimer > 0) c.knockbackTimer = Math.max(0, c.knockbackTimer - dt);
    if (c.hazardCooldown > 0) c.hazardCooldown = Math.max(0, c.hazardCooldown - dt);
    if (c.padCooldown > 0) c.padCooldown = Math.max(0, c.padCooldown - dt);

    // 3. Compute camera-relative movement wish direction
    const moveInput = c.getWorldMoveVector();
    const isMoving = moveInput.lengthSq > 0.001;

    let targetSpeed = c.isSprinting ? this.SPRINT_SPEED : this.WALK_SPEED;
    if (c.speedBoostTimer > 0) {
      targetSpeed = this.BOOST_SPEED;
    }

    // Surface friction (Ice is slippery, air has responsive control)
    const onIce = c.grounded && c.groundCollider && c.groundCollider.surface === 'ice';
    let accel = c.grounded ? (onIce ? 2.4 : 26.0) : 13.5;
    if (c.knockbackTimer > 0) {
      accel = 3.5;
    }

    const desiredVx = moveInput.x * targetSpeed;
    const desiredVz = moveInput.z * targetSpeed;

    const blend = Math.min(1, accel * dt);
    vel.x += (desiredVx - vel.x) * blend;
    vel.z += (desiredVz - vel.z) * blend;

    // 4. Conveyor belt surface velocity addition
    let conveyorX = 0;
    let conveyorZ = 0;
    if (c.grounded && c.groundCollider && c.groundCollider.surface === 'conveyor' && c.groundCollider.conveyorDir) {
      conveyorX = c.groundCollider.conveyorDir[0] * c.groundCollider.conveyorForce;
      conveyorZ = c.groundCollider.conveyorDir[1] * c.groundCollider.conveyorForce;
    }

    // 5. Smooth avatar facing rotation toward movement direction
    if (isMoving && c.knockbackTimer <= 0) {
      const targetYaw = Math.atan2(moveInput.x, moveInput.z);
      let diff = targetYaw - c.facingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      c.facingYaw += diff * Math.min(1, 14 * dt);
    }

    // 6. Check triggers for ladder before applying gravity
    const triggersPre = this.collision.getOverlappingTriggers(pos, c.radius, c.height);
    let touchingLadder = false;
    for (let i = 0; i < triggersPre.length; i++) {
      if (triggersPre[i].kind === 'ladder') {
        touchingLadder = true;
        break;
      }
    }

    c.onLadder = touchingLadder;

    if (touchingLadder) {
      // Climb upward when pushing forward or holding jump
      if (c.input.forward > 0.1 || c.input.jumpHeld) {
        vel.y = this.CLIMB_SPEED;
      } else if (c.input.forward < -0.1) {
        vel.y = -this.CLIMB_SPEED * 0.8;
      } else {
        vel.y = 0;
      }
      c.coyoteTimer = this.COYOTE_DURATION;
    } else {
      // Standard jump execution (Coyote Time + Jump Buffering)
      if (c.jumpBufferTimer > 0 && (c.grounded || c.coyoteTimer > 0)) {
        vel.y = this.JUMP_VELOCITY;
        c.grounded = false;
        c.groundCollider = null;
        c.coyoteTimer = 0;
        c.jumpBufferTimer = 0;
        if (this.callbacks.onJump) this.callbacks.onJump(pos);
      }

      // Apply gravity
      vel.y = Math.max(this.MAX_FALL_SPEED, vel.y + this.GRAVITY * dt);
    }

    // 7. Integrate horizontal position & resolve walls
    pos.x += (vel.x + conveyorX) * dt;
    pos.z += (vel.z + conveyorZ) * dt;
    this.collision.resolveHorizontal(pos, c.radius, c.height);

    // 8. Integrate vertical position & resolve floor/ceiling
    const prevY = pos.y;
    const wasGrounded = c.grounded;
    pos.y += vel.y * dt;

    const vert = this.collision.resolveVertical(pos, vel, c.radius, c.height, prevY);
    c.grounded = vert.grounded;
    c.groundCollider = vert.groundCollider;

    if (c.grounded) {
      c.coyoteTimer = this.COYOTE_DURATION;
      if (!wasGrounded && this.callbacks.onLand) {
        this.callbacks.onLand(pos);
      }
      // Notify world when stepping on special tiles (falling tiles, breakable glass)
      if (c.groundCollider && (c.groundCollider.tag === 'falling' || c.groundCollider.tag === 'glass')) {
        if (this.callbacks.onTileStep) {
          this.callbacks.onTileStep(c.groundCollider);
        }
      }
    }

    // 9. Rotating spinner & pendulum knockback checks
    if (c.knockbackTimer <= 0) {
      const spinnerHit = this.collision.checkSpinnerHits(pos, c.radius, c.height);
      if (spinnerHit) {
        vel.x = spinnerHit.x;
        vel.y = spinnerHit.y;
        vel.z = spinnerHit.z;
        c.grounded = false;
        c.groundCollider = null;
        c.knockbackTimer = 0.32;
        if (this.callbacks.onKnockback) this.callbacks.onKnockback(pos);
      } else {
        const pendHit = this.collision.checkPendulumHits(pos, c.radius, c.height);
        if (pendHit) {
          vel.x = pendHit.x;
          vel.y = pendHit.y;
          vel.z = pendHit.z;
          c.grounded = false;
          c.groundCollider = null;
          c.knockbackTimer = 0.35;
          if (this.callbacks.onKnockback) this.callbacks.onKnockback(pos);
        }
      }
    }

    // 10. Post-move trigger checks (lava, jump pads, speed pads, checkpoints, coins, portals, tycoon)
    const triggers = this.collision.getOverlappingTriggers(pos, c.radius, c.height);
    for (let i = 0; i < triggers.length; i++) {
      const t = triggers[i];

      if (t.kind === 'lava' && c.hazardCooldown <= 0) {
        c.hazardCooldown = 0.55;
        if (this.callbacks.onHazardHit) this.callbacks.onHazardHit(pos, 'lava');
        return;
      }

      if (t.kind === 'jumppad' && c.padCooldown <= 0) {
        vel.y = t.bounce || 22.5;
        c.grounded = false;
        c.groundCollider = null;
        c.padCooldown = 0.2;
        if (this.callbacks.onBounce) this.callbacks.onBounce(pos);
      }

      if (t.kind === 'speedpad') {
        if (c.speedBoostTimer < 1.2 && this.callbacks.onSpeedBoost) {
          this.callbacks.onSpeedBoost(pos);
        }
        c.speedBoostTimer = 2.6;
      }

      if (t.kind === 'checkpoint' && this.callbacks.onCheckpoint) {
        this.callbacks.onCheckpoint(t);
      }

      if (t.kind === 'coin' && this.callbacks.onCoin) {
        this.callbacks.onCoin(t);
      }

      if (t.kind === 'trophy' && this.callbacks.onTrophy) {
        this.callbacks.onTrophy(t);
      }

      if (t.kind === 'portal' && this.callbacks.onPortal) {
        this.callbacks.onPortal(t);
      }

      if (t.kind === 'tycoonPad' && this.callbacks.onTycoonPad) {
        this.callbacks.onTycoonPad(t);
      }
    }

    // 11. Void fall check
    if (pos.y < this.VOID_Y && c.hazardCooldown <= 0) {
      c.hazardCooldown = 0.55;
      if (this.callbacks.onHazardHit) this.callbacks.onHazardHit(pos, 'void');
    }
  }
}
