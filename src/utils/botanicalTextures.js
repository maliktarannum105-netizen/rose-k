import * as THREE from 'three';
import { fbm2D, clamp, smoothstep } from './noise.js';

const textureCache = new Map();

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixRgb(c1, c2, t) {
  const k = clamp(t, 0, 1);
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * k),
    Math.round(c1[1] + (c2[1] - c1[1]) * k),
    Math.round(c1[2] + (c2[2] - c1[2]) * k),
  ];
}

/**
 * Generates high-resolution coupled albedo, tangent-space normal, and roughness maps
 * for museum-grade Dutch-master / fine-art botanical surfaces.
 */
export function getBotanicalTextureSet(preset, size = 384) {
  const cacheKey = `${preset}-${size}`;
  if (textureCache.has(cacheKey)) {
    return textureCache.get(cacheKey);
  }

  const presets = {
    'wine-rose': {
      // Antique dusty mauve-rose (front hero rose in reference)
      baseHex: '#4f1e28',
      midHex: '#a35d66',
      tipHex: '#cc8f94',
      rimHex: '#87434d',
      highlightHex: '#e3b8ba',
      veinHex: '#6b2f3a',
      veinStrength: 0.28,
      veinFreq: 24,
      velvetBaseRough: 0.78,
      veinRough: 0.56,
      normalScale: 2.1,
      speckle: 0.0,
      throatOcclusion: 0.42,
    },
    'dusty-blush-rose': {
      // Soft antique dusty blush-pink (upper hero rose in reference)
      baseHex: '#783c44',
      midHex: '#c7898c',
      tipHex: '#e3b7b5',
      rimHex: '#ab686d',
      highlightHex: '#f2d5d0',
      veinHex: '#945259',
      veinStrength: 0.24,
      veinFreq: 24,
      velvetBaseRough: 0.76,
      veinRough: 0.54,
      normalScale: 1.9,
      speckle: 0.0,
      throatOcclusion: 0.36,
    },
    'lily-ivory': {
      // Creamy blush-ivory Oriental lily with warm rosy-amber throat
      baseHex: '#b88484',
      midHex: '#e8d7d1',
      tipHex: '#f7f0ec',
      rimHex: '#d9c2bc',
      highlightHex: '#fffaf7',
      veinHex: '#c9a6a0',
      midribHex: '#d4b29c',
      veinStrength: 0.22,
      veinFreq: 18,
      velvetBaseRough: 0.62,
      veinRough: 0.46,
      normalScale: 2.0,
      speckle: 0.72,
      speckleRgb: [158, 92, 84],
      parallelVeins: true,
      throatOcclusion: 0.28,
    },
    'lily-plum': {
      // Moody antique aubergine-burgundy Oriental lily (top-right hero in reference)
      baseHex: '#260b17',
      midHex: '#591e38',
      tipHex: '#752d4c',
      rimHex: '#45152a',
      highlightHex: '#96496b',
      veinHex: '#330f20',
      midribHex: '#823b5a',
      veinStrength: 0.36,
      veinFreq: 18,
      velvetBaseRough: 0.58,
      veinRough: 0.4,
      normalScale: 2.3,
      speckle: 0.62,
      speckleRgb: [46, 12, 28],
      parallelVeins: true,
      throatOcclusion: 0.48,
    },
    'lily-burgundy': {
      // Deep wine-burgundy Oriental lily (lower-left hero in reference)
      baseHex: '#2b0b18',
      midHex: '#63203b',
      tipHex: '#80304f',
      rimHex: '#4d162c',
      highlightHex: '#a34d6e',
      veinHex: '#380f20',
      midribHex: '#8c3d5d',
      veinStrength: 0.36,
      veinFreq: 18,
      velvetBaseRough: 0.58,
      veinRough: 0.42,
      normalScale: 2.3,
      speckle: 0.62,
      speckleRgb: [52, 13, 30],
      parallelVeins: true,
      throatOcclusion: 0.46,
    },
    'lily-wine': {
      // Rich moody wine-plum Oriental lily (rear 360° hero)
      baseHex: '#2e0c1a',
      midHex: '#69223e',
      tipHex: '#873353',
      rimHex: '#52182f',
      highlightHex: '#a65072',
      veinHex: '#3d1022',
      midribHex: '#914262',
      veinStrength: 0.34,
      veinFreq: 18,
      velvetBaseRough: 0.58,
      veinRough: 0.42,
      normalScale: 2.2,
      speckle: 0.58,
      speckleRgb: [56, 14, 32],
      parallelVeins: true,
      throatOcclusion: 0.45,
    },
    'lily-crimson': {
      baseHex: '#330c18',
      midHex: '#701d35',
      tipHex: '#8f2c48',
      rimHex: '#571528',
      highlightHex: '#b04865',
      veinHex: '#42101f',
      midribHex: '#963a55',
      veinStrength: 0.34,
      veinFreq: 18,
      velvetBaseRough: 0.58,
      veinRough: 0.42,
      normalScale: 2.2,
      speckle: 0.55,
      speckleRgb: [60, 14, 28],
      parallelVeins: true,
      throatOcclusion: 0.45,
    },
    'foliage-dark': {
      // Muted Dutch-master olive-sage botanical foliage
      baseHex: '#151e11',
      midHex: '#2c3d21',
      tipHex: '#405430',
      rimHex: '#202e18',
      veinHex: '#11190e',
      midribHex: '#4a5e36',
      veinStrength: 0.4,
      veinFreq: 22,
      velvetBaseRough: 0.52,
      veinRough: 0.36,
      normalScale: 2.0,
      speckle: 0.0,
      parallelVeins: true,
      throatOcclusion: 0.32,
    },
    'violet-floret': {
      // Moody dusty twilight indigo-violet hydrangea florets
      baseHex: '#2b2745',
      midHex: '#4f4973',
      tipHex: '#6c6694',
      rimHex: '#3d375c',
      highlightHex: '#8882b3',
      veinHex: '#332e50',
      veinStrength: 0.3,
      veinFreq: 16,
      velvetBaseRough: 0.74,
      veinRough: 0.55,
      normalScale: 1.7,
      speckle: 0.0,
      throatOcclusion: 0.45,
    },
    'silk-ribbon': {
      // Woven antique mauve-plum silk ribbon
      baseHex: '#4a2132',
      midHex: '#693248',
      tipHex: '#7d3e57',
      rimHex: '#3d1a29',
      highlightHex: '#995872',
      veinHex: '#57283b',
      veinStrength: 0.18,
      veinFreq: 48,
      velvetBaseRough: 0.52,
      veinRough: 0.38,
      normalScale: 1.2,
      speckle: 0.0,
      parallelVeins: true,
      throatOcclusion: 0.1,
    },
  };

  const cfg = presets[preset] || presets['wine-rose'];
  const baseRgb = hexToRgb(cfg.baseHex);
  const midRgb = hexToRgb(cfg.midHex);
  const tipRgb = hexToRgb(cfg.tipHex);
  const rimRgb = hexToRgb(cfg.rimHex);
  const highlightRgb = cfg.highlightHex ? hexToRgb(cfg.highlightHex) : tipRgb;
  const veinRgb = hexToRgb(cfg.veinHex);
  const midribRgb = cfg.midribHex ? hexToRgb(cfg.midribHex) : highlightRgb;

  const albedoCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const normalCanvas = document.createElement('canvas');
  albedoCanvas.width = roughCanvas.width = normalCanvas.width = size;
  albedoCanvas.height = roughCanvas.height = normalCanvas.height = size;

  const aCtx = albedoCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const nCtx = normalCanvas.getContext('2d');

  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const nImg = nCtx.createImageData(size, size);

  const heightField = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    // v = 0 at petal base, 1 at petal tip
    const v = 1 - y / (size - 1);
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const cx = u - 0.5;

      // Multi-scale organic warp & botanical venation
      const warp = fbm2D(u * 4.2 + 1.3, v * 4.2 + 2.1, 2) * 0.048;
      let veinSignal = 0;
      let midribSignal = 0;

      if (cfg.parallelVeins) {
        const fan = cx / (0.34 + v * 0.72);
        const primary = Math.pow(Math.abs(Math.cos((fan + warp) * Math.PI * cfg.veinFreq)), 11);
        const fine = Math.pow(Math.abs(Math.cos((fan * 2.1 + warp * 1.4) * Math.PI * cfg.veinFreq)), 14);
        midribSignal = Math.exp(-Math.pow(cx * 22, 2)) * (1 - v * 0.25);
        veinSignal = clamp(primary * 0.68 + fine * 0.35 + midribSignal * 0.75, 0, 1);
      } else {
        const angle = Math.atan2(cx, v + 0.14);
        const primary = Math.pow(Math.abs(Math.cos((angle + warp) * cfg.veinFreq)), 10);
        const secondary = Math.pow(
          Math.abs(Math.cos((angle * 1.85 - v * 2.2 + warp) * cfg.veinFreq * 0.7)),
          14
        );
        midribSignal = Math.exp(-Math.pow(cx * 16, 2)) * (1 - v * 0.65);
        veinSignal = clamp(primary * 0.65 + secondary * 0.42 + midribSignal * 0.7, 0, 1);
      }

      // Fine epidermal velvet micro-cell & painterly macro pigment mottling
      const microCell = fbm2D(u * 56, v * 56, 1) * 0.5 + 0.5;
      const silkGrain = fbm2D(u * 18 + 3.1, v * 90 + 1.7, 1) * 0.5 + 0.5;
      const macroMottle = fbm2D(u * 5.2 + 7.2, v * 5.2 + 3.4, 2) * 0.5 + 0.5;

      // Natural painterly pigment gradient: deep throat -> saturated mid -> soft luminous tip
      let col = mixRgb(baseRgb, midRgb, smoothstep(0.04, 0.46, v + (macroMottle - 0.5) * 0.18));
      col = mixRgb(col, tipRgb, smoothstep(0.42, 0.9, v + (macroMottle - 0.5) * 0.12));

      // Subtle darker margin shading + luminous inner-edge roll
      const edgeDist = Math.abs(cx) * 2;
      const rimMask = smoothstep(0.72, 1.0, edgeDist) * smoothstep(0.15, 0.75, v);
      col = mixRgb(col, rimRgb, rimMask * 0.48);

      if (cfg.highlightHex) {
        const hiMask = smoothstep(0.55, 0.98, v) * smoothstep(0.4, 0.94, edgeDist);
        col = mixRgb(col, highlightRgb, hiMask * 0.32);
      }

      // Subtle central midrib ridge color shift (characteristic of Oriental lilies & leaves)
      if (cfg.midribHex && midribSignal > 0.1) {
        col = mixRgb(col, midribRgb, midribSignal * 0.28 * smoothstep(0.08, 0.65, v));
      }

      // Apply vein pigment
      col = mixRgb(col, veinRgb, veinSignal * cfg.veinStrength);

      // Fine delicate Oriental lily throat papillae / freckles (tiny sharp natural speckles, not blobs)
      let papillaBump = 0;
      if (cfg.speckle > 0 && v > 0.06 && v < 0.62 && Math.abs(cx) < 0.34) {
        const fineSpot = fbm2D(u * 96 + 12.1, v * 96 + 4.7, 1);
        const secondarySpot = fbm2D(u * 145 + 4.3, v * 145 + 9.2, 1);
        const throatMask = (1 - smoothstep(0.28, 0.62, v)) * (1 - smoothstep(0.12, 0.34, Math.abs(cx)));
        const mask =
          (smoothstep(0.48, 0.64, fineSpot) * 0.8 + smoothstep(0.52, 0.68, secondarySpot) * 0.6) *
          throatMask *
          cfg.speckle;
        if (mask > 0.04) {
          col = mixRgb(col, cfg.speckleRgb || [64, 16, 36], clamp(mask * 0.88, 0, 0.9));
          papillaBump = clamp(mask * 0.65, 0, 0.7);
        }
      }

      // Soft baked throat ambient occlusion for lush 3D sculptural depth
      const ao = 1 - (1 - smoothstep(0.0, 0.28, v)) * (cfg.throatOcclusion || 0.35);

      // Subtle velvet cellular variation
      const cellShade = (0.93 + microCell * 0.09 + (silkGrain - 0.5) * 0.05) * ao;
      const idx = (y * size + x) * 4;
      aImg.data[idx] = clamp(Math.round(col[0] * cellShade), 0, 255);
      aImg.data[idx + 1] = clamp(Math.round(col[1] * cellShade), 0, 255);
      aImg.data[idx + 2] = clamp(Math.round(col[2] * cellShade), 0, 255);
      aImg.data[idx + 3] = 255;

      // Physically grounded roughness: velvety matte base with satin-soft ridges (no plastic glare)
      const rough =
        cfg.velvetBaseRough * (1 - veinSignal * 0.28) +
        cfg.veinRough * (veinSignal * 0.28) -
        midribSignal * 0.06 +
        (microCell - 0.5) * 0.07;
      const rByte = clamp(Math.round(rough * 255), 55, 245);
      rImg.data[idx] = rByte;
      rImg.data[idx + 1] = rByte;
      rImg.data[idx + 2] = rByte;
      rImg.data[idx + 3] = 255;

      // Multi-detail height field for tangent-space normal map
      heightField[y * size + x] =
        veinSignal * 0.48 + midribSignal * 0.35 + microCell * 0.16 + silkGrain * 0.1 + papillaBump;
    }
  }

  // Compute tangent-space normal map via central difference
  const str = cfg.normalScale;
  for (let y = 0; y < size; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(size - 1, y + 1);
    for (let x = 0; x < size; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(size - 1, x + 1);

      const dx = (heightField[y * size + xp] - heightField[y * size + xm]) * str;
      const dy = (heightField[yp * size + x] - heightField[ym * size + x]) * str;

      let nx = -dx;
      let ny = dy;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * size + x) * 4;
      nImg.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  nCtx.putImageData(nImg, 0, 0);

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.ClampToEdgeWrapping;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = normalMap.wrapT = THREE.ClampToEdgeWrapping;

  const result = { map, roughnessMap, normalMap };
  textureCache.set(cacheKey, result);
  return result;
}
