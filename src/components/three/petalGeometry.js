import * as THREE from 'three';
import { fbm2D, smoothstep } from '../../utils/noise.js';

/**
 * Helper to build an indexed BufferGeometry from a parametric (u, v) -> [x, y, z] evaluator
 * and return both the geometry and an accurate surface+normal sampler for dewdrop placement.
 */
function buildParametricSurface(uSegs, vSegs, evaluatePoint) {
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const idx = iv * cols + iu;
      const [x, y, z] = evaluatePoint(u, v);
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const sampleSurface = (u, v) => {
    const eps = 0.004;
    const p = new THREE.Vector3(...evaluatePoint(u, v));
    const pu = new THREE.Vector3(...evaluatePoint(Math.min(1, u + eps), v));
    const pv = new THREE.Vector3(...evaluatePoint(u, Math.min(1, v + eps)));
    const du = pu.sub(p);
    const dv = pv.sub(p);
    const normal = new THREE.Vector3().crossVectors(du, dv).normalize();
    if (normal.lengthSq() < 0.0001) normal.set(0, 1, 0);
    return { position: p, normal };
  };

  return { geometry, sampleSurface };
}

/**
 * Rose petal: cupped obovate profile with claw base, ruffled edge, and outward-curled rim.
 */
export function createRosePetalGeometry({
  width = 0.56,
  height = 0.72,
  cupDepth = 0.22,
  curlOut = 0.18,
  ruffle = 0.025,
  seed = 1.0,
  uSegs = 26,
  vSegs = 30,
} = {}) {
  const evalFn = (u, v) => {
    const s = (u - 0.5) * 2; // -1..1
    // Narrow base claw swelling to wide upper lobe, slight organic notch near tip
    const baseTaper = 0.16 + 0.84 * Math.pow(Math.sin(Math.min(1, v * 0.92 + 0.08) * Math.PI * 0.58), 0.65);
    const tipRound = 1 - Math.pow(smoothstep(0.76, 1.0, v), 1.8) * 0.48;
    const heartNotch = 1 - Math.exp(-Math.pow(s * 5.2, 2)) * smoothstep(0.86, 1.0, v) * 0.055;
    const halfW = width * 0.5 * baseTaper * tipRound;

    const x = s * halfW;
    // Cupped bowl across width, peaking in mid-petal
    const cupFactor = Math.sin(v * Math.PI * 0.88);
    const cupZ = (1 - s * s) * cupDepth * cupFactor;
    // Outward recurve at top lip (+Z away from rose heart)
    const curlFactor = Math.pow(smoothstep(0.56, 1.0, v), 2.0);
    const curlZ = curlOut * curlFactor * (0.65 + 0.35 * (1 - s * s * 0.5));

    // Organic edge ruffle & asymmetry
    const edgeMask = smoothstep(0.25, 1.0, Math.abs(s)) * smoothstep(0.3, 0.95, v);
    const organic = fbm2D(u * 4.2 + seed * 3.1, v * 4.2 + seed * 1.7, 3);
    const wave = Math.sin(s * 6.5 + seed * 2.4) * ruffle * edgeMask + organic * 0.028 * smoothstep(0.1, 0.8, v);

    const y = v * height * heartNotch - curlFactor * curlOut * 0.24;
    const z = cupZ + curlZ + wave;
    return [x, y, z];
  };

  return buildParametricSurface(uSegs, vSegs, evalFn);
}

/**
 * Calla Lily spathe: spiraling flared funnel with pointed acuminate tip curving gracefully back.
 */
