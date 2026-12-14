import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getBotanicalTextureSet } from '../../../utils/botanicalTextures.js';
import { mulberry32 } from '../../../utils/noise.js';
import { buildBouquetStemGeometry, createCallaSpatheGeometry } from '../petalGeometry.js';
import WaterDroplets from '../WaterDroplets.jsx';

export default function CallaLily({
  flowerId = 'calla',
  tieOrigin = [0, -1.05, -0.06],
  relHead = [-0.46, 1.46, 0.1],
  headRotation = [0.22, 0.56, 0.36],
  waistOffset = [-0.03, 0.02],
  lowerSplay = [0.1, -0.08],
  bow = [-0.06, 0.04],
  scale = 0.86,
  bloomed = false,
  onSelect,
  phaseOffset = 0,
  isMobile = false,
}) {
  const pivotRef = useRef();
  const headRef = useRef();
  const bloomProgress = useRef(0);

  const spatheTex = useMemo(() => getBotanicalTextureSet('calla-spathe', isMobile ? 384 : 512), [isMobile]);
  const stemTex = useMemo(() => getBotanicalTextureSet('foliage-dark', isMobile ? 256 : 512), [isMobile]);

  const { spatheGeo, droplets } = useMemo(() => {
    const { geometry, sampleSurface } = createCallaSpatheGeometry({
      height: 1.65,
      baseRadius: 0.08,
      flareRadius: 0.52,
      seed: 2.3,
      uSegs: isMobile ? 36 : 48,
      vSegs: isMobile ? 32 : 42,
    });

    const rand = mulberry32(4109);
    const drops = [];
    const count = isMobile ? 12 : 18;
    for (let i = 0; i < count; i++) {
      const u = 0.16 + rand() * 0.68;
      const v = 0.44 + rand() * 0.5;
      const { position: pos, normal } = sampleSurface(u, v);
      drops.push({
        position: pos,
        normal: normal.clone().negate(),
        radius: 0.012 + rand() * 0.016,
        flatten: 0.58 + rand() * 0.16,
        stretch: 1.05 + rand() * 0.25,
      });
    }
    return { spatheGeo: geometry, droplets: drops };
  }, [isMobile]);

  const stemGeo = useMemo(() => {
    return buildBouquetStemGeometry({
      relHead,
      waistOffset,
      lowerSplay,
      bow,
      baseRadius: 0.042,
      tipRadius: 0.03,
    }).geometry;
  }, [relHead, waistOffset, lowerSplay, bow]);

  const spadixGeo = useMemo(() => {
    const geo = new THREE.CylinderGeometry(0.022, 0.04, 0.84, 16, 16);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = (y + 0.42) / 0.84;
      const taper = Math.sin(t * Math.PI * 0.88 + 0.25);
      pos.setX(i, pos.getX(i) * (0.55 + 0.55 * taper));
      pos.setZ(i, pos.getZ(i) * (0.55 + 0.55 * taper));
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const target = bloomed ? 1 : 0;
    bloomProgress.current = THREE.MathUtils.lerp(bloomProgress.current, target, Math.min(1, delta * 1.4));

    if (pivotRef.current) {
      pivotRef.current.rotation.z = Math.sin(t * 0.36 + phaseOffset) * 0.018;
      pivotRef.current.rotation.x = Math.cos(t * 0.28 + phaseOffset) * 0.014;
    }
    if (headRef.current) {
      const b = bloomProgress.current;
      headRef.current.scale.set(
        scale * (1 + b * 0.085),
        scale * (1 + b * 0.03),
        scale * (1 + b * 0.085)
      );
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
          roughness={0.55}
          clearcoat={0.18}
          clearcoatRoughness={0.45}
        />
      </mesh>

      {/* Floral Head */}
      <group ref={headRef} position={relHead} rotation={headRotation} scale={scale}>
        <mesh geometry={spatheGeo} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={spatheTex.map}
            normalMap={spatheTex.normalMap}
            normalScale={new THREE.Vector2(0.75, 0.75)}
            roughnessMap={spatheTex.roughnessMap}
            roughness={0.44}
            metalness={0.02}
            sheen={0.72}
            sheenColor="#8a1530"
            sheenRoughness={0.46}
            clearcoat={0.4}
            clearcoatRoughness={0.28}
            transmission={0.09}
            thickness={0.26}
            attenuationColor="#6e0e25"
            attenuationDistance={0.42}
            side={THREE.DoubleSide}
          />
        </mesh>

        <mesh geometry={spadixGeo} position={[0, 0.54, -0.02]} rotation={[-0.08, 0, 0]} castShadow>
          <meshStandardMaterial
            color="#d49b35"
            emissive="#3a2204"
            emissiveIntensity={0.25}
            roughness={0.72}
            metalness={0.05}
          />
        </mesh>

        <WaterDroplets droplets={droplets} segments={isMobile ? 10 : 14} />
      </group>
    </group>
  );
}
