import * as THREE from 'three';
import { AVATAR_OUTFITS, AVATAR_TRAILS } from '@/data/shopItems';

/**
 * Articulated 3D Blocky Character Avatar
 * Local +Z = Front (Face Direction), Local -Z = Back (Jetpack Direction)
 * Supports 12 Outfits, 8 Procedural 3D Hats/Gear, Glowing Trails & 4 Emotes.
 */
export class BlockyAvatar {
  constructor(textures, options = {}) {
    this.textures = textures;
    this.root = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.root.add(this.bodyGroup);

    this.castShadow = options.castShadow !== false;
    this.ownedGeometries = [];
    this.ownedMaterials = [];
    this.accessoryObjects = [];

    this.animTime = Math.random() * 10;
    this.trailTimer = 0;
    this.trailColors = [];
    this.haloMesh = null;
    this.nameSprite = null;

    this._buildBody();

    this.applyCustomization({
      outfitId: options.outfitId || 'classic-sky',
      hatId: options.hatId || 'none',
      trailId: options.trailId || 'none',
    });

    if (options.nameLabel) {
      this.setNameplate(options.nameLabel, options.nameAccent || '#38bdf8');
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

  _buildBody() {
    // Reusable body materials (updated dynamically when switching outfits)
    this.headSideMat = this._trackMat(new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.4 }));
    this.headFaceMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.createAvatarFaceTexture('#fde047', 'happy'),
        roughness: 0.38,
      })
    );
    this.torsoMat = this._trackMat(new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.45 }));
    this.armMat = this._trackMat(new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.42 }));
    this.legMat = this._trackMat(new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.48 }));
    this.shoeMat = this._trackMat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 }));

    // Torso (center Y = 1.06, height = 0.80)
    const torsoGeo = this._trackGeo(new THREE.BoxGeometry(0.76, 0.8, 0.42));
    this.torso = new THREE.Mesh(torsoGeo, this.torsoMat);
    this.torso.position.set(0, 1.06, 0);
    this.torso.castShadow = this.castShadow;
    this.torso.receiveShadow = true;
    this.bodyGroup.add(this.torso);

    // Subtle chest emblem badge on torso front (+Z)
    const badgeGeo = this._trackGeo(new THREE.BoxGeometry(0.28, 0.22, 0.04));
    const badgeMat = this._trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#38bdf8',
        emissiveIntensity: 0.25,
        roughness: 0.3,
      })
    );
    const badge = new THREE.Mesh(badgeGeo, badgeMat);
    badge.position.set(0, 0.1, 0.215);
    this.torso.add(badge);

    // Back gear container (for Jetpack)
    this.backGearGroup = new THREE.Group();
    this.backGearGroup.position.set(0, 0.05, -0.24);
    this.torso.add(this.backGearGroup);

    // Head Pivot (Neck at Y = 1.48)
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 1.48, 0);
    this.bodyGroup.add(this.headGroup);

    const headGeo = this._trackGeo(new THREE.BoxGeometry(0.56, 0.54, 0.54));
    // BoxGeometry face order: +X, -X, +Y, -Y, +Z (front face), -Z
    const headMats = [
      this.headSideMat,
      this.headSideMat,
      this.headSideMat,
      this.headSideMat,
      this.headFaceMat,
      this.headSideMat,
    ];
    this.headMesh = new THREE.Mesh(headGeo, headMats);
    this.headMesh.position.set(0, 0.27, 0);
    this.headMesh.castShadow = this.castShadow;
    this.headGroup.add(this.headMesh);

    // Hat anchor sits on top of head
    this.hatGroup = new THREE.Group();
    this.hatGroup.position.set(0, 0.54, 0);
    this.headGroup.add(this.hatGroup);

    // Left & Right Arm Pivots (Shoulder at Y = 1.40)
    const armGeo = this._trackGeo(new THREE.BoxGeometry(0.26, 0.72, 0.28));

    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(-0.53, 1.4, 0);
    const leftArm = new THREE.Mesh(armGeo, this.armMat);
    leftArm.position.set(0, -0.32, 0);
    leftArm.castShadow = this.castShadow;
    this.leftArmPivot.add(leftArm);
    this.bodyGroup.add(this.leftArmPivot);

    this.rightArmPivot = new THREE.Group();
    this.rightArmPivot.position.set(0.53, 1.4, 0);
    const rightArm = new THREE.Mesh(armGeo, this.armMat);
    rightArm.position.set(0, -0.32, 0);
    rightArm.castShadow = this.castShadow;
    this.rightArmPivot.add(rightArm);
    this.bodyGroup.add(this.rightArmPivot);

    // Left & Right Leg Pivots (Hip at Y = 0.66)
    const legGeo = this._trackGeo(new THREE.BoxGeometry(0.32, 0.56, 0.34));
    const shoeGeo = this._trackGeo(new THREE.BoxGeometry(0.34, 0.14, 0.4));

    this.leftLegPivot = new THREE.Group();
    this.leftLegPivot.position.set(-0.2, 0.66, 0);
    const leftLeg = new THREE.Mesh(legGeo, this.legMat);
    leftLeg.position.set(0, -0.28, 0);
    leftLeg.castShadow = this.castShadow;
    const leftShoe = new THREE.Mesh(shoeGeo, this.shoeMat);
    leftShoe.position.set(0, -0.59, 0.03);
    this.leftLegPivot.add(leftLeg, leftShoe);
    this.bodyGroup.add(this.leftLegPivot);

    this.rightLegPivot = new THREE.Group();
    this.rightLegPivot.position.set(0.2, 0.66, 0);
    const rightLeg = new THREE.Mesh(legGeo, this.legMat);
    rightLeg.position.set(0, -0.28, 0);
    rightLeg.castShadow = this.castShadow;
    const rightShoe = new THREE.Mesh(shoeGeo, this.shoeMat);
    rightShoe.position.set(0, -0.59, 0.03);
    this.rightLegPivot.add(rightLeg, rightShoe);
    this.bodyGroup.add(this.rightLegPivot);
  }

  /**
   * Updates avatar outfit colors, 3D hat/accessory mesh, and glowing trail palette.
   */
  applyCustomization({ outfitId, hatId, trailId }) {
    if (outfitId) {
      const outfit = AVATAR_OUTFITS.find((o) => o.id === outfitId) || AVATAR_OUTFITS[0];
      this.headSideMat.color.set(outfit.head);
      this.headFaceMat.map = this.textures.createAvatarFaceTexture(outfit.head, 'happy');
      this.headFaceMat.needsUpdate = true;
      this.torsoMat.color.set(outfit.torso);
      this.armMat.color.set(outfit.arms);
      this.legMat.color.set(outfit.legs);
    }

    if (hatId !== undefined) {
      this._equipHat(hatId);
    }

    if (trailId !== undefined) {
      const trail = AVATAR_TRAILS.find((t) => t.id === trailId);
      this.trailColors = trail ? trail.colors : [];
    }
  }

  _clearAccessories() {
    while (this.hatGroup.children.length > 0) {
      this.hatGroup.remove(this.hatGroup.children[0]);
    }
    while (this.backGearGroup.children.length > 0) {
      this.backGearGroup.remove(this.backGearGroup.children[0]);
    }
    this.accessoryObjects.forEach((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
    this.accessoryObjects = [];
    this.haloMesh = null;
  }

  _makeAccMesh(geo, matOptions) {
    const mat = new THREE.MeshStandardMaterial(matOptions);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = this.castShadow;
    this.accessoryObjects.push(mesh);
    return mesh;
  }

  _equipHat(hatId) {
    this._clearAccessories();
    if (!hatId || hatId === 'none') return;

    if (hatId === 'cap') {
      const dome = this._makeAccMesh(new THREE.BoxGeometry(0.6, 0.22, 0.58), { color: '#ef4444', roughness: 0.4 });
      dome.position.set(0, 0.1, 0);
      const brim = this._makeAccMesh(new THREE.BoxGeometry(0.58, 0.06, 0.34), { color: '#1e293b', roughness: 0.4 });
      brim.position.set(0, 0.02, 0.38);
      const button = this._makeAccMesh(new THREE.BoxGeometry(0.1, 0.06, 0.1), { color: '#facc15', roughness: 0.3 });
      button.position.set(0, 0.23, 0);
      this.hatGroup.add(dome, brim, button);
    } else if (hatId === 'headphones') {
      const bandTop = this._makeAccMesh(new THREE.BoxGeometry(0.68, 0.09, 0.14), { color: '#1e293b', roughness: 0.35 });
      bandTop.position.set(0, 0.08, 0);
      const leftCup = this._makeAccMesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12), {
        color: '#06b6d4',
        emissive: '#06b6d4',
        emissiveIntensity: 0.45,
      });
      leftCup.rotation.z = Math.PI / 2;
      leftCup.position.set(-0.34, -0.22, 0);
      const rightCup = this._makeAccMesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12), {
        color: '#06b6d4',
        emissive: '#06b6d4',
        emissiveIntensity: 0.45,
      });
      rightCup.rotation.z = Math.PI / 2;
      rightCup.position.set(0.34, -0.22, 0);
      const leftArm = this._makeAccMesh(new THREE.BoxGeometry(0.08, 0.32, 0.1), { color: '#334155' });
      leftArm.position.set(-0.32, -0.05, 0);
      const rightArm = this._makeAccMesh(new THREE.BoxGeometry(0.08, 0.32, 0.1), { color: '#334155' });
      rightArm.position.set(0.32, -0.05, 0);
      this.hatGroup.add(bandTop, leftCup, rightCup, leftArm, rightArm);
    } else if (hatId === 'visor') {
      const glass = this._makeAccMesh(new THREE.BoxGeometry(0.6, 0.18, 0.14), {
        color: '#22d3ee',
        emissive: '#06b6d4',
        emissiveIntensity: 0.85,
        roughness: 0.15,
      });
      glass.position.set(0, -0.2, 0.28);
      const strap = this._makeAccMesh(new THREE.BoxGeometry(0.62, 0.1, 0.56), { color: '#0f172a', roughness: 0.4 });
      strap.position.set(0, -0.2, 0);
      this.hatGroup.add(glass, strap);
    } else if (hatId === 'wizard') {
      const brim = this._makeAccMesh(new THREE.CylinderGeometry(0.56, 0.58, 0.07, 16), { color: '#581c87', roughness: 0.45 });
      brim.position.set(0, 0.03, 0);
      const cone = this._makeAccMesh(new THREE.ConeGeometry(0.34, 0.85, 14), { color: '#7e22ce', roughness: 0.4 });
      cone.position.set(0, 0.44, -0.04);
      cone.rotation.x = -0.15;
      const band = this._makeAccMesh(new THREE.CylinderGeometry(0.32, 0.35, 0.11, 14), {
        color: '#facc15',
        emissive: '#eab308',
        emissiveIntensity: 0.35,
      });
      band.position.set(0, 0.11, 0);
      this.hatGroup.add(brim, cone, band);
    } else if (hatId === 'viking') {
      const helm = this._makeAccMesh(new THREE.CylinderGeometry(0.33, 0.36, 0.28, 12), {
        color: '#94a3b8',
        metalness: 0.55,
        roughness: 0.3,
      });
      helm.position.set(0, 0.12, 0);
      const band = this._makeAccMesh(new THREE.BoxGeometry(0.62, 0.08, 0.62), {
        color: '#f59e0b',
        metalness: 0.4,
      });
      band.position.set(0, 0.02, 0);
      const leftHorn = this._makeAccMesh(new THREE.ConeGeometry(0.08, 0.42, 8), { color: '#fef3c7', roughness: 0.4 });
      leftHorn.position.set(-0.42, 0.24, 0);
      leftHorn.rotation.z = 0.72;
      const rightHorn = this._makeAccMesh(new THREE.ConeGeometry(0.08, 0.42, 8), { color: '#fef3c7', roughness: 0.4 });
      rightHorn.position.set(0.42, 0.24, 0);
      rightHorn.rotation.z = -0.72;
      this.hatGroup.add(helm, band, leftHorn, rightHorn);
    } else if (hatId === 'halo') {
      const ring = this._makeAccMesh(new THREE.TorusGeometry(0.34, 0.055, 10, 24), {
        color: '#fef08a',
        emissive: '#facc15',
        emissiveIntensity: 0.95,
        roughness: 0.2,
      });
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.26, 0);
      this.haloMesh = ring;
      this.hatGroup.add(ring);
    } else if (hatId === 'jetpack') {
      const plate = this._makeAccMesh(new THREE.BoxGeometry(0.56, 0.56, 0.12), {
        color: '#334155',
        metalness: 0.4,
        roughness: 0.35,
      });
      plate.position.set(0, 0, -0.04);
      const leftTank = this._makeAccMesh(new THREE.CylinderGeometry(0.11, 0.12, 0.62, 10), {
        color: '#e2e8f0',
        metalness: 0.5,
        roughness: 0.25,
      });
      leftTank.position.set(-0.18, 0, -0.14);
      const rightTank = this._makeAccMesh(new THREE.CylinderGeometry(0.11, 0.12, 0.62, 10), {
        color: '#e2e8f0',
        metalness: 0.5,
        roughness: 0.25,
      });
      rightTank.position.set(0.18, 0, -0.14);
      const leftGlow = this._makeAccMesh(new THREE.ConeGeometry(0.1, 0.2, 8), {
        color: '#f97316',
        emissive: '#fb923c',
        emissiveIntensity: 0.9,
      });
      leftGlow.rotation.x = Math.PI;
      leftGlow.position.set(-0.18, -0.36, -0.14);
      const rightGlow = this._makeAccMesh(new THREE.ConeGeometry(0.1, 0.2, 8), {
        color: '#f97316',
        emissive: '#fb923c',
        emissiveIntensity: 0.9,
      });
      rightGlow.rotation.x = Math.PI;
      rightGlow.position.set(0.18, -0.36, -0.14);
      this.backGearGroup.add(plate, leftTank, rightTank, leftGlow, rightGlow);
    } else if (hatId === 'crown') {
      const base = this._makeAccMesh(new THREE.CylinderGeometry(0.32, 0.3, 0.16, 8), {
        color: '#facc15',
        emissive: '#ca8a04',
        emissiveIntensity: 0.35,
        metalness: 0.6,
        roughness: 0.22,
      });
      base.position.set(0, 0.08, 0);
      this.hatGroup.add(base);

      const spikeCoords = [
        [0, 0.26],
        [0.24, 0.08],
        [-0.24, 0.08],
        [0.16, -0.22],
        [-0.16, -0.22],
      ];
      spikeCoords.forEach(([sx, sz], idx) => {
        const spike = this._makeAccMesh(new THREE.ConeGeometry(0.075, 0.22, 4), {
          color: '#fde047',
          emissive: '#eab308',
          emissiveIntensity: 0.4,
          metalness: 0.6,
          roughness: 0.2,
        });
        spike.position.set(sx, 0.24, sz);
        this.hatGroup.add(spike);

        if (idx === 0) {
          const gem = this._makeAccMesh(new THREE.BoxGeometry(0.1, 0.1, 0.08), {
            color: '#38bdf8',
            emissive: '#0ea5e9',
            emissiveIntensity: 0.85,
          });
          gem.position.set(0, 0.1, 0.3);
          this.hatGroup.add(gem);
        }
      });
    }
  }

  /**
   * Adds a crisp floating nameplate above the avatar head (for AI bots or player tag).
   */
  setNameplate(name, accentColor = '#38bdf8') {
    if (this.nameSprite) {
      this.root.remove(this.nameSprite);
      this.nameSprite.material.dispose();
      this.nameSprite = null;
    }

    const tex = this.textures.createSignTexture(name, '', 'rgba(15, 23, 42, 0.86)', accentColor);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(2.15, 0.66, 1);
    sprite.position.set(0, 2.75, 0);
    this.nameSprite = sprite;
    this.root.add(sprite);
  }

  setVisible(visible) {
    this.bodyGroup.visible = visible;
    if (this.nameSprite) {
      this.nameSprite.visible = visible;
    }
  }

  /**
   * Updates avatar transform, limb procedural animation & glowing trail particles.
   */
  update(dt, position, yaw, animInfo, particles = null) {
    this.root.position.copy(position);
    this.root.rotation.y = yaw;

    const state = animInfo?.state || 'idle';
    const speed = animInfo?.horizSpeed || 0;
    const isSprinting = Boolean(animInfo?.isSprinting);

    const rate = state === 'run' ? (isSprinting ? 13.5 : 10.2) : 4.2;
    this.animTime += dt * rate;

    // Reset dynamic body offsets smoothly toward rest pose
    let targetBodyY = 0;
    let targetBodyRotX = 0;
    let targetBodyRotY = 0;
    let targetHeadRotZ = 0;
    let targetLeftArmX = 0;
    let targetRightArmX = 0;
    let targetLeftArmZ = 0.08;
    let targetRightArmZ = -0.08;
    let targetLeftLegX = 0;
    let targetRightLegX = 0;

    if (state === 'idle') {
      const breath = Math.sin(this.animTime * 0.7);
      targetBodyY = breath * 0.03;
      targetLeftArmZ = 0.08 + breath * 0.03;
      targetRightArmZ = -0.08 - breath * 0.03;
    } else if (state === 'run') {
      const swing = Math.sin(this.animTime) * (isSprinting ? 1.05 : 0.78);
      targetLeftArmX = swing;
      targetRightArmX = -swing;
      targetLeftLegX = -swing * 1.08;
      targetRightLegX = swing * 1.08;
      targetBodyY = Math.abs(Math.cos(this.animTime)) * 0.08;
      targetBodyRotX = isSprinting ? 0.14 : 0.07;
    } else if (state === 'jump') {
      targetLeftArmX = -2.35;
      targetRightArmX = -2.35;
      targetLeftArmZ = 0.28;
      targetRightArmZ = -0.28;
      targetLeftLegX = 0.42;
      targetRightLegX = -0.35;
    } else if (state === 'fall') {
      const flail = Math.sin(this.animTime * 3.5) * 0.25;
      targetLeftArmX = -2.6 + flail;
      targetRightArmX = -2.6 - flail;
      targetLeftArmZ = 0.55;
      targetRightArmZ = -0.55;
      targetLeftLegX = -0.25;
      targetRightLegX = 0.25;
    } else if (state === 'climb') {
      const climbCycle = Math.sin(this.animTime * 2.4);
      targetLeftArmX = -1.6 + climbCycle * 0.85;
      targetRightArmX = -1.6 - climbCycle * 0.85;
      targetLeftLegX = -climbCycle * 0.65;
      targetRightLegX = climbCycle * 0.65;
    } else if (state === 'emote_wave') {
      targetRightArmX = -2.85;
      targetRightArmZ = -0.45 + Math.sin(this.animTime * 3.4) * 0.45;
      targetHeadRotZ = Math.sin(this.animTime * 1.8) * 0.14;
    } else if (state === 'emote_dance') {
      const groove = Math.sin(this.animTime * 2.5);
      targetBodyY = Math.abs(groove) * 0.16;
      targetBodyRotY = groove * 0.35;
      targetLeftArmX = -1.4 + groove * 0.8;
      targetRightArmX = -1.4 - groove * 0.8;
      targetLeftArmZ = 0.5;
      targetRightArmZ = -0.5;
      targetLeftLegX = groove * 0.45;
      targetRightLegX = -groove * 0.45;
    } else if (state === 'emote_cheer') {
      const hop = Math.abs(Math.sin(this.animTime * 2.8));
      targetBodyY = hop * 0.28;
      targetLeftArmX = -2.9;
      targetRightArmX = -2.9;
      targetLeftArmZ = 0.35 + hop * 0.25;
      targetRightArmZ = -0.35 - hop * 0.25;
    } else if (state === 'emote_flip') {
      targetBodyY = 0.38;
      targetBodyRotX = this.bodyGroup.rotation.x + dt * 9.5;
      targetLeftArmX = -1.2;
      targetRightArmX = -1.2;
      targetLeftLegX = 0.6;
      targetRightLegX = 0.6;
    }

    const lerp = Math.min(1, dt * 16);
    this.bodyGroup.position.y += (targetBodyY - this.bodyGroup.position.y) * lerp;
    if (state === 'emote_flip') {
      this.bodyGroup.rotation.x = targetBodyRotX;
    } else {
      this.bodyGroup.rotation.x += (targetBodyRotX - this.bodyGroup.rotation.x) * lerp;
    }
    this.bodyGroup.rotation.y += (targetBodyRotY - this.bodyGroup.rotation.y) * lerp;
    this.headGroup.rotation.z += (targetHeadRotZ - this.headGroup.rotation.z) * lerp;

    this.leftArmPivot.rotation.x += (targetLeftArmX - this.leftArmPivot.rotation.x) * lerp;
    this.rightArmPivot.rotation.x += (targetRightArmX - this.rightArmPivot.rotation.x) * lerp;
    this.leftArmPivot.rotation.z += (targetLeftArmZ - this.leftArmPivot.rotation.z) * lerp;
    this.rightArmPivot.rotation.z += (targetRightArmZ - this.rightArmPivot.rotation.z) * lerp;
    this.leftLegPivot.rotation.x += (targetLeftLegX - this.leftLegPivot.rotation.x) * lerp;
    this.rightLegPivot.rotation.x += (targetRightLegX - this.rightLegPivot.rotation.x) * lerp;

    // Floating Halo gentle bobbing
    if (this.haloMesh) {
      this.haloMesh.position.y = 0.26 + Math.sin(this.animTime * 0.8) * 0.04;
      this.haloMesh.rotation.z += dt * 1.4;
    }

    // Emit equipped glowing trail particles when moving or jumping
    if (particles && this.trailColors.length > 0 && (speed > 1.2 || state === 'jump' || state === 'fall')) {
      this.trailTimer += dt;
      if (this.trailTimer >= 0.045) {
        this.trailTimer = 0;
        const c = this.trailColors[Math.floor(Math.random() * this.trailColors.length)];
        particles.emitTrail(position, c);
      }
    }
  }

  dispose() {
    this._clearAccessories();
    if (this.nameSprite) {
      this.root.remove(this.nameSprite);
      this.nameSprite.material.dispose();
      this.nameSprite = null;
    }
    this.ownedGeometries.forEach((g) => g.dispose());
    this.ownedMaterials.forEach((m) => m.dispose());
    this.ownedGeometries = [];
    this.ownedMaterials = [];
  }
}
