import * as THREE from 'three';

/**
 * Unified Desktop + Mobile Character Input, Movement Vector & Smart 3D Orbit/FPS Camera Controller
 */
export class CharacterController {
  constructor(camera, domElement, collisionSystem, callbacks = {}) {
    this.camera = camera;
    this.domElement = domElement;
    this.collision = collisionSystem;
    this.callbacks = callbacks;

    // Player physical bounds (position = feet center)
    this.position = new THREE.Vector3(0, 2, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.radius = 0.42;
    this.height = 2.0;
    this.facingYaw = Math.PI; // Facing -Z initially

    // Physics state flags
    this.grounded = false;
    this.groundCollider = null;
    this.onLadder = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.speedBoostTimer = 0;
    this.knockbackTimer = 0;
    this.hazardCooldown = 0;
    this.padCooldown = 0;

    // Camera Orbit + First Person state
    this.cameraYaw = 0; // 0 looks along -Z
    this.cameraPitch = 0.34;
    this.targetDistance = 9.5;
    this.currentDistance = 9.5;
    this.minDistance = 4.2;
    this.maxDistance = 17.5;
    this.firstPerson = false;

    // Emote state
    this.activeEmote = null;
    this.emoteTimer = 0;

    // Input state (Keyboard + Mobile Joystick merged cleanly)
    this.keys = new Set();
    this.mobileJoy = { x: 0, y: 0 }; // x: right/left, y: up/down (+1 forward)
    this.mobileSprint = false;
    this.input = {
      forward: 0,
      right: 0,
      jumpHeld: false,
    };
    this.isSprinting = false;
    this.enabled = true;

    // Mouse drag camera rotation tracking
    this.isDragging = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.dragMoved = false;

    // Reusable vectors to avoid GC allocations per frame
    this._camTarget = new THREE.Vector3();
    this._camDir = new THREE.Vector3();
    this._camPos = new THREE.Vector3();
    this._smoothTarget = new THREE.Vector3(0, 3.2, 0);

    this._bindEvents();
  }

  _bindEvents() {
    this._onKeyDown = (e) => {
      // Ignore shortcuts while typing in inputs
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const code = e.code;
      this.keys.add(code);

      if (code === 'Space' && this.enabled) {
        e.preventDefault();
        this.triggerJump();
      } else if (code === 'KeyV' && this.enabled) {
        this.toggleCameraView();
      } else if (code === 'KeyR' && this.enabled) {
        if (this.callbacks.onRespawnRequest) this.callbacks.onRespawnRequest();
      } else if (code === 'Escape' || code === 'KeyP') {
        if (this.callbacks.onPauseToggle) this.callbacks.onPauseToggle();
      } else if (code === 'KeyE' && this.enabled) {
        if (this.callbacks.onSandboxAction) this.callbacks.onSandboxAction('place');
      } else if (code === 'KeyQ' && this.enabled) {
        if (this.callbacks.onSandboxAction) this.callbacks.onSandboxAction('delete');
      } else if (code.startsWith('Digit') && this.enabled) {
        const num = parseInt(code.replace('Digit', ''), 10);
        if (num >= 1 && num <= 9 && this.callbacks.onHotbarSelect) {
          this.callbacks.onHotbarSelect(num - 1);
        }
      }
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onMouseDown = (e) => {
      if (!this.enabled) return;
      if (e.button === 0 || e.button === 2) {
        this.isDragging = true;
        this.dragMoved = false;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
      }
    };

    this._onMouseMove = (e) => {
      if (!this.enabled || !this.isDragging) return;
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        this.dragMoved = true;
      }
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.rotateCamera(dx * 0.0055, dy * 0.0048);
    };

    this._onMouseUp = (e) => {
      if (!this.enabled) {
        this.isDragging = false;
        return;
      }
      // If user clicked without dragging, forward click to Sandbox raycast builder
      if (this.isDragging && !this.dragMoved && this.callbacks.onViewportClick) {
        this.callbacks.onViewportClick(e.clientX, e.clientY, e.button);
      }
      this.isDragging = false;
    };

    this._onWheel = (e) => {
      if (!this.enabled) return;
      this.targetDistance = Math.max(
        this.minDistance,
        Math.min(this.maxDistance, this.targetDistance + e.deltaY * 0.008)
      );
    };

    this._onContextMenu = (e) => {
      e.preventDefault();
    };

    this._onBlur = () => {
      this.keys.clear();
      this.isDragging = false;
      this.mobileJoy.x = 0;
      this.mobileJoy.y = 0;
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('blur', this._onBlur);

    if (this.domElement) {
      this.domElement.addEventListener('mousedown', this._onMouseDown);
      this.domElement.addEventListener('wheel', this._onWheel, { passive: true });
      this.domElement.addEventListener('contextmenu', this._onContextMenu);
    }
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.keys.clear();
      this.isDragging = false;
      this.mobileJoy.x = 0;
      this.mobileJoy.y = 0;
    }
  }

  /**
   * Teleports player cleanly to spawn/checkpoint and resets velocity & timers.
   */
  spawn(x, y, z, yaw = Math.PI) {
    this.position.set(x, y, z);
    this.velocity.set(0, 0, 0);
    this.facingYaw = yaw;
    this.grounded = false;
    this.groundCollider = null;
    this.onLadder = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.knockbackTimer = 0;
    this.speedBoostTimer = 0;
    this._smoothTarget.set(x, y + 1.5, z);
  }

  /**
   * Mobile joystick & touch camera APIs
   */
  setMobileJoystick(x, y) {
    this.mobileJoy.x = Math.max(-1, Math.min(1, x));
    this.mobileJoy.y = Math.max(-1, Math.min(1, y));
  }

  setMobileSprint(active) {
    this.mobileSprint = Boolean(active);
  }

  setMobileJumpHeld(held) {
    this.input.jumpHeld = Boolean(held);
    if (held) {
      this.triggerJump();
    }
  }

  triggerJump() {
    this.jumpBufferTimer = 0.13;
    this.activeEmote = null;
    this.emoteTimer = 0;
  }

  rotateCamera(deltaYaw, deltaPitch) {
    this.cameraYaw -= deltaYaw;
    const minPitch = this.firstPerson ? -0.95 : -0.25;
    const maxPitch = this.firstPerson ? 0.95 : 1.22;
    this.cameraPitch = Math.max(minPitch, Math.min(maxPitch, this.cameraPitch + deltaPitch));
  }

  toggleCameraView() {
    this.firstPerson = !this.firstPerson;
    if (this.callbacks.onCameraModeChange) {
      this.callbacks.onCameraModeChange(this.firstPerson);
    }
    return this.firstPerson;
  }

  playEmote(emoteId, duration = 2.5) {
    this.activeEmote = emoteId;
    this.emoteTimer = duration;
  }

  /**
   * Computes normalized camera-relative world movement vector { x, z, lengthSq }.
   */
  getWorldMoveVector() {
    if (!this.enabled) {
      this.input.forward = 0;
      this.input.right = 0;
      this.isSprinting = false;
      return { x: 0, z: 0, lengthSq: 0 };
    }

    let kbForward = 0;
    let kbRight = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kbForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kbForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kbRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kbRight -= 1;

    // Combine keyboard and mobile virtual joystick
    let forward = kbForward + this.mobileJoy.y;
    let right = kbRight + this.mobileJoy.x;

    const mag = Math.hypot(forward, right);
    if (mag > 1) {
      forward /= mag;
      right /= mag;
    }

    this.input.forward = forward;
    this.input.right = right;
    this.input.jumpHeld = this.keys.has('Space') || this.input.jumpHeld;

    const shiftHeld = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const joyFullPush = Math.hypot(this.mobileJoy.x, this.mobileJoy.y) > 0.88;
    this.isSprinting = shiftHeld || this.mobileSprint || joyFullPush;

    if (mag < 0.05) {
      return { x: 0, z: 0, lengthSq: 0 };
    }

    // Cancel emote as soon as player moves
    if (this.activeEmote) {
      this.activeEmote = null;
      this.emoteTimer = 0;
    }

    // Camera forward vector projected onto XZ plane (yaw=0 looks along -Z)
    const sinY = Math.sin(this.cameraYaw);
    const cosY = Math.cos(this.cameraYaw);

    const fwdX = -sinY;
    const fwdZ = -cosY;
    const rightX = cosY;
    const rightZ = -sinY;

    const worldX = fwdX * forward + rightX * right;
    const worldZ = fwdZ * forward + rightZ * right;

    return {
      x: worldX,
      z: worldZ,
      lengthSq: worldX * worldX + worldZ * worldZ,
    };
  }

  /**
   * Updates smooth camera position, wall-clipping raycast & emote timer each render frame.
   */
  updateCamera(dt) {
    if (this.emoteTimer > 0) {
      this.emoteTimer = Math.max(0, this.emoteTimer - dt);
      if (this.emoteTimer === 0) {
        this.activeEmote = null;
      }
    }

    const headY = this.position.y + 1.55;
    this._camTarget.set(this.position.x, headY, this.position.z);

    // Smooth camera pivot follow
    const smoothFactor = Math.min(1, 16 * dt);
    this._smoothTarget.lerp(this._camTarget, smoothFactor);

    if (this.firstPerson) {
      // First-person camera seated at eye height
      this.camera.position.set(this.position.x, this.position.y + 1.65, this.position.z);
      const lookX = this.camera.position.x - Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch);
      const lookY = this.camera.position.y - Math.sin(this.cameraPitch);
      const lookZ = this.camera.position.z - Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch);
      this.camera.lookAt(lookX, lookY, lookZ);
      // Align avatar body yaw with first-person view
      this.facingYaw = this.cameraYaw + Math.PI;
      return;
    }

