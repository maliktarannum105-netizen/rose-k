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
 * Rose petal v2: cupped obovate bowl, rolled lateral wings, delicate cleft, and outward-curled rim.
 */
export function createRosePetalGeometry({
  width = 0.56,
  height = 0.72,
  cupDepth = 0.22,
  curlOut = 0.18,
  wingRoll = 0.12,
  ruffle = 0.025,
  seed = 1.0,
  uSegs = 26,
  vSegs = 30,
} = {}) {
  const evalFn = (u, v) => {
    const s = (u - 0.5) * 2; // -1..1
    const baseTaper = 0.14 + 0.86 * Math.pow(Math.sin(Math.min(1, v * 0.92 + 0.08) * Math.PI * 0.58), 0.62);
    const tipRound = 1 - Math.pow(smoothstep(0.74, 1.0, v), 1.75) * 0.45;
    const heartNotch = 1 - Math.exp(-Math.pow(s * 5.0, 2)) * smoothstep(0.84, 1.0, v) * 0.07;
    const halfW = width * 0.5 * baseTaper * tipRound;

    const x = s * halfW;
    // Deep velvet cup across width
    const cupFactor = Math.sin(v * Math.PI * 0.88);
    const cupZ = (1 - s * s) * cupDepth * cupFactor;

    // Outward recurve at top lip (+Z away from rose heart)
    const curlFactor = Math.pow(smoothstep(0.52, 1.0, v), 1.9);
    const curlZ = curlOut * curlFactor * (0.65 + 0.35 * (1 - s * s * 0.5));

    // Iconic scrolled lateral wings on upper-left and upper-right corners
    const wingMask = Math.pow(smoothstep(0.32, 1.0, Math.abs(s)), 1.55) * Math.pow(smoothstep(0.42, 1.0, v), 1.35);
    const wingScrollZ = wingRoll * wingMask;
    const wingDropY = -wingRoll * wingMask * 0.28;

    // Organic edge ruffle, subtle radial pleats & asymmetry
    const edgeMask = smoothstep(0.22, 1.0, Math.abs(s)) * smoothstep(0.28, 0.95, v);
    const organic = fbm2D(u * 4.5 + seed * 3.1, v * 4.5 + seed * 1.7, 3);
    const radialPleat = Math.sin(s * 8.5 + seed) * 0.008 * Math.sin(v * Math.PI);
    const wave =
      Math.sin(s * 6.5 + seed * 2.4) * ruffle * edgeMask +
      organic * 0.028 * smoothstep(0.1, 0.8, v) +
      radialPleat;

    const y = v * height * heartNotch - curlFactor * curlOut * 0.24 + wingDropY;
    const z = cupZ + curlZ + wingScrollZ + wave;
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
 * Oriental Lily tepal: deep trumpet throat flaring into a sculpted lanceolate star
 * with central nectar furrow and dramatic graceful tip recurve.
 */
export function createLilyTepalGeometry({
  width = 0.48,
  length = 1.24,
  recurve = 0.68,
  ruffle = 0.018,
  seed = 3.0,
  uSegs = 26,
  vSegs = 38,
} = {}) {
  const evalFn = (u, v) => {
    const s = (u - 0.5) * 2; // -1..1
    // Authentic Oriental lily profile: slender trumpet claw -> full belly at v~0.44 -> crisp acuminate point
    const clawToBelly = Math.pow(Math.sin(Math.min(1, v * 0.92 + 0.06) * Math.PI * 0.88), 0.78);
    const pointTaper = 1 - Math.pow(smoothstep(0.46, 1.0, v), 1.48) * 0.96;
    const halfW = width * 0.5 * clawToBelly * pointTaper;
    const x = s * halfW;

    // Sculpted central midrib crease & gentle concave cup near throat transitioning to convex arch at tip
    const furrow = -Math.exp(-Math.pow(s * 5.2, 2)) * 0.038 * Math.sin(v * Math.PI * 0.95);
    const transverseArch =
      (1 - s * s) * (0.045 * (1 - smoothstep(0.15, 0.72, v)) - 0.032 * smoothstep(0.45, 0.95, v));

    // Trumpet throat rises along +Y first, sweeps gracefully outward along +Z, then curls smoothly back (-Y)
    const archTheta = v * (1.28 + recurve * Math.pow(v, 1.35));
    const z =
      Math.pow(v, 1.15) * length * 0.78 +
      Math.sin(v * Math.PI * 0.78) * length * 0.14 -
      Math.pow(smoothstep(0.76, 1.0, v), 2.1) * recurve * 0.14;
    const y =
      Math.sin(v * Math.PI * 0.58) * length * 0.42 -
      Math.pow(smoothstep(0.48, 1.0, v), 1.85) * recurve * length * 0.46 +
      Math.cos(archTheta * 0.35) * 0.03 +
      furrow +
      transverseArch;

    // Gentle organic margin undulation
    const edgeMask = smoothstep(0.42, 1.0, Math.abs(s)) * Math.sin(v * Math.PI);
    const wave =
      (Math.sin(v * 11.0 + seed) * ruffle + fbm2D(u * 3.2 + seed, v * 3.2 + seed, 2) * 0.011) * edgeMask;

    return [x, y + wave, z];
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
 * True flat woven silk ribbon tail along a 3D CatmullRomCurve3 with gentle twist and tailored V-notch end.
 */
export function createSilkRibbonTailGeometry(points, width = 0.088, lengthSegs = 28, twistAmount = 0.38) {
  const curve = new THREE.CatmullRomCurve3(points);
  const widthSegs = 6;
  const cols = widthSegs + 1;
  const rows = lengthSegs + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices = [];

  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const refForward = new THREE.Vector3(0, 0, 1);

  for (let iv = 0; iv <= lengthSegs; iv++) {
    const v = iv / lengthSegs;
    curve.getPointAt(v, pt);
    curve.getTangentAt(v, tan).normalize();

    side.crossVectors(refForward, tan);
    if (side.lengthSq() < 0.0001) side.set(1, 0, 0);
    side.normalize();
    normal.crossVectors(tan, side).normalize();

    const twist = v * twistAmount;
    const cosT = Math.cos(twist);
    const sinT = Math.sin(twist);

    const wScale = 0.72 + 0.32 * smoothstep(0.0, 0.35, v);

    for (let iu = 0; iu <= widthSegs; iu++) {
      const u = iu / widthSegs;
      const s = (u - 0.5) * 2; // -1..1
      const halfW = width * 0.5 * wScale;
      // Subtle tailored V-notch cut at the bottom tip of the ribbon
      const notchPull = smoothstep(0.86, 1.0, v) * (1 - Math.abs(s)) * 0.075;
      const flutter = Math.sin(v * Math.PI * 2.5) * (1 - s * s) * 0.008;

      const rx = side.x * cosT + normal.x * sinT;
      const ry = side.y * cosT + normal.y * sinT;
      const rz = side.z * cosT + normal.z * sinT;
      const nx = -side.x * sinT + normal.x * cosT;
      const ny = -side.y * sinT + normal.y * cosT;
      const nz = -side.z * sinT + normal.z * cosT;

      const idx = iv * cols + iu;
      positions[idx * 3] = pt.x + rx * s * halfW + nx * flutter - tan.x * notchPull;
      positions[idx * 3 + 1] = pt.y + ry * s * halfW + ny * flutter - tan.y * notchPull;
      positions[idx * 3 + 2] = pt.z + rz * s * halfW + nz * flutter - tan.z * notchPull;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = 1 - v;
    }
  }

  for (let iv = 0; iv < lengthSegs; iv++) {
    for (let iu = 0; iu < widthSegs; iu++) {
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
  return geometry;
}

/**
 * Hand-tied spiral bouquet stem curving from neatly trimmed bottom ends below the ribbon waist
 * through (0,0,0) up into the flower head position `relHead`.
 */
export function buildBouquetStemGeometry({
  relHead = [0, 1.3, 0],
  waistOffset = [0, 0],
  lowerSplay = [0, 0],
  bow = [0, 0],
  baseRadius = 0.025,
  tipRadius = 0.017,
} = {}) {
  const pts = [
    new THREE.Vector3(lowerSplay[0], -0.84, lowerSplay[1]),
    new THREE.Vector3(waistOffset[0], 0.0, waistOffset[1]),
    new THREE.Vector3(
      relHead[0] * 0.48 + bow[0],
      relHead[1] * 0.48,
      relHead[2] * 0.48 + bow[1]
    ),
    new THREE.Vector3(relHead[0], relHead[1], relHead[2]),
  ];
  return createTaperedStemGeometry(pts, baseRadius, tipRadius, 32, 10);
}

