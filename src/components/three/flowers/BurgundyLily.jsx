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

export default function BurgundyLily({
  flowerId = 'lily',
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

  const lilyTex = useMemo(() => getBotanicalTextureSet('lily-burgundy', isMobile ? 384 : 512), [isMobile]);
  const stemTex = useMemo(() => getBotanicalTextureSet('foliage-dark', isMobile ? 256 : 512), [isMobile]);

  const { tepals, stamens, styleGeo } = useMemo(() => {
    const rand = mulberry32(9311);
    const tepalItems = [];
    const uSegs = isMobile ? 18 : 26;
    const vSegs = isMobile ? 26 : 36;

    for (let i = 0; i < 6; i++) {
      const isInner = i % 2 === 0;
      const angle = (i / 6) * Math.PI * 2;
      const { geometry, sampleSurface } = createLilyTepalGeometry({
        width: isInner ? 0.56 : 0.46,
        length: isInner ? 1.48 : 1.42,
        recurve: isInner ? 0.54 : 0.64,
        ruffle: isInner ? 0.042 : 0.028,
        seed: 30 + i * 1.9,
        uSegs,
        vSegs,
      });

      const drops = [];
      const dropCount = isMobile ? 2 : 3;
      for (let d = 0; d < dropCount; d++) {
        const u = 0.25 + rand() * 0.5;
        const v = 0.34 + rand() * 0.48;
        const { position: pos, normal } = sampleSurface(u, v);
        drops.push({
          position: pos,
          normal: normal.clone().negate(),
          radius: 0.011 + rand() * 0.014,
          flatten: 0.6,
          stretch: 1.15,
        });
      }

      tepalItems.push({
        geometry,
        angle,
        basePitch: isInner ? -0.18 : -0.06,
        openPitch: isInner ? 0.05 : 0.16,
        yOffset: isInner ? 0.03 : 0.0,
        droplets: drops,
      });
    }

    const stamenItems = [];
    for (let s = 0; s < 6; s++) {
      const angle = (s / 6) * Math.PI * 2 + 0.26;
      const reach = 0.28 + (rand() - 0.5) * 0.05;
      const height = 0.72 + (rand() - 0.5) * 0.08;
      const pts = [
        new THREE.Vector3(0, 0.02, 0),
        new THREE.Vector3(0, height * 0.45, reach * 0.45),
        new THREE.Vector3(0, height * 0.85, reach * 0.85),
        new THREE.Vector3(0, height, reach),
      ];
      const { geometry } = createTaperedStemGeometry(pts, 0.014, 0.008, 16, 8);
      stamenItems.push({
        geometry,
        angle,
        antherPos: [0, height, reach],
        antherRot: [0.35 + rand() * 0.3, 0, (rand() - 0.5) * 0.3],
      });
    }

    const stylePts = [
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(0.02, 0.44, 0.08),
      new THREE.Vector3(0.03, 0.86, 0.2),
    ];
    const sGeo = createTaperedStemGeometry(stylePts, 0.022, 0.014, 18, 8).geometry;

    return { tepals: tepalItems, stamens: stamenItems, styleGeo: sGeo };
  }, [isMobile]);

  const stemGeo = useMemo(() => {
    return buildBouquetStemGeometry({
      relHead,
      waistOffset,
      lowerSplay,
      bow,
      baseRadius: 0.038,
      tipRadius: 0.026,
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
        <group rotation={[0.55, 0, 0]}>
          {tepals.map((tp, idx) => (
            <group key={`tepal-${idx}`} rotation={[0, tp.angle, 0]} position={[0, tp.yOffset, 0]}>
              <group ref={(el) => (tepalRefs.current[idx] = el)} rotation={[tp.basePitch, 0, 0]}>
                <mesh geometry={tp.geometry} castShadow receiveShadow>
                  <meshPhysicalMaterial
                    map={lilyTex.map}
                    normalMap={lilyTex.normalMap}
                    normalScale={new THREE.Vector2(0.88, 0.88)}
                    roughnessMap={lilyTex.roughnessMap}
                    roughness={0.62}
                    sheen={0.62}
                    sheenColor="#7d253d"
                    sheenRoughness={0.55}
                    clearcoat={0.14}
                    clearcoatRoughness={0.42}
                    transmission={0.1}
                    thickness={0.2}
                    attenuationColor="#681D30"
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
                <meshStandardMaterial color="#3c111d" roughness={0.68} />
              </mesh>
              <mesh position={st.antherPos} rotation={st.antherRot} scale={[0.022, 0.018, 0.068]}>
                <sphereGeometry args={[1, 10, 8]} />
                <meshStandardMaterial color="#5e372e" roughness={0.9} />
              </mesh>
            </group>
          ))}

          <mesh geometry={styleGeo}>
            <meshStandardMaterial color="#2c171d" roughness={0.6} />
          </mesh>
          <mesh position={[0.03, 0.87, 0.2]} scale={[0.042, 0.032, 0.042]}>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#33111c" roughness={0.82} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