export function createCallaSpatheGeometry({
  height = 1.65,
  baseRadius = 0.085,
  flareRadius = 0.52,
  seed = 2.0,
  uSegs = 46,
  vSegs = 40,
} = {}) {
  const evalFn = (u, v) => {
    // u wraps > 2*PI so inner fold tucks seamlessly inside outer lap
    const theta = -0.32 * Math.PI + u * 2.42 * Math.PI;
    // Spiral radius offset prevents self-intersection along overlap
    const spiralOffset = u * 0.055 * (1 - v * 0.35);

    // Trumpet flare profile: tight cylinder throat opening into wide sculptural chalice
    const flare = Math.pow(v, 1.85) * flareRadius + Math.sin(v * Math.PI * 0.5) * 0.06;
    const r = baseRadius + flare + spiralOffset;

    // Asymmetric lip height: front notch lower, back tip rises into acuminate spire
    const backPeak = Math.pow(0.5 - 0.5 * Math.cos(theta - Math.PI * 0.92), 1.65);
    const lipScale = 0.52 + 0.58 * backPeak;
    const tipPoint = Math.pow(smoothstep(0.65, 1.0, v), 1.5) * backPeak * 0.34;

    // Subtle organic rim undulation
    const rimWave =
      fbm2D(Math.cos(theta) * 1.8 + seed, v * 3.0 + seed * 0.7, 3) * 0.032 * smoothstep(0.2, 0.95, v);

    // Backward graceful reflex of upper lip & spire
    const backBend = Math.pow(smoothstep(0.42, 1.0, v), 2.1) * (0.28 + 0.26 * backPeak);

    const x = Math.sin(theta) * (r + rimWave);
    const z = Math.cos(theta) * (r + rimWave) - backBend;
    const y = v * height * lipScale + tipPoint;
    return [x, y, z];
  };

  return buildParametricSurface(uSegs, vSegs, evalFn);
}

/**
 * Oriental/Burgundy Lily tepal: pointed lanceolate shape with central nectar furrow and graceful recurve.
 */
export function createLilyTepalGeometry({
  width = 0.52,
  length = 1.45,
  recurve = 0.58,
  ruffle = 0.04,
  seed = 3.0,
  uSegs = 26,
  vSegs = 36,
} = {}) {
  const evalFn = (u, v) => {
    const s = (u - 0.5) * 2;
    // Pointed lanceolate silhouette
    const envelope = Math.pow(Math.sin(Math.min(1, v * 0.96 + 0.04) * Math.PI), 0.72);
    const taperTip = 1 - Math.pow(smoothstep(0.62, 1.0, v), 1.4) * 0.32;
    const halfW = width * 0.5 * envelope * taperTip;

    const x = s * halfW;

    // Central nectar furrow (V-groove near base fading smoothly toward tip)
    const furrow = -Math.exp(-Math.pow(s * 4.5, 2)) * 0.058 * (1 - smoothstep(0.45, 0.95, v));
    // Gentle concave upward cup across tepal width
    const cup = -(1 - s * s) * 0.055 * Math.sin(v * Math.PI);

    // Graceful outward arch & backward recurve
    const archAngle = v * (0.75 + recurve * Math.pow(v, 1.35));
    const forwardReach = Math.sin(archAngle) * length * 0.72;
    const verticalLift = (1 - Math.cos(archAngle * 0.85)) * length * 0.42;

    // Ruffled tepal margin
    const edgeMask = smoothstep(0.35, 1.0, Math.abs(s)) * Math.sin(v * Math.PI);
    const organic = fbm2D(u * 5.0 + seed * 2.3, v * 5.5 + seed, 3);
    const edgeWave = (Math.sin(v * 18.0 + seed) * ruffle + organic * 0.03) * edgeMask;

    // Orient tepal growing along +Z outward and +Y upward, then curling down at tip
    const y = Math.cos(v * 1.15) * length * 0.52 * v + (1 - v) * 0.05 - Math.pow(smoothstep(0.55, 1.0, v), 2.0) * recurve * 0.48 + cup + furrow + edgeWave;
    const z = forwardReach + verticalLift * 0.18;
    return [x, y, z];
  };

  return buildParametricSurface(uSegs, vSegs, evalFn);
}

/**
 * Bearded Iris petal: either upright arched 'standard' or cascading velvet 'fall'.
 */
