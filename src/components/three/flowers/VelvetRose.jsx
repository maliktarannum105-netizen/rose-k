import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getBotanicalTextureSet } from '../../../utils/botanicalTextures.js';
import { mulberry32 } from '../../../utils/noise.js';
import { buildBouquetStemGeometry, createRosePetalGeometry } from '../petalGeometry.js';
import WaterDroplets from '../WaterDroplets.jsx';

export default function VelvetRose({
  flowerId = 'rose',
  tieOrigin = [0, -1.05, -0.06],
  relHead = [0.28, 1.24, 0.28],
  headRotation = [0.42, -0.35, -0.2],
  waistOffset = [0.02, 0.03],
  lowerSplay = [-0.08, -0.06],
  bow = [0.05, 0.04],
  scale = 0.94,
  petalCount = 24,
  baseOpen = 0,
  seedOffset = 0,
  bloomed = false,
  onSelect,
  phaseOffset = 1.4,
  isMobile = false,
}) {
  const pivotRef = useRef();
  const petalRefs = useRef([]);
  const bloomProgress = useRef(baseOpen);

  const petalTex = useMemo(() => getBotanicalTextureSet('wine-rose', isMobile ? 384 : 512), [isMobile]);
  const stemTex = useMemo(() => getBotanicalTextureSet('foliage-dark', isMobile ? 256 : 512), [isMobile]);

  const { petals, sepals } = useMemo(() => {
    const rand = mulberry32(8217 + seedOffset * 97);
    const totalPetals = isMobile ? Math.min(petalCount, 20) : petalCount;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const petalItems = [];

    const uSegs = isMobile ? 18 : 24;
    const vSegs = isMobile ? 22 : 28;

    for (let i = 0; i < totalPetals; i++) {
      const t = i / (totalPetals - 1);
      const theta = i * goldenAngle + (rand() - 0.5) * 0.14;
      const radius = 0.02 + Math.pow(t, 0.85) * 0.19;
      const baseTilt = 0.14 + Math.pow(t, 0.92) * 0.84;
      const maxOpenTilt = baseTilt + 0.12 + t * 0.34;
      const yOffset = (1 - t) * 0.09;

      const width = 0.32 + t * 0.44 + (rand() - 0.5) * 0.04;
      const height = 0.46 + t * 0.36 + (rand() - 0.5) * 0.04;
      const cupDepth = 0.15 + (1 - Math.abs(t - 0.45)) * 0.12;
      const curlOut = 0.03 + Math.pow(t, 1.55) * 0.28;

      const { geometry, sampleSurface } = createRosePetalGeometry({
        width,
        height,
        cupDepth,
        curlOut,
        ruffle: 0.014 + t * 0.02,
        seed: i * 1.37 + 0.5 + seedOffset,
        uSegs,
        vSegs,
      });

      const localDrops = [];
      if (i >= 12 && rand() > (isMobile ? 0.52 : 0.34)) {
        const dropCount = i > 20 ? 2 : 1;
        for (let d = 0; d < dropCount; d++) {
          const u = 0.26 + rand() * 0.48;
          const v = 0.54 + rand() * 0.34;
          const { position: localP, normal: localN } = sampleSurface(u, v);
          localDrops.push({
            position: localP,
            normal: localN.clone().negate(),
            radius: 0.011 + rand() * 0.013,
            flatten: 0.62,
            stretch: 1.12,
          });
        }
      }

      petalItems.push({
        geometry,
        theta,
        position: [Math.sin(theta) * radius, yOffset, Math.cos(theta) * radius],
        baseTilt,
        maxOpenTilt,
        twistZ: (rand() - 0.5) * 0.09,
        scaleY: 0.96 + rand() * 0.08,
        droplets: localDrops,
      });
    }

    const sepalItems = [];
    for (let s = 0; s < 5; s++) {
      const theta = (s / 5) * Math.PI * 2 + 0.3;
      const { geometry } = createRosePetalGeometry({
        width: 0.16,
        height: 0.52,
        cupDepth: 0.05,
        curlOut: 0.24,
        ruffle: 0.015,
        seed: s + 40 + seedOffset,
        uSegs: 12,
        vSegs: 16,
      });
      sepalItems.push({ geometry, theta });
    }

    return { petals: petalItems, sepals: sepalItems };
  }, [isMobile, seedOffset, petalCount]);

  const stemGeo = useMemo(() => {
    return buildBouquetStemGeometry({
      relHead,
      waistOffset,
      lowerSplay,
      bow,
      baseRadius: 0.036,
      tipRadius: 0.026,
    }).geometry;
  }, [relHead, waistOffset, lowerSplay, bow]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const target = bloomed ? 1 : baseOpen;
    bloomProgress.current = THREE.MathUtils.lerp(bloomProgress.current, target, Math.min(1, delta * 1.15));
    const b = bloomProgress.current;

    if (pivotRef.current) {
      pivotRef.current.rotation.z = Math.sin(t * 0.31 + phaseOffset) * 0.018;
      pivotRef.current.rotation.x = Math.cos(t * 0.24 + phaseOffset) * 0.014;
    }

    for (let i = 0; i < petals.length; i++) {
      const pGroup = petalRefs.current[i];
      if (!pGroup) continue;
      const p = petals[i];
      const breathe = Math.sin(t * 0.55 + i * 0.35 + seedOffset) * 0.012;
      pGroup.rotation.x = THREE.MathUtils.lerp(p.baseTilt, p.maxOpenTilt, b) + breathe;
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
      {/* Hand-tied bouquet stem */}
      <mesh geometry={stemGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          map={stemTex.map}
          normalMap={stemTex.normalMap}
          roughnessMap={stemTex.roughnessMap}
          roughness={0.58}
        />
      </mesh>

      {/* Floral Head */}
      <group position={relHead} rotation={headRotation} scale={scale}>
        <mesh position={[0, -0.02, 0]} scale={[1.1, 1.35, 1.1]} castShadow>
          <sphereGeometry args={[0.095, 16, 14]} />
          <meshPhysicalMaterial map={stemTex.map} normalMap={stemTex.normalMap} roughness={0.62} />
        </mesh>

        {sepals.map((sep, idx) => (
          <group key={`sepal-${idx}`} rotation={[0, sep.theta, 0]} position={[0, 0.01, 0]}>
            <mesh geometry={sep.geometry} rotation={[1.65, 0, 0]} castShadow>
              <meshPhysicalMaterial
                map={stemTex.map}
                normalMap={stemTex.normalMap}
                roughness={0.64}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        ))}

        <group position={[0, 0.04, 0]}>
          {petals.map((p, idx) => (
            <group key={`petal-${idx}`} position={p.position} rotation={[0, p.theta, p.twistZ]}>
              <group
                ref={(el) => (petalRefs.current[idx] = el)}
                rotation={[p.baseTilt, 0, 0]}
                scale={[1, p.scaleY, 1]}
              >
                <mesh geometry={p.geometry} castShadow receiveShadow>
                  <meshPhysicalMaterial
                    map={petalTex.map}
                    normalMap={petalTex.normalMap}
                    normalScale={new THREE.Vector2(0.9, 0.9)}
                    roughnessMap={petalTex.roughnessMap}
                    roughness={0.86}
                    metalness={0.0}
                    sheen={0.95}
                    sheenColor="#8a263e"
                    sheenRoughness={0.66}
                    clearcoat={0.04}
                    clearcoatRoughness={0.7}
                    transmission={0.05}
                    thickness={0.18}
                    attenuationColor="#681D30"
                    attenuationDistance={0.35}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                {p.droplets.length > 0 && (
                  <WaterDroplets droplets={p.droplets} segments={isMobile ? 9 : 12} />
                )}
              </group>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}
