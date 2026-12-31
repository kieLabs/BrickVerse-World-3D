import * as THREE from 'three';

/**
 * Procedural Canvas Texture & Shared Material Cache
 * 100% Runtime Generated — Zero External Image Assets
 */
export class ProceduralTextures {
  constructor() {
    this.baseTextures = new Map();
    this.materialCache = new Map();
    this.animatedTextures = [];
    this.dynamicTextures = [];
  }

  _createCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  /**
   * Returns a cached base texture by type.
   */
  getBaseTexture(type) {
    if (this.baseTextures.has(type)) {
      return this.baseTextures.get(type);
    }

    let canvas;
    let isAnimated = false;

    switch (type) {
      case 'stud':
        canvas = this._drawStudCanvas();
        break;
      case 'lava':
        canvas = this._drawLavaCanvas();
        isAnimated = true;
        break;
      case 'neon':
        canvas = this._drawNeonCanvas();
        break;
      case 'checker':
        canvas = this._drawCheckerCanvas();
        break;
      case 'wood':
        canvas = this._drawWoodCanvas();
        break;
      case 'ice':
        canvas = this._drawIceCanvas();
        break;
      case 'glass':
        canvas = this._drawGlassCanvas();
        break;
      case 'conveyor':
        canvas = this._drawConveyorCanvas();
        isAnimated = true;
        break;
      case 'grass-top':
        canvas = this._drawGrassTopCanvas();
        break;
      default:
        canvas = this._drawStudCanvas();
        break;
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;

    this.baseTextures.set(type, texture);
    if (isAnimated) {
      this.animatedTextures.push({ type, texture });
    }
    return texture;
  }

  /**
   * Classic glossy interlocking plastic brick studs (tintable neutral base)
   */
  _drawStudCanvas() {
    const size = 128;
    const canvas = this._createCanvas(size, size);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, size, size);

    // Subtle tile seam border
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, size - 3, size - 3);

    // 2x2 raised circular studs
    const centers = [
      [32, 32],
      [96, 32],
      [32, 96],
      [96, 96],
    ];

    centers.forEach(([cx, cy]) => {
      // Drop shadow
      ctx.beginPath();
      ctx.arc(cx + 2, cy + 3, 18, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
      ctx.fill();

      // Stud rim
      const grad = ctx.createRadialGradient(cx - 5, cy - 5, 3, cx, cy, 18);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.65, '#e2e8f0');
      grad.addColorStop(1, '#cbd5e1');

      ctx.beginPath();
      ctx.arc(cx, cy, 17, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Inner bevel highlight
      ctx.beginPath();
      ctx.arc(cx, cy, 13.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    return canvas;
  }

  /**
   * Bright sculpted plaza grass with subtle stud dots
   */
  _drawGrassTopCanvas() {
    const size = 128;
    const canvas = this._createCanvas(size, size);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, size, size);

    // Soft organic blades
    for (let i = 0; i < 90; i++) {
      const x = (i * 37) % size;
      const y = (i * 53) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(x, y, 4, 10);
    }

    // Light grid lines
    ctx.strokeStyle = 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);

    return canvas;
  }

  /**
   * Glowing molten magma lava texture
   */
  _drawLavaCanvas() {
    const size = 256;
    const canvas = this._createCanvas(size, size);
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, size, size);
    bg.addColorStop(0, '#dc2626');
    bg.addColorStop(0.5, '#ea580c');
    bg.addColorStop(1, '#b91c1c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Glowing magma veins
    for (let i = 0; i < 24; i++) {
      const x = ((i * 73) % size);
      const y = ((i * 41) % size);
      const r = 18 + (i % 5) * 9;
      const rad = ctx.createRadialGradient(x, y, 2, x, y, r);
      rad.addColorStop(0, '#fef08a');
      rad.addColorStop(0.45, '#facc15');
      rad.addColorStop(0.8, 'rgba(249, 115, 22, 0.5)');
      rad.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = rad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dark cooled crust patches
    ctx.fillStyle = 'rgba(69, 10, 10, 0.35)';
    for (let i = 0; i < 14; i++) {
      const x = (i * 59 + 19) % size;
      const y = (i * 83 + 11) % size;
      ctx.beginPath();
      ctx.ellipse(x, y, 16, 8, (i % 4) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }

    return canvas;
  }

  /**
   * High-contrast sci-fi neon grid
   */
  _drawNeonCanvas() {
    const size = 128;
    const canvas = this._createCanvas(size, size);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#d1d5db';
    ctx.fillRect(0, 0, size, size);

    // Inner dark panel
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(10, 10, size - 20, size - 20);

    // Bright glowing border
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, size - 12, size - 12);

    // Cross grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(size / 2, 10);
    ctx.lineTo(size / 2, size - 10);
    ctx.moveTo(10, size / 2);
    ctx.lineTo(size - 10, size / 2);
    ctx.stroke();

    return canvas;
  }

  /**
   * Classic finish-line & checkpoint checkerboard
   */
  _drawCheckerCanvas() {
    const size = 128;
    const canvas = this._createCanvas(size, size);
    const ctx = canvas.getContext('2d');
    const step = 32;

    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const isLight = ((x / step) + (y / step)) % 2 === 0;
        ctx.fillStyle = isLight ? '#ffffff' : '#1e293b';
        ctx.fillRect(x, y, step, step);
      }
    }

    return canvas;
  }