export function createIrisPetalGeometry({
  variant = 'fall',
  width = 0.56,
  length = 1.05,
  seed = 4.0,
  uSegs = 26,
  vSegs = 34,
} = {}) {
  const evalFn = (u, v) => {
    const s = (u - 0.5) * 2;
    const claw = 0.14 + 0.86 * smoothstep(0.05, 0.58, v);
    const tipRound = 1 - Math.pow(smoothstep(0.75, 1.0, v), 1.9) * 0.65;
    const halfW = width * 0.5 * claw * tipRound;
    const x = s * halfW;

    const edgeMask = smoothstep(0.3, 1.0, Math.abs(s)) * smoothstep(0.25, 0.9, v);
    const ruffle =
      (Math.sin(v * 16 + s * 3.5 + seed) * 0.038 + fbm2D(u * 4.8 + seed, v * 4.8 + seed, 3) * 0.032) *
      edgeMask;

    if (variant === 'standard') {
      // Upright, inward-cupping arched dome
      const archZ = Math.sin(v * Math.PI * 0.82) * 0.26 - Math.pow(v, 2.2) * 0.24;
      const cup = (1 - s * s) * 0.14 * Math.sin(v * Math.PI);
      const y = v * length * 0.92;
      const z = archZ + cup + ruffle;
      return [x, y, z];
    }

    // Fall: arches out horizontally from throat, then cascades gracefully downward
    const outZ = Math.sin(v * Math.PI * 0.68) * length * 0.62 + Math.pow(v, 1.3) * 0.16;
    const dropY = Math.sin(v * Math.PI * 0.55) * 0.18 - Math.pow(smoothstep(0.22, 1.0, v), 1.65) * length * 0.68;
    const saddle = -(1 - s * s) * 0.075 * Math.sin(v * Math.PI) + ruffle;
    return [x, dropY + saddle, outZ];
  };

  return buildParametricSurface(uSegs, vSegs, evalFn);
}

/**
 * Arching botanical leaf with central V-midrib crease and natural droop.
 */
export function createLeafGeometry({
  width = 0.34,
  length = 1.9,
  arch = 0.68,
  twist = 0.14,
  seed = 5.0,
  uSegs = 16,
  vSegs = 32,
} = {}) {
  const evalFn = (u, v) => {
    const s = (u - 0.5) * 2;
    const profile = Math.pow(Math.sin(Math.min(1, v * 0.94 + 0.06) * Math.PI), 0.7);
    const halfW = width * 0.5 * profile;

    const midribV = Math.abs(s) * 0.048 * Math.sin(v * Math.PI);
    const wave = fbm2D(u * 2.5 + seed, v * 3.5 + seed, 2) * 0.025 * Math.sin(v * Math.PI);

    // Parabolic arch outward (+Z) and upward then drooping (-Y)
    const angle = v * arch * 1.9;
    const z = Math.sin(angle * 0.72) * length * 0.58 + v * length * 0.22;
    const y = Math.sin((1 - v * 0.75) * Math.PI * 0.45) * length * v * 0.62 - Math.pow(v, 2.3) * arch * 0.58 + midribV + wave;

    const twistAngle = v * twist;
    const rawX = s * halfW;
    const x = rawX * Math.cos(twistAngle);
    const yTwisted = y + rawX * Math.sin(twistAngle);

    return [x, yTwisted, z];
  };

  return buildParametricSurface(uSegs, vSegs, evalFn);
}

/**
 * Tapered curved botanical stem built along a 3D CatmullRomCurve3.
 */
export function createTaperedStemGeometry(points, baseRadius = 0.036, tipRadius = 0.02, tubularSegs = 36, radialSegs = 12) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geometry = new THREE.TubeGeometry(curve, tubularSegs, 1, radialSegs, false);
  const pos = geometry.attributes.position;
  const vPos = new THREE.Vector3();
  const cPt = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, cPt);
    const r = baseRadius + (tipRadius - baseRadius) * t;
    for (let j = 0; j <= radialSegs; j++) {
      const idx = i * (radialSegs + 1) + j;
      vPos.fromBufferAttribute(pos, idx);
      vPos.sub(cPt).multiplyScalar(r).add(cPt);
      pos.setXYZ(idx, vPos.x, vPos.y, vPos.z);
    }
  }

  geometry.computeVertexNormals();
  return { geometry, curve };
}

/**
 * Hand-tied spiral bouquet stem curving from below the ribbon waist through (0,0,0)
 * up into the flower head position `relHead`.
 */
export function buildBouquetStemGeometry({
  relHead = [0, 1.3, 0],
  waistOffset = [0, 0],
  lowerSplay = [0, 0],
  bow = [0, 0],
  baseRadius = 0.036,
  tipRadius = 0.025,
} = {}) {
  const pts = [
    new THREE.Vector3(lowerSplay[0], -1.55, lowerSplay[1]),
    new THREE.Vector3(waistOffset[0], 0.0, waistOffset[1]),
    new THREE.Vector3(
      relHead[0] * 0.48 + bow[0],
      relHead[1] * 0.46,
      relHead[2] * 0.48 + bow[1]
    ),
    new THREE.Vector3(relHead[0], relHead[1], relHead[2]),
  ];
  return createTaperedStemGeometry(pts, baseRadius, tipRadius, 36, 12);
}

