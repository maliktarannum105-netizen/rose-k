import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getBotanicalTextureSet } from '../../../utils/botanicalTextures.js';
import { mulberry32 } from '../../../utils/noise.js';
import { buildBouquetStemGeometry, createIrisPetalGeometry } from '../petalGeometry.js';
import WaterDroplets from '../WaterDroplets.jsx';

export default function BlackIris({
  flowerId = 'iris',
  tieOrigin = [0, -1.05, -0.06],
  relHead = [0.05, 1.78, -0.06],
  headRotation = [0.16, -0.25, -0.05],
  waistOffset = [0.0, -0.02],
  lowerSplay = [-0.03, 0.08],
  bow = [0.03, -0.03],
  scale = 0.84,
  bloomed = false,
  onSelect,
  phaseOffset = 2.6,
  isMobile = false,
}) {
  const pivotRef = useRef();
  const standardRefs = useRef([]);
  const fallRefs = useRef([]);
  const bloomProgress = useRef(0);

  const stdTex = useMemo(() => getBotanicalTextureSet('iris-standard', isMobile ? 384 : 512), [isMobile]);
  const fallTex = useMemo(() => getBotanicalTextureSet('iris-fall', isMobile ? 384 : 512), [isMobile]);
  const stemTex = useMemo(() => getBotanicalTextureSet('foliage-dark', isMobile ? 256 : 512), [isMobile]);

  const { standards, falls, beardTufts } = useMemo(() => {
    const rand = mulberry32(5521);
    const stdList = [];
    const fallList = [];

    const uSegs = isMobile ? 18 : 24;
    const vSegs = isMobile ? 24 : 32;

    for (let i = 0; i < 3; i++) {
      const stdAngle = (i / 3) * Math.PI * 2 + 0.15;
      const { geometry: stdGeo, sampleSurface: sampleStd } = createIrisPetalGeometry({
        variant: 'standard',
        width: 0.54,
        length: 0.98,
        seed: 10 + i * 2.1,
        uSegs,
        vSegs,
      });

      const stdDrops = [];
      for (let d = 0; d < (isMobile ? 2 : 3); d++) {
        const u = 0.3 + rand() * 0.4;
        const v = 0.45 + rand() * 0.38;
        const { position: pos, normal } = sampleStd(u, v);
        stdDrops.push({
          position: pos,
          normal: normal.clone().negate(),
          radius: 0.011 + rand() * 0.012,
          flatten: 0.62,
          stretch: 1.15,
        });
      }

      stdList.push({ geometry: stdGeo, angle: stdAngle, droplets: stdDrops });

      const fallAngle = stdAngle + Math.PI / 3;
      const { geometry: fallGeo, sampleSurface: sampleFall } = createIrisPetalGeometry({
        variant: 'fall',
        width: 0.64,
        length: 1.06,
        seed: 20 + i * 2.7,
        uSegs,
        vSegs,
      });

      const fallDrops = [];
      for (let d = 0; d < (isMobile ? 2 : 4); d++) {
        const u = 0.25 + rand() * 0.5;
        const v = 0.28 + rand() * 0.52;
        const { position: pos, normal } = sampleFall(u, v);
        fallDrops.push({
          position: pos,
          normal: normal.clone().negate(),
          radius: 0.012 + rand() * 0.015,
          flatten: 0.58,
          stretch: 1.18,
        });
      }

      fallList.push({ geometry: fallGeo, angle: fallAngle, droplets: fallDrops });
    }

    const tufts = [];
    for (let k = 0; k < 10; k++) {
      const t = k / 9;
      tufts.push({
        pos: [0, 0.05 + Math.sin(t * Math.PI * 0.6) * 0.06, 0.14 + t * 0.26],
        scale: 0.8 + Math.sin(t * Math.PI) * 0.4,
      });
    }

    return { standards: stdList, falls: fallList, beardTufts: tufts };
  }, [isMobile]);

  const stemGeo = useMemo(() => {
    return buildBouquetStemGeometry({
      relHead,
      waistOffset,
      lowerSplay,
      bow,
      baseRadius: 0.036,
      tipRadius: 0.024,
    }).geometry;
  }, [relHead, waistOffset, lowerSplay, bow]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const target = bloomed ? 1 : 0;
    bloomProgress.current = THREE.MathUtils.lerp(bloomProgress.current, target, Math.min(1, delta * 1.25));
    const b = bloomProgress.current;

    if (pivotRef.current) {
      pivotRef.current.rotation.z = Math.sin(t * 0.29 + phaseOffset) * 0.018;
      pivotRef.current.rotation.x = Math.cos(t * 0.23 + phaseOffset) * 0.014;
    }

    standards.forEach((_, i) => {
      const ref = standardRefs.current[i];
      if (!ref) return;
      const sway = Math.sin(t * 0.6 + i * 1.1) * 0.015;
      ref.rotation.x = -0.14 + b * 0.18 + sway;
    });

    falls.forEach((_, i) => {
      const ref = fallRefs.current[i];
      if (!ref) return;
      const sway = Math.cos(t * 0.55 + i * 1.1) * 0.014;
      ref.rotation.x = 0.06 - b * 0.16 + sway;
    });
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
          roughness={0.54}
        />
      </mesh>

      <group position={relHead} rotation={headRotation} scale={scale}>
        <mesh position={[0, -0.14, 0]} scale={[1.1, 2.2, 1.1]} rotation={[0.08, 0.4, 0]}>
          <coneGeometry args={[0.068, 0.26, 12, 1, true]} />
          <meshStandardMaterial color="#380d1e" roughness={0.76} side={THREE.DoubleSide} />
        </mesh>

        {standards.map((std, i) => (
          <group key={`std-${i}`} rotation={[0, std.angle, 0]} position={[0, 0.06, 0]}>
            <group ref={(el) => (standardRefs.current[i] = el)} rotation={[-0.14, 0, 0]}>
              <mesh geometry={std.geometry} castShadow receiveShadow>
                <meshPhysicalMaterial
                  map={stdTex.map}
                  normalMap={stdTex.normalMap}
                  normalScale={new THREE.Vector2(0.85, 0.85)}
                  roughnessMap={stdTex.roughnessMap}
                  roughness={0.74}
                  sheen={0.92}
                  sheenColor="#7a193b"
                  sheenRoughness={0.54}
                  transmission={0.1}
                  thickness={0.16}
                  attenuationColor="#4f0d25"
                  side={THREE.DoubleSide}
                />
              </mesh>
              <WaterDroplets droplets={std.droplets} segments={isMobile ? 9 : 12} />
            </group>
          </group>
        ))}

        {falls.map((fall, i) => (
          <group key={`fall-${i}`} rotation={[0, fall.angle, 0]} position={[0, 0.02, 0]}>
            <group ref={(el) => (fallRefs.current[i] = el)} rotation={[0.06, 0, 0]}>
              <mesh geometry={fall.geometry} castShadow receiveShadow>
                <meshPhysicalMaterial
                  map={fallTex.map}
                  normalMap={fallTex.normalMap}
                  normalScale={new THREE.Vector2(0.95, 0.95)}
                  roughnessMap={fallTex.roughnessMap}
                  roughness={0.82}
                  sheen={0.98}
                  sheenColor="#6e1434"
                  sheenRoughness={0.58}
                  transmission={0.06}
                  thickness={0.2}
                  attenuationColor="#420a1f"
                  side={THREE.DoubleSide}
                />
              </mesh>

              {beardTufts.map((tuft, k) => (
                <mesh
                  key={`beard-${k}`}
                  position={tuft.pos}
                  scale={[0.018 * tuft.scale, 0.022 * tuft.scale, 0.026 * tuft.scale]}
                >
                  <sphereGeometry args={[1, 6, 6]} />
                  <meshStandardMaterial
                    color="#d4982a"
                    emissive="#2e1a03"
                    emissiveIntensity={0.2}
                    roughness={0.78}
                  />
                </mesh>
              ))}

              <WaterDroplets droplets={fall.droplets} segments={isMobile ? 9 : 12} />
            </group>
          </group>
        ))}
      </group>
    </group>
  );
}