  /**
   * Stylized plank wood grain (tintable)
   */
  _drawWoodCanvas() {
    const size = 128;
    const canvas = this._createCanvas(size, size);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, size, size);

    const plankH = 32;
    for (let p = 0; p < 4; p++) {
      const y = p * plankH;
      ctx.fillStyle = p % 2 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, y, size, plankH);

      // Wood grain streaks
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
      ctx.lineWidth = 2;
      for (let g = 0; g < 3; g++) {
        ctx.beginPath();
        ctx.moveTo(0, y + 7 + g * 8);
        ctx.bezierCurveTo(42, y + 4 + g * 8, 86, y + 11 + g * 8, size, y + 7 + g * 8);
        ctx.stroke();
      }

      // Plank divider
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }

    return canvas;
  }

  /**
   * Frosted crystalline ice surface (tintable)
   */
  _drawIceCanvas() {
    const size = 128;
    const canvas = this._createCanvas(size, size);
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, '#e0f2fe');
    grad.addColorStop(1, '#bae6fd');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Glossy diagonal ice sheen streaks
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-10, 40);
    ctx.lineTo(50, -10);
    ctx.moveTo(30, 138);
    ctx.lineTo(138, 30);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(14, 165, 233, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, size - 4, size - 4);

    return canvas;
  }

  /**
   * Translucent beveled crystal glass panel
   */
  _drawGlassCanvas() {
    const size = 128;
    const canvas = this._createCanvas(size, size);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, size - 8, size - 8);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.moveTo(16, 16);
    ctx.lineTo(64, 16);
    ctx.lineTo(16, 64);
    ctx.closePath();
    ctx.fill();

    return canvas;
  }

  /**
   * Directional conveyor belt chevrons
   */
  _drawConveyorCanvas() {
    const size = 128;
    const canvas = this._createCanvas(size, size);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, size, size);

    // Side safety rails
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 10, size);
    ctx.fillRect(size - 10, 0, 10, size);

    // Repeating glowing chevrons pointing along -V (forward)
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let y = 32; y <= 96; y += 64) {
      ctx.beginPath();
      ctx.moveTo(26, y + 18);
      ctx.lineTo(size / 2, y - 16);
      ctx.lineTo(size - 26, y + 18);
      ctx.stroke();
    }

    return canvas;
  }

  /**
   * Returns a cached MeshStandardMaterial with proper UV repeat for block dimensions.
   */
  createBlockMaterial(textureType = 'stud', colorHex = '#38bdf8', repeatX = 1, repeatY = 1, extra = {}) {
    const rx = Math.max(1, Math.round(repeatX * 2) / 2);
    const ry = Math.max(1, Math.round(repeatY * 2) / 2);
    const key = `${textureType}_${colorHex}_${rx}_${ry}_${extra.opacity ?? 1}_${extra.emissive ?? ''}`;

    if (this.materialCache.has(key)) {
      return this.materialCache.get(key);
    }

    const baseTex = this.getBaseTexture(textureType);
    let tex = baseTex;

    // Clone only when custom UV repeat is needed (shares underlying image source)
    if (rx !== 1 || ry !== 1) {
      tex = baseTex.clone();
      tex.repeat.set(rx, ry);
      tex.needsUpdate = true;
      this.dynamicTextures.push(tex);
      if (textureType === 'lava' || textureType === 'conveyor') {
        this.animatedTextures.push({ type: textureType, texture: tex });
      }
    }

    const matOptions = {
      map: tex,
      color: textureType === 'lava' || textureType === 'conveyor' ? 0xffffff : new THREE.Color(colorHex),
      roughness: 0.42,
      metalness: 0.06,
    };

    if (textureType === 'lava') {
      matOptions.emissive = new THREE.Color('#ea580c');
      matOptions.emissiveIntensity = 0.75;
      matOptions.roughness = 0.35;
    } else if (textureType === 'neon') {
      matOptions.emissive = new THREE.Color(colorHex);
      matOptions.emissiveIntensity = 0.55;
      matOptions.roughness = 0.25;
    } else if (textureType === 'ice') {
      matOptions.roughness = 0.12;
      matOptions.metalness = 0.15;
    } else if (textureType === 'glass') {
      matOptions.transparent = true;
      matOptions.opacity = extra.opacity ?? 0.52;
      matOptions.roughness = 0.1;
      matOptions.metalness = 0.1;
    }

    if (extra.transparent) {
      matOptions.transparent = true;
      matOptions.opacity = extra.opacity ?? 0.8;
    }
    if (extra.emissive) {
      matOptions.emissive = new THREE.Color(extra.emissive);
      matOptions.emissiveIntensity = extra.emissiveIntensity ?? 0.45;
    }

    const material = new THREE.MeshStandardMaterial(matOptions);
    this.materialCache.set(key, material);
    return material;
  }

  /**
   * Generates a cheerful blocky character face texture
   */
  createAvatarFaceTexture(headColor = '#fde047', mood = 'happy') {
    const key = `face_${headColor}_${mood}`;
    if (this.baseTextures.has(key)) {
      return this.baseTextures.get(key);
    }

    const size = 128;
    const canvas = this._createCanvas(size, size);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = headColor;
    ctx.fillRect(0, 0, size, size);

    // Subtle cheek blush
    ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
    ctx.beginPath();
    ctx.ellipse(28, 72, 11, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(100, 72, 11, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(42, 52, 8, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(86, 52, 8, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(39, 48, 3, 0, Math.PI * 2);
    ctx.arc(83, 48, 3, 0, Math.PI * 2);
    ctx.fill();

    // Smile
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'cool') {
      ctx.moveTo(46, 84);
      ctx.quadraticCurveTo(66, 94, 86, 80);
    } else {
      ctx.arc(64, 72, 22, 0.18 * Math.PI, 0.82 * Math.PI);
    }
    ctx.stroke();

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    this.baseTextures.set(key, texture);
    return texture;
  }

  /**
   * Generates a crisp floating 3D sign or player nameplate sprite texture
   */
  createSignTexture(title, subtitle = '', bgColor = '#0f172a', accentColor = '#38bdf8') {
    const canvas = this._createCanvas(512, 160);
    const ctx = canvas.getContext('2d');

    // Rounded background pill
    const r = 28;
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(8, 8, 496, 144, r);
    ctx.fill();

    ctx.lineWidth = 8;
    ctx.strokeStyle = accentColor;
    ctx.stroke();

    // Title
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 46px system-ui, sans-serif';
    ctx.fillText(title, 256, subtitle ? 62 : 80);

    if (subtitle) {
      ctx.fillStyle = accentColor;
      ctx.font = 'bold 28px system-ui, sans-serif';
      ctx.fillText(subtitle, 256, 114);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    this.dynamicTextures.push(texture);
    return texture;
  }

  /**
   * Generates a smooth vertical sky gradient texture for sky domes
   */
  createSkyTexture(topHex, bottomHex, addStars = false) {
    const canvas = this._createCanvas(256, 512);
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, topHex);
    grad.addColorStop(0.62, bottomHex);
    grad.addColorStop(1, bottomHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    if (addStars) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (let i = 0; i < 85; i++) {
        const x = (i * 79) % 256;
        const y = (i * 43) % 260;
        const s = (i % 3) + 1;
        ctx.fillRect(x, y, s, s);
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    this.dynamicTextures.push(texture);
    return texture;
  }

  /**
   * Scrolls UV offsets on animated lava & conveyor textures every frame
   */
  update(dt) {
    for (let i = 0; i < this.animatedTextures.length; i++) {
      const entry = this.animatedTextures[i];
      if (entry.type === 'lava') {
        entry.texture.offset.x = (entry.texture.offset.x + dt * 0.08) % 1;
        entry.texture.offset.y = (entry.texture.offset.y + dt * 0.05) % 1;
      } else if (entry.type === 'conveyor') {
        entry.texture.offset.y = (entry.texture.offset.y - dt * 1.15) % 1;
      }
    }
  }

  /**
   * Cleans up all cached GPU textures & materials on unmount
   */
  dispose() {
    this.materialCache.forEach((mat) => mat.dispose());
    this.materialCache.clear();

    this.baseTextures.forEach((tex) => tex.dispose());
    this.baseTextures.clear();

    this.dynamicTextures.forEach((tex) => tex.dispose());
    this.dynamicTextures = [];
    this.animatedTextures = [];
  }
}
