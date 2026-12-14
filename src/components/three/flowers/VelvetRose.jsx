import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getBotanicalTextureSet } from '../../../utils/botanicalTextures.js';
import { mulberry32 } from '../../../utils/noise.js';
import { buildBouquetStemGeometry, createRosePetalGeometry } from '../petalGeometry.js';
import WaterDroplets from '../WaterDroplets.jsx';

export default function VelvetRose({
  flowerId = 'rose',
  variant = 'mauve',
  tieOrigin = [0, -0.82, -0.04],
  relHead = [0.28, 1.24, 0.28],
  headRotation = [0.42, -0.35, -0.2],
  waistOffset = [0.02, 0.03],
  lowerSplay = [-0.08, -0.06],
  bow = [0.05, 0.04],
  scale = 0.94,
  petalCount = 34,
  baseOpen = 0.14,
  seedOffset = 0,
  bloomed = false,
  onSelect,
  phaseOffset = 1.4,
  isMobile = false,
}) {
  const pivotRef = useRef();
  const petalRefs = useRef([]);
  const bloomProgress = useRef(baseOpen);

  const texPreset = variant === 'blush' ? 'dusty-blush-rose' : 'wine-rose';
  const roseSheen = variant === 'blush' ? '#e8c0be' : '#cf8a90';
  const roseAtten = variant === 'blush' ? '#b36d70' : '#853640';
  const petalTex = useMemo(() => getBotanicalTextureSet(texPreset, isMobile ? 256 : 384), [texPreset, isMobile]);
  const stemTex = useMemo(() => getBotanicalTextureSet('foliage-dark', 256), []);

  const { petals, sepals } = useMemo(() => {
    const rand = mulberry32(8217 + seedOffset * 97);
    const totalPetals = isMobile ? Math.min(petalCount, 22) : petalCount;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const petalItems = [];

    const uSegs = isMobile ? 12 : 16;
    const vSegs = isMobile ? 16 : 20;

    for (let i = 0; i < totalPetals; i++) {
      const t = i / (totalPetals - 1);
      const theta = i * goldenAngle + (rand() - 0.5) * 0.11;

      // Tightly furled spiral heart cone for i < 6, expanding smoothly into sculpted outer guard petals
      const isHeart = t < 0.22;
      const radius = isHeart ? 0.01 + t * 0.16 : 0.045 + Math.pow(t - 0.12, 0.9) * 0.21;
      const baseTilt = isHeart
        ? 0.04 + t * 0.72
        : 0.2 + Math.pow((t - 0.15) / 0.85, 0.88) * 0.96;
      const maxOpenTilt = baseTilt + 0.08 + t * 0.36;
      const yOffset = (1 - t) * 0.11;

      const width = 0.26 + t * 0.54 + (rand() - 0.5) * 0.035;
      const height = 0.44 + t * 0.42 + (rand() - 0.5) * 0.035;
      const cupDepth = 0.16 + (1 - Math.abs(t - 0.42)) * 0.14;
      const curlOut = isHeart ? 0.01 : 0.03 + Math.pow(t, 1.5) * 0.22;
      const wingRoll = isHeart ? 0.008 : 0.02 + Math.pow(t, 1.6) * 0.15;

      const { geometry, sampleSurface } = createRosePetalGeometry({
        width,
        height,
        cupDepth,
        curlOut,
        wingRoll,
        ruffle: 0.004 + t * 0.007,
        seed: i * 1.37 + 0.5 + seedOffset,
        uSegs,
        vSegs,
      });

      const localDrops = [];
      if (i >= Math.floor(totalPetals * 0.58) && rand() > (isMobile ? 0.62 : 0.45)) {
        const dropCount = 1;
        for (let d = 0; d < dropCount; d++) {
          const u = 0.28 + rand() * 0.44;
          const v = 0.56 + rand() * 0.32;
          const { position: localP, normal: localN } = sampleSurface(u, v);
          localDrops.push({
            position: localP,
            normal: localN.clone().negate(),
            radius: 0.008 + rand() * 0.008,
            flatten: 0.58,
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
        twistZ: (rand() - 0.5) * 0.08,
        scaleY: 0.96 + rand() * 0.08,
        droplets: localDrops,
      });
    }

    const sepalItems = [];
    for (let s = 0; s < 5; s++) {
      const theta = (s / 5) * Math.PI * 2 + 0.3;
      const { geometry } = createRosePetalGeometry({
        width: 0.16,
        height: 0.56,
        cupDepth: 0.05,
        curlOut: 0.28,
        wingRoll: 0.04,
        ruffle: 0.018,
        seed: s + 40 + seedOffset,
        uSegs: 12,
        vSegs: 16,
      });
      sepalItems.push({ geometry, theta });
    }

    return { petals: petalItems, sepals: sepalItems };
  }, [isMobile, seedOffset, petalCount]);

  const { stemGeo, thornPositions } = useMemo(() => {
    const { geometry, curve } = buildBouquetStemGeometry({
      relHead,
      waistOffset,
      lowerSplay,
      bow,
      baseRadius: 0.024,
      tipRadius: 0.017,
    });
    const t1 = curve.getPointAt(0.76);
    const t2 = curve.getPointAt(0.86);
    return {
      stemGeo: geometry,
      thornPositions: [
        { pos: [t1.x + 0.024, t1.y, t1.z], rot: [0.2, 0, -1.1] },
        { pos: [t2.x - 0.022, t2.y, t2.z + 0.01], rot: [0.1, 0.4, 1.1] },
      ],
    };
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
      {/* Hand-tied bouquet stem + thorns */}
      <mesh geometry={stemGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          map={stemTex.map}
          normalMap={stemTex.normalMap}
          roughnessMap={stemTex.roughnessMap}
          roughness={0.58}
        />
      </mesh>
      {thornPositions.map((th, i) => (
        <mesh key={`thorn-${i}`} position={th.pos} rotation={th.rot}>
          <coneGeometry args={[0.012, 0.048, 6]} />
          <meshStandardMaterial color="#1d3522" roughness={0.58} />
        </mesh>
      ))}

      {/* Floral Head */}
      <group position={relHead} rotation={headRotation} scale={scale}>
        {/* Swollen hypanthium receptacle */}
        <mesh position={[0, -0.02, 0]} scale={[1.12, 1.38, 1.12]} castShadow>
          <sphereGeometry args={[0.095, 16, 14]} />
          <meshPhysicalMaterial map={stemTex.map} normalMap={stemTex.normalMap} roughness={0.62} />
        </mesh>

        {/* Tight deep-crimson central bud core */}
        <mesh position={[0, 0.24, 0]} scale={[0.75, 1.45, 0.75]}>
          <sphereGeometry args={[0.065, 12, 10]} />
          <meshStandardMaterial color={variant === 'blush' ? '#853f46' : '#5e1d27'} roughness={0.8} />
        </mesh>

        {sepals.map((sep, idx) => (
          <group key={`sepal-${idx}`} rotation={[0, sep.theta, 0]} position={[0, 0.01, 0]}>
            <mesh geometry={sep.geometry} rotation={[1.68, 0, 0]} castShadow>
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
                    normalScale={new THREE.Vector2(1.05, 1.05)}
                    roughnessMap={petalTex.roughnessMap}
                    roughness={0.84}
                    metalness={0.0}
                    sheen={1.0}
                    sheenColor={roseSheen}
                    sheenRoughness={0.64}
                    clearcoat={0.03}
                    clearcoatRoughness={0.72}
                    transmission={0.05}
                    thickness={0.18}
                    attenuationColor={roseAtten}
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
