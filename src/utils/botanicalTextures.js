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
 * Generates coupled albedo, tangent-space normal, and roughness maps
 * for realistic fine-art botanical surfaces.
 */
export function getBotanicalTextureSet(preset, size = 512) {
  const cacheKey = `${preset}-${size}`;
  if (textureCache.has(cacheKey)) {
    return textureCache.get(cacheKey);
  }

  const presets = {
    'wine-rose': {
      baseHex: '#0b0306',
      midHex: '#4f1323',
      tipHex: '#681D30',
      rimHex: '#250811',
      veinHex: '#18050b',
      veinStrength: 0.42,
      veinFreq: 18,
      velvetBaseRough: 0.78,
      veinRough: 0.52,
      normalScale: 2.3,
      speckle: 0.0,
    },
    'calla-spathe': {
      baseHex: '#070306',
      midHex: '#330c18',
      tipHex: '#4e1629',
      rimHex: '#1a060d',
      veinHex: '#1c060e',
      veinStrength: 0.28,
      veinFreq: 26,
      velvetBaseRough: 0.46,
      veinRough: 0.34,
      normalScale: 1.5,
      speckle: 0.0,
      parallelVeins: true,
    },
    'iris-standard': {
      baseHex: '#120813',
      midHex: '#382333',
      tipHex: '#4a2b42',
      rimHex: '#1a0d19',
      veinHex: '#0c040b',
      veinStrength: 0.58,
      veinFreq: 16,
      velvetBaseRough: 0.82,
      veinRough: 0.56,
      normalScale: 2.5,
      speckle: 0.0,
    },
    'iris-fall': {
      baseHex: '#080308',
      midHex: '#261423',
      tipHex: '#382333',
      rimHex: '#0d060c',
      veinHex: '#050205',
      veinStrength: 0.65,
      veinFreq: 15,
      velvetBaseRough: 0.86,
      veinRough: 0.58,
      normalScale: 2.7,
      speckle: 0.0,
      throatReticulation: true,
    },
    'lily-burgundy': {
      baseHex: '#150409',
      midHex: '#521526',
      tipHex: '#681D30',
      rimHex: '#7c3448',
      veinHex: '#250710',
      veinStrength: 0.48,
      veinFreq: 14,
      velvetBaseRough: 0.62,
      veinRough: 0.42,
      normalScale: 2.4,
      speckle: 0.65,
      parallelVeins: true,
    },
    'foliage-dark': {
      baseHex: '#070b08',
      midHex: '#121b14',
      tipHex: '#1b1619',
      rimHex: '#0d0c0e',
      veinHex: '#060807',
      veinStrength: 0.45,
      veinFreq: 20,
      velvetBaseRough: 0.42,
      veinRough: 0.28,
      normalScale: 1.8,
      speckle: 0.0,
      parallelVeins: true,
    },
  };

  const cfg = presets[preset] || presets['wine-rose'];
  const baseRgb = hexToRgb(cfg.baseHex);
  const midRgb = hexToRgb(cfg.midHex);
  const tipRgb = hexToRgb(cfg.tipHex);
  const rimRgb = hexToRgb(cfg.rimHex);
  const veinRgb = hexToRgb(cfg.veinHex);
  const throatAccent = hexToRgb('#594338');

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
    // v = 0 at base, 1 at tip
    const v = 1 - y / (size - 1);
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const cx = u - 0.5;

      // Radiating or parallel botanical venation
      const warp = fbm2D(u * 4.5 + 1.3, v * 4.5 + 2.1, 3) * 0.065;
      let veinSignal = 0;

      if (cfg.parallelVeins) {
        const fan = cx / (0.35 + v * 0.75);
        const primary = Math.pow(
          Math.abs(Math.cos((fan + warp) * Math.PI * cfg.veinFreq)),
          10
        );
        const midrib = Math.exp(-Math.pow(cx * 18, 2));
        veinSignal = clamp(primary * 0.75 + midrib * 0.85, 0, 1);
      } else {
        const angle = Math.atan2(cx, v + 0.14);
        const primary = Math.pow(
          Math.abs(Math.cos((angle + warp) * cfg.veinFreq)),
          9
        );
        const secondary = Math.pow(
          Math.abs(Math.cos((angle * 1.9 - v * 2.4 + warp) * cfg.veinFreq * 0.65)),
          14
        );
        const midrib = Math.exp(-Math.pow(cx * 14, 2)) * (1 - v * 0.65);
        veinSignal = clamp(primary * 0.7 + secondary * 0.45 + midrib * 0.75, 0, 1);
      }

      // Fine epidermal cellular texture
      const microCell = fbm2D(u * 38, v * 38, 2) * 0.5 + 0.5;
      const macroMottle = fbm2D(u * 6 + 7.2, v * 6 + 3.4, 3) * 0.5 + 0.5;

      // Color gradient from deep shadow throat -> rich mid -> tip -> subtle edge darkening
      let col = mixRgb(baseRgb, midRgb, smoothstep(0.05, 0.52, v + (macroMottle - 0.5) * 0.16));
      col = mixRgb(col, tipRgb, smoothstep(0.45, 0.92, v));

      const edgeDist = Math.abs(cx) * 2;
      const rimMask = smoothstep(0.68, 1.0, edgeDist) * smoothstep(0.15, 0.7, v);
      col = mixRgb(col, rimRgb, rimMask * 0.65);

      // Apply vein pigment
      col = mixRgb(col, veinRgb, veinSignal * cfg.veinStrength);

      // Optional lily papillae speckles near lower/mid throat
      let papillaBump = 0;
      if (cfg.speckle > 0 && v > 0.08 && v < 0.68 && Math.abs(cx) < 0.36) {
        const spotNoise = fbm2D(u * 52 + 12.1, v * 52 + 4.7, 2);
        const mask = smoothstep(0.38, 0.58, spotNoise) * (1 - smoothstep(0.35, 0.68, v)) * cfg.speckle;
        if (mask > 0.05) {
          col = mixRgb(col, [16, 3, 7], mask * 0.9);
          papillaBump = mask * 0.55;
        }
      }

      // Optional iris fall throat reticulation
      if (cfg.throatReticulation && v < 0.42 && Math.abs(cx) < 0.32) {
        const throatFade = (1 - smoothstep(0.08, 0.42, v)) * (1 - smoothstep(0.08, 0.32, Math.abs(cx)));
        const ret = smoothstep(0.25, 0.65, veinSignal) * throatFade;
        col = mixRgb(col, throatAccent, ret * 0.42);
      }

      // Subtle cellular luminance variation
      const cellShade = 0.92 + microCell * 0.14;
      const idx = (y * size + x) * 4;
      aImg.data[idx] = clamp(Math.round(col[0] * cellShade), 0, 255);
      aImg.data[idx + 1] = clamp(Math.round(col[1] * cellShade), 0, 255);
      aImg.data[idx + 2] = clamp(Math.round(col[2] * cellShade), 0, 255);
      aImg.data[idx + 3] = 255;

      // Roughness value (velvet interior vs slightly glossier veins & edges)
      const rough =
        cfg.velvetBaseRough * (1 - veinSignal * 0.35) +
        cfg.veinRough * (veinSignal * 0.35) -
        rimMask * 0.08 +
        (microCell - 0.5) * 0.08;
      const rByte = clamp(Math.round(rough * 255), 25, 250);
      rImg.data[idx] = rByte;
      rImg.data[idx + 1] = rByte;
      rImg.data[idx + 2] = rByte;
      rImg.data[idx + 3] = 255;

      // Height field for tangent-space normal map
      heightField[y * size + x] = veinSignal * 0.55 + microCell * 0.25 + papillaBump;
    }
  }

  // Compute tangent-space normal map via Sobel/central difference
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
