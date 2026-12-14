import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getBotanicalTextureSet } from '../../../utils/botanicalTextures.js';
import { mulberry32 } from '../../../utils/noise.js';
import {
  buildBouquetStemGeometry,
  createLeafGeometry,
  createLilyTepalGeometry,
  createRosePetalGeometry,
  createSilkRibbonTailGeometry,
  createTaperedStemGeometry,
} from '../petalGeometry.js';
import WaterDroplets from '../WaterDroplets.jsx';

export default function BotanicalBudsAndFoliage({
  tieOrigin = [0, -0.58, 0],
  isMobile = false,
}) {
  const groupRef = useRef();
  const foliageTex = useMemo(() => getBotanicalTextureSet('foliage-dark', 256), []);
  const plumLilyTex = useMemo(() => getBotanicalTextureSet('lily-plum', 256), []);
  const violetTex = useMemo(() => getBotanicalTextureSet('violet-floret', 256), []);
  const ribbonTex = useMemo(() => getBotanicalTextureSet('silk-ribbon', 256), []);

  const {
    leaves,
    extraStems,
    miniAccentLily,
    curvedBud,
    babysBreathSprigs,
    violetFlorets,
    violetFloretGeo,
    ribbonBands,
    ribbonTails,
  } = useMemo(() => {
    const rand = mulberry32(3147);

    // 10 slender, sweeping olive-sage lily blades framing the exact reference silhouette
    const leafConfigs = [
      // Dramatic sweeping far-left arch rising behind and curving past the ivory lily
      { pos: [-0.14, 0.72, 0.04], rot: [0.02, -1.66, -0.22], width: 0.22, length: 1.88, arch: 0.78, seed: 1 },
      // Lower-left sweeping arch below the ivory & burgundy lilies
      { pos: [-0.12, 0.36, 0.14], rot: [0.16, -1.36, -0.26], width: 0.21, length: 1.66, arch: 0.84, seed: 2 },
      // Secondary lower-left graceful blade
      { pos: [-0.08, 0.24, 0.18], rot: [0.22, -1.06, -0.2], width: 0.18, length: 1.32, arch: 0.9, seed: 3 },
      // Lower-right dramatic arch sweeping beneath the twilight-violet hydrangea cluster
      { pos: [0.14, 0.38, 0.14], rot: [0.14, 1.26, 0.28], width: 0.22, length: 1.64, arch: 0.86, seed: 4 },
      // Far-right mid blade curving beneath the tall plum lily
      { pos: [0.15, 0.56, 0.0], rot: [0.04, 1.56, 0.18], width: 0.2, length: 1.54, arch: 0.78, seed: 5 },
      // Lower-right slender accent blade
      { pos: [0.1, 0.22, 0.16], rot: [0.24, 0.96, 0.22], width: 0.17, length: 1.18, arch: 0.92, seed: 6 },
      // Rear-left sweeping blade (for 360° continuity)
      { pos: [-0.1, 0.44, -0.14], rot: [0.08, -2.35, -0.16], width: 0.2, length: 1.52, arch: 0.76, seed: 7 },
      // Rear-right sweeping blade (for 360° continuity)
      { pos: [0.1, 0.44, -0.14], rot: [0.08, 2.35, 0.16], width: 0.2, length: 1.52, arch: 0.76, seed: 8 },
      // Rear center-low arching blade
      { pos: [0.0, 0.32, -0.16], rot: [0.16, 3.12, 0.0], width: 0.2, length: 1.4, arch: 0.8, seed: 9 },
      // Upper-left gentle vertical-arch leaf behind ivory lily
      { pos: [-0.14, 0.8, -0.06], rot: [-0.12, -1.82, -0.14], width: 0.18, length: 1.48, arch: 0.64, seed: 10 },
    ];

    const leafItems = leafConfigs.map((cfg, idx) => {
      const { geometry, sampleSurface } = createLeafGeometry({
        width: cfg.width,
        length: cfg.length,
        arch: cfg.arch,
        twist: (rand() - 0.5) * 0.16,
        seed: cfg.seed,
        uSegs: isMobile ? 10 : 14,
        vSegs: isMobile ? 18 : 28,
      });

      const drops = [];
      if (idx < 4) {
        const count = 1;
        for (let d = 0; d < count; d++) {
          const u = 0.34 + rand() * 0.32;
          const v = 0.32 + rand() * 0.4;
          const { position: pos, normal } = sampleSurface(u, v);
          drops.push({
            position: pos,
            normal: normal.clone().negate(),
            radius: 0.008 + rand() * 0.008,
            flatten: 0.56,
            stretch: 1.15,
          });
        }
      }
      return { ...cfg, geometry, droplets: drops };
    });

    // Lush hand-tied lower stem bundle (8 additional stems so the base looks authentic & sculptural)
    const stemSpecs = [
      { relHead: [-0.22, 0.76, 0.08], waist: [-0.048, 0.028], splay: [0.065, -0.045] },
      { relHead: [0.24, 0.78, 0.06], waist: [0.048, 0.028], splay: [-0.065, -0.04] },
      { relHead: [-0.1, 0.82, 0.14], waist: [-0.024, 0.042], splay: [0.032, -0.055] },
      { relHead: [0.1, 0.82, 0.14], waist: [0.024, 0.042], splay: [-0.032, -0.055] },
      { relHead: [0.04, 0.84, -0.12], waist: [0.02, -0.038], splay: [-0.025, 0.055] },
      { relHead: [-0.1, 0.8, -0.1], waist: [-0.03, -0.036], splay: [0.045, 0.05] },
      { relHead: [0.16, 0.74, -0.06], waist: [0.045, -0.018], splay: [-0.055, 0.028] },
      { relHead: [-0.18, 0.74, -0.04], waist: [-0.045, -0.016], splay: [0.055, 0.025] },
    ];
    const extraStemsList = stemSpecs.map((s) =>
      buildBouquetStemGeometry({
        relHead: s.relHead,
        waistOffset: s.waist,
        lowerSplay: s.splay,
        bow: [0, 0],
        baseRadius: 0.023,
        tipRadius: 0.014,
      }).geometry
    );

    // Upper-left delicate plum mini-lily accent (clearly peeking above the ivory lily)
    const miniStem = buildBouquetStemGeometry({
      relHead: [-0.74, 1.88, 0.06],
      waistOffset: [-0.03, 0.0],
      lowerSplay: [0.045, -0.01],
      bow: [-0.14, 0.01],
      baseRadius: 0.015,
      tipRadius: 0.008,
    }).geometry;
    const miniTepalGeo = createLilyTepalGeometry({
      width: 0.24,
      length: 0.54,
      recurve: 0.56,
      ruffle: 0.01,
      seed: 71,
      uSegs: 12,
      vSegs: 16,
    }).geometry;

    // Upper-left slender curved blush-plum unopened lily bud
    const budStem = buildBouquetStemGeometry({
      relHead: [-0.44, 1.94, 0.08],
      waistOffset: [-0.02, 0.0],
      lowerSplay: [0.03, 0.0],
      bow: [-0.06, 0.02],
      baseRadius: 0.014,
      tipRadius: 0.008,
    }).geometry;
    const budPetalGeo = createRosePetalGeometry({
      width: 0.13,
      height: 0.34,
      cupDepth: 0.085,
      curlOut: -0.03,
      wingRoll: 0.01,
      ruffle: 0.005,
      seed: 93,
      uSegs: 10,
      vSegs: 14,
    }).geometry;

    // Airy branching baby's breath / waxflower panicles rising high above the blooms & tucked in between
    const bbDefs = [
      // Tallest sweeping upper-right spray rising cleanly above the plum lily
      { relTip: [0.76, 2.52, 0.06], waist: [0.02, -0.01], splay: [-0.03, 0.02], bow: [0.16, 0.02], branches: 10, spread: 0.11 },
      // Tall graceful upper-center spray arching right above the blush rose
      { relTip: [0.14, 2.38, 0.08], waist: [0.01, 0.0], splay: [-0.02, 0.01], bow: [0.04, 0.03], branches: 11, spread: 0.12 },
      // Upper-center-left wispy spray fanning above the blush rose
      { relTip: [-0.08, 2.26, 0.12], waist: [0.0, 0.01], splay: [0.01, 0.0], bow: [-0.03, 0.03], branches: 9, spread: 0.1 },
      // Tucked foreground cluster nestled right between the blush rose & mauve rose
      { relTip: [0.06, 1.32, 0.44], waist: [0.0, 0.02], splay: [0.0, -0.03], bow: [0.02, 0.08], branches: 7, spread: 0.065 },
      // Delicate foreground cluster just beneath the mauve rose
      { relTip: [0.1, 0.72, 0.48], waist: [0.0, 0.02], splay: [0.0, -0.03], bow: [0.02, 0.08], branches: 6, spread: 0.06 },
      // Graceful lower-right airy spray extending past the twilight-violet cluster
      { relTip: [1.06, 0.74, 0.3], waist: [0.04, 0.01], splay: [-0.05, -0.02], bow: [0.22, 0.08], branches: 9, spread: 0.085 },
      // Rear tall spray for 360° beauty
      { relTip: [-0.24, 2.22, -0.32], waist: [-0.01, -0.02], splay: [0.02, 0.04], bow: [-0.05, -0.06], branches: 8, spread: 0.1 },
    ];
    const bbSprigs = bbDefs.map((bb, bIdx) => {
      const { geometry, curve } = buildBouquetStemGeometry({
        relHead: bb.relTip,
        waistOffset: bb.waist,
        lowerSplay: bb.splay,
        bow: bb.bow,
        baseRadius: 0.009,
        tipRadius: 0.004,
      });
      const twigs = [];
      const florets = [];
      for (let f = 0; f < bb.branches; f++) {
        const frac = f / Math.max(1, bb.branches - 1);
        const t = 0.68 + frac * 0.31;
        const basePt = curve.getPointAt(Math.min(0.99, t));
        const sp = bb.spread * (0.45 + 0.55 * (1 - frac * 0.7));
        const ang = f * 2.399 + bIdx * 1.4;
        const tipPt = new THREE.Vector3(
          basePt.x + Math.cos(ang) * sp,
          basePt.y + 0.045 + rand() * 0.04,
          basePt.z + Math.sin(ang) * sp
        );
        const midPt = basePt.clone().lerp(tipPt, 0.5).add(new THREE.Vector3(0, 0.015, 0));
        twigs.push(createTaperedStemGeometry([basePt, midPt, tipPt], 0.0038, 0.0022, 6, 4).geometry);

        // Cluster of 2-3 tiny ivory-blush micro-blossoms at each twig tip
        const subCount = f % 2 === 0 ? 3 : 2;
        for (let k = 0; k < subCount; k++) {
          const ka = (k / subCount) * Math.PI * 2 + rand();
          const kr = k === 0 ? 0 : 0.018 + rand() * 0.012;
          florets.push({
            pos: [
              tipPt.x + Math.cos(ka) * kr,
              tipPt.y + (rand() - 0.5) * 0.016,
              tipPt.z + Math.sin(ka) * kr,
            ],
            radius: 0.015 + rand() * 0.01,
          });
        }
      }
      return { stemGeo: geometry, twigs, florets };
    });

    // Moody twilight indigo-violet hydrangea floret cluster on the right flank
    const violetCenter = new THREE.Vector3(0.74, 0.84, 0.34);
    const vfGeo = createRosePetalGeometry({
      width: 0.14,
      height: 0.16,
      cupDepth: 0.032,
      curlOut: 0.05,
      wingRoll: 0.022,
      ruffle: 0.01,
      seed: 404,
      uSegs: 7,
      vSegs: 9,
    }).geometry;
    const vfList = [];
    const totalVf = isMobile ? 14 : 18;
    for (let vIdx = 0; vIdx < totalVf; vIdx++) {
      const phi = Math.acos(1 - (2 * (vIdx + 0.5)) / totalVf);
      const theta = Math.PI * (1 + Math.sqrt(5)) * vIdx;
      const r = 0.16 + (rand() - 0.5) * 0.04;
      const offset = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * r * 1.0,
        Math.cos(phi) * r * 1.42,
        Math.sin(phi) * Math.sin(theta) * r * 0.86
      );
      const pos = violetCenter.clone().add(offset);
      vfList.push({
        pos: [pos.x, pos.y, pos.z],
        rot: [offset.y * 1.8 + 0.4, Math.atan2(offset.x, offset.z), (rand() - 0.5) * 0.35],
        scale: 0.9 + rand() * 0.28,
      });
    }

    // Tightly wound antique mauve-plum silk ribbon waist wrap (6 neat overlapping turns)
    const bands = [];
    for (let k = 0; k < 6; k++) {
      const y = -0.15 + k * 0.042;
      const r = 0.11 + Math.sin((k / 5) * Math.PI) * 0.008;
      bands.push({ y, r, tilt: (k - 2.5) * 0.025 });
    }

    // Two true flat woven silk ribbon tails with tailored V-notch ends
    const tail1Pts = [
      new THREE.Vector3(-0.07, -0.06, 0.095),
      new THREE.Vector3(-0.18, -0.32, 0.14),
      new THREE.Vector3(-0.26, -0.58, 0.1),
      new THREE.Vector3(-0.22, -0.84, 0.05),
    ];
    const tail2Pts = [
      new THREE.Vector3(0.06, -0.08, 0.1),
      new THREE.Vector3(0.16, -0.34, 0.15),
      new THREE.Vector3(0.25, -0.62, 0.11),
      new THREE.Vector3(0.28, -0.86, 0.05),
    ];
    const ribbonTail1 = createSilkRibbonTailGeometry(tail1Pts, 0.085, 28, -0.42);
    const ribbonTail2 = createSilkRibbonTailGeometry(tail2Pts, 0.082, 28, 0.46);

    return {
      leaves: leafItems,
      extraStems: extraStemsList,
      miniAccentLily: { stemGeo: miniStem, tepalGeo: miniTepalGeo, pos: [-0.74, 1.88, 0.06] },
      curvedBud: { stemGeo: budStem, petalGeo: budPetalGeo, pos: [-0.44, 1.94, 0.08] },
      babysBreathSprigs: bbSprigs,
      violetFlorets: vfList,
      violetFloretGeo: vfGeo,
      ribbonBands: bands,
      ribbonTails: [ribbonTail1, ribbonTail2],
    };
  }, [isMobile]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.z = Math.sin(t * 0.27 + 0.8) * 0.01;
      groupRef.current.rotation.x = Math.cos(t * 0.21 + 0.4) * 0.008;
    }
  });

  return (
    <group ref={groupRef} position={tieOrigin}>
      {/* Hand-tied vertical stem bundle */}
      {extraStems.map((geo, idx) => (
        <mesh key={`xstem-${idx}`} geometry={geo} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={foliageTex.map}
            normalMap={foliageTex.normalMap}
            roughnessMap={foliageTex.roughnessMap}
            roughness={0.62}
          />
        </mesh>
      ))}

      {/* Woven Mauve-Plum Silk Ribbon Waist Wrap */}
      {ribbonBands.map((band, i) => (
        <mesh
          key={`band-${i}`}
          position={[0, band.y, 0]}
          rotation={[Math.PI * 0.5 + band.tilt, 0, band.tilt * 0.5]}
          castShadow
          receiveShadow
        >
          <torusGeometry args={[band.r, 0.024, 14, 36]} />
          <meshPhysicalMaterial
            map={ribbonTex.map}
            normalMap={ribbonTex.normalMap}
            roughnessMap={ribbonTex.roughnessMap}
            roughness={0.52}
            sheen={0.9}
            sheenColor="#b36d86"
            sheenRoughness={0.44}
            clearcoat={0.14}
            clearcoatRoughness={0.42}
          />
        </mesh>
      ))}
      {ribbonTails.map((geo, i) => (
        <mesh key={`tail-${i}`} geometry={geo} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={ribbonTex.map}
            normalMap={ribbonTex.normalMap}
            roughnessMap={ribbonTex.roughnessMap}
            roughness={0.52}
            sheen={0.9}
            sheenColor="#b36d86"
            sheenRoughness={0.44}
            clearcoat={0.14}
            clearcoatRoughness={0.42}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* Slender Sweeping Olive-Sage Lily Blades */}
      {leaves.map((leaf, idx) => (
        <group key={`leaf-${idx}`} position={leaf.pos} rotation={leaf.rot}>
          <mesh geometry={leaf.geometry} castShadow receiveShadow>
            <meshPhysicalMaterial
              map={foliageTex.map}
              normalMap={foliageTex.normalMap}
              normalScale={new THREE.Vector2(0.85, 0.85)}
              roughnessMap={foliageTex.roughnessMap}
              roughness={0.56}
              clearcoat={0.12}
              clearcoatRoughness={0.46}
              sheen={0.28}
              sheenColor="#485e36"
              side={THREE.DoubleSide}
            />
          </mesh>
          {leaf.droplets.length > 0 && (
            <WaterDroplets droplets={leaf.droplets} segments={isMobile ? 8 : 11} />
          )}
        </group>
      ))}

      {/* Upper-Left Delicate Plum Mini-Lily Accent */}
      <group>
        <mesh geometry={miniAccentLily.stemGeo}>
          <meshPhysicalMaterial map={foliageTex.map} roughness={0.62} />
        </mesh>
        <group position={miniAccentLily.pos} rotation={[0.52, 0.42, 0.3]} scale={0.5}>
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <group key={`ml-${k}`} rotation={[0, (k * Math.PI) / 3, 0]}>
              <mesh geometry={miniAccentLily.tepalGeo} rotation={[-0.12, 0, 0]} castShadow>
                <meshPhysicalMaterial
                  map={plumLilyTex.map}
                  normalMap={plumLilyTex.normalMap}
                  roughness={0.58}
                  sheen={0.82}
                  sheenColor="#944166"
                  clearcoat={0.08}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* Upper-Left Slender Curved Lily Bud */}
      <group>
        <mesh geometry={curvedBud.stemGeo}>
          <meshPhysicalMaterial map={foliageTex.map} roughness={0.62} />
        </mesh>
        <group position={curvedBud.pos} rotation={[0.3, -0.38, -0.34]} scale={0.84}>
          {[0, 1, 2].map((k) => (
            <mesh
              key={`cb-${k}`}
              geometry={curvedBud.petalGeo}
              rotation={[0.06, (k * Math.PI * 2) / 3, 0]}
              castShadow
            >
              <meshPhysicalMaterial
                color="#b37c82"
                roughness={0.62}
                sheen={0.72}
                sheenColor="#e0b6b8"
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* Airy Branching Baby's Breath / Waxflower Sprays */}
      {babysBreathSprigs.map((bb, bIdx) => (
        <group key={`bb-${bIdx}`}>
          <mesh geometry={bb.stemGeo}>
            <meshStandardMaterial color="#2b3822" roughness={0.72} />
          </mesh>
          {bb.twigs.map((twGeo, tIdx) => (
            <mesh key={`bbt-${tIdx}`} geometry={twGeo}>
              <meshStandardMaterial color="#303d26" roughness={0.72} />
            </mesh>
          ))}
          {bb.florets.map((fl, fIdx) => (
            <mesh key={`bbf-${fIdx}`} position={fl.pos}>
              <sphereGeometry args={[fl.radius, 8, 8]} />
              <meshStandardMaterial
                color="#f2e4de"
                emissive="#3b2f2c"
                emissiveIntensity={0.22}
                roughness={0.64}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Moody Twilight Indigo-Violet Hydrangea Floret Cluster on Right Flank */}
      {violetFlorets.map((vf, vIdx) => (
        <group key={`vf-${vIdx}`} position={vf.pos} rotation={vf.rot} scale={vf.scale}>
          {[0, 1, 2, 3].map((p) => (
            <mesh
              key={`vfp-${p}`}
              geometry={violetFloretGeo}
              rotation={[1.15, (p * Math.PI) / 2, 0]}
              receiveShadow
            >
              <meshPhysicalMaterial
                map={violetTex.map}
                normalMap={violetTex.normalMap}
                roughnessMap={violetTex.roughnessMap}
                roughness={0.74}
                sheen={0.72}
                sheenColor="#8a84b8"
                sheenRoughness={0.58}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
          <mesh position={[0, 0.012, 0]}>
            <sphereGeometry args={[0.013, 6, 6]} />
            <meshStandardMaterial color="#c4a46a" roughness={0.78} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
