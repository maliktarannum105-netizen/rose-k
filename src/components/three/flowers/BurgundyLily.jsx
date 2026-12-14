import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getBotanicalTextureSet } from '../../../utils/botanicalTextures.js';
import { mulberry32 } from '../../../utils/noise.js';
import {
  buildBouquetStemGeometry,
  createLilyTepalGeometry,
  createTaperedStemGeometry,
} from '../petalGeometry.js';
import WaterDroplets from '../WaterDroplets.jsx';

const LILY_VARIANTS = {
  ivory: {
    tex: 'lily-ivory',
    sheenColor: '#f5e4de',
    attenuationColor: '#d9b2ae',
    filamentColor: '#d6be9c',
    antherColor: '#b57438',
    antherEmissive: '#261404',
  },
  burgundy: {
    tex: 'lily-burgundy',
    sheenColor: '#9c4366',
    attenuationColor: '#591632',
    filamentColor: '#8c445d',
    antherColor: '#bd7c38',
    antherEmissive: '#291504',
  },
  wine: {
    tex: 'lily-wine',
    sheenColor: '#a6476a',
    attenuationColor: '#611836',
    filamentColor: '#914660',
    antherColor: '#c2803a',
    antherEmissive: '#291504',
  },
  plum: {
    tex: 'lily-plum',
    sheenColor: '#943f64',
    attenuationColor: '#4f1530',
    filamentColor: '#853f59',
    antherColor: '#c2803c',
    antherEmissive: '#291504',
  },
  crimson: {
    tex: 'lily-crimson',
    sheenColor: '#a8405c',
    attenuationColor: '#66162e',
    filamentColor: '#82344a',
    antherColor: '#bd7b38',
    antherEmissive: '#261404',
  },
};