    // Third-person orbit direction from player target outward toward camera
    const cosPitch = Math.cos(this.cameraPitch);
    this._camDir.set(
      Math.sin(this.cameraYaw) * cosPitch,
      Math.sin(this.cameraPitch),
      Math.cos(this.cameraYaw) * cosPitch
    ).normalize();

    // Prevent camera clipping behind walls/blocks
    const safeDist = this.collision.raycastCamera(this._smoothTarget, this._camDir, this.targetDistance);
    const distLerp = safeDist < this.currentDistance ? 22 * dt : 8 * dt;
    this.currentDistance += (safeDist - this.currentDistance) * Math.min(1, distLerp);

    this._camPos.copy(this._smoothTarget).addScaledVector(this._camDir, this.currentDistance);
    this.camera.position.copy(this._camPos);
    this.camera.lookAt(this._smoothTarget);
  }

  /**
   * Returns animation state data consumed by BlockyAvatar.
   */
  getAnimationState() {
    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    let state = 'idle';

    if (this.activeEmote) {
      state = `emote_${this.activeEmote}`;
    } else if (this.onLadder) {
      state = 'climb';
    } else if (!this.grounded) {
      state = this.velocity.y > 0.5 ? 'jump' : 'fall';
    } else if (horizSpeed > 0.6) {
      state = 'run';
    }

    return {
      state,
      horizSpeed,
      verticalSpeed: this.velocity.y,
      isSprinting: this.isSprinting || this.speedBoostTimer > 0,
    };
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('mouseup', this._onMouseUp);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('blur', this._onBlur);

    if (this.domElement) {
      this.domElement.removeEventListener('mousedown', this._onMouseDown);
      this.domElement.removeEventListener('wheel', this._onWheel);
      this.domElement.removeEventListener('contextmenu', this._onContextMenu);
    }
  }
}