export default function BurgundyLily({
  flowerId = 'lily',
  variant = 'burgundy',
  tieOrigin = [0, -1.05, -0.06],
  relHead = [0.14, 0.88, 0.36],
  headRotation = [0.38, -0.18, -0.12],
  waistOffset = [0.03, 0.04],
  lowerSplay = [-0.07, -0.09],
  bow = [0.04, 0.08],
  scale = 0.78,
  bloomed = false,
  onSelect,
  phaseOffset = 3.8,
  isMobile = false,
}) {
  const pivotRef = useRef();
  const tepalRefs = useRef([]);
  const bloomProgress = useRef(0);
  const palette = LILY_VARIANTS[variant] || LILY_VARIANTS.burgundy;

  const lilyTex = useMemo(() => getBotanicalTextureSet(palette.tex, isMobile ? 256 : 384), [palette.tex, isMobile]);
  const stemTex = useMemo(() => getBotanicalTextureSet('foliage-dark', 256), []);

  const { tepals, stamens, styleGeo } = useMemo(() => {
    const rand = mulberry32(9311);
    const tepalItems = [];
    const uSegs = isMobile ? 14 : 18;
    const vSegs = isMobile ? 20 : 26;

    for (let i = 0; i < 6; i++) {
      const isInner = i % 2 === 0;
      const angle = (i / 6) * Math.PI * 2 + 0.22;
      const { geometry, sampleSurface } = createLilyTepalGeometry({
        width: isInner ? 0.49 : 0.41,
        length: isInner ? 1.24 : 1.18,
        recurve: isInner ? 0.62 : 0.72,
        ruffle: isInner ? 0.018 : 0.014,
        seed: 30 + i * 1.9,
        uSegs,
        vSegs,
      });

      const drops = [];
      const dropCount = isMobile ? 1 : 2;
      for (let d = 0; d < dropCount; d++) {
        const u = 0.28 + rand() * 0.44;
        const v = 0.36 + rand() * 0.44;
        const { position: pos, normal } = sampleSurface(u, v);
        drops.push({
          position: pos,
          normal: normal.clone().negate(),
          radius: 0.008 + rand() * 0.008,
          flatten: 0.56,
          stretch: 1.15,
        });
      }

      tepalItems.push({
        geometry,
        angle,
        basePitch: isInner ? -0.14 : -0.02,
        openPitch: isInner ? 0.05 : 0.14,
        yOffset: isInner ? 0.022 : 0.0,
        droplets: drops,
      });
    }

    const stamenItems = [];
    for (let s = 0; s < 6; s++) {
      const angle = (s / 6) * Math.PI * 2 + 0.34;
      const reach = 0.24 + (rand() - 0.5) * 0.04;
      const height = 0.62 + (rand() - 0.5) * 0.06;
      const pts = [
        new THREE.Vector3(0, 0.02, 0),
        new THREE.Vector3(0, height * 0.46, reach * 0.32),
        new THREE.Vector3(0, height * 0.82, reach * 0.72),
        new THREE.Vector3(0, height, reach),
      ];
      const { geometry } = createTaperedStemGeometry(pts, 0.008, 0.004, 14, 7);
      stamenItems.push({
        geometry,
        angle,
        antherPos: [0, height, reach],
        antherRot: [0.55 + rand() * 0.35, 0.2, (rand() - 0.5) * 0.4],
      });
    }

    const stylePts = [
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(0.012, 0.38, 0.05),
      new THREE.Vector3(0.02, 0.72, 0.13),
    ];
    const sGeo = createTaperedStemGeometry(stylePts, 0.012, 0.008, 16, 8).geometry;

    return { tepals: tepalItems, stamens: stamenItems, styleGeo: sGeo };
  }, [isMobile]);

  const stemGeo = useMemo(() => {
    return buildBouquetStemGeometry({
      relHead,
      waistOffset,
      lowerSplay,
      bow,
      baseRadius: 0.025,
      tipRadius: 0.017,
    }).geometry;
  }, [relHead, waistOffset, lowerSplay, bow]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const target = bloomed ? 1 : 0;
    bloomProgress.current = THREE.MathUtils.lerp(bloomProgress.current, target, Math.min(1, delta * 1.2));
    const b = bloomProgress.current;

    if (pivotRef.current) {
      pivotRef.current.rotation.z = Math.sin(t * 0.33 + phaseOffset) * 0.018;
      pivotRef.current.rotation.x = Math.cos(t * 0.26 + phaseOffset) * 0.014;
    }

    for (let i = 0; i < tepals.length; i++) {
      const ref = tepalRefs.current[i];
      if (!ref) continue;
      const tp = tepals[i];
      const breathe = Math.sin(t * 0.5 + i * 0.8) * 0.014;
      ref.rotation.x = THREE.MathUtils.lerp(tp.basePitch, tp.openPitch, b) + breathe;
    }
  });

  return (
    <group
      ref={pivotRef}
      position={tieOrigin}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.(flowerId);
      }}
    >
      <mesh geometry={stemGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          map={stemTex.map}
          normalMap={stemTex.normalMap}
          roughnessMap={stemTex.roughnessMap}
          roughness={0.52}
        />
      </mesh>

      <group position={relHead} rotation={headRotation} scale={scale}>
        <group rotation={[0, 0, 0]}>
          {tepals.map((tp, idx) => (
            <group key={`tepal-${idx}`} rotation={[0, tp.angle, 0]} position={[0, tp.yOffset, 0]}>
              <group ref={(el) => (tepalRefs.current[idx] = el)} rotation={[tp.basePitch, 0, 0]}>
                <mesh geometry={tp.geometry} castShadow receiveShadow>
                  <meshPhysicalMaterial
                    map={lilyTex.map}
                    normalMap={lilyTex.normalMap}
                    normalScale={new THREE.Vector2(0.85, 0.85)}
                    roughnessMap={lilyTex.roughnessMap}
                    roughness={0.6}
                    metalness={0.0}
                    sheen={0.86}
                    sheenColor={palette.sheenColor}
                    sheenRoughness={0.56}
                    clearcoat={0.08}
                    clearcoatRoughness={0.5}
                    transmission={0.07}
                    thickness={0.18}
                    attenuationColor={palette.attenuationColor}
                    attenuationDistance={0.4}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                <WaterDroplets droplets={tp.droplets} segments={isMobile ? 9 : 12} />
              </group>
            </group>
          ))}

          {stamens.map((st, idx) => (
            <group key={`stamen-${idx}`} rotation={[0, st.angle, 0]}>
              <mesh geometry={st.geometry}>
                <meshStandardMaterial color={palette.filamentColor} roughness={0.58} />
              </mesh>
              <mesh position={st.antherPos} rotation={st.antherRot} scale={[0.012, 0.01, 0.056]}>
                <sphereGeometry args={[1, 10, 8]} />
                <meshStandardMaterial
                  color={palette.antherColor}
                  emissive={palette.antherEmissive}
                  emissiveIntensity={0.2}
                  roughness={0.86}
                />
              </mesh>
            </group>
          ))}

          <mesh geometry={styleGeo}>
            <meshStandardMaterial color={palette.filamentColor} roughness={0.64} />
          </mesh>
          <mesh position={[0.02, 0.73, 0.13]} scale={[0.024, 0.018, 0.024]}>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={palette.antherColor} roughness={0.84} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
