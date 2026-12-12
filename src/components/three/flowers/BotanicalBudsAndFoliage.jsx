import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getBotanicalTextureSet } from '../../../utils/botanicalTextures.js';
import { mulberry32 } from '../../../utils/noise.js';
import {
  buildBouquetStemGeometry,
  createLeafGeometry,
  createRosePetalGeometry,
  createTaperedStemGeometry,
} from '../petalGeometry.js';
import WaterDroplets from '../WaterDroplets.jsx';

export default function BotanicalBudsAndFoliage({
  tieOrigin = [0, -0.82, -0.04],
  isMobile = false,
}) {
  const groupRef = useRef();
  const foliageTex = useMemo(() => getBotanicalTextureSet('foliage-dark', isMobile ? 256 : 512), [isMobile]);
  const roseTex = useMemo(() => getBotanicalTextureSet('wine-rose', isMobile ? 256 : 384), [isMobile]);
  const callaTex = useMemo(() => getBotanicalTextureSet('calla-spathe', isMobile ? 256 : 384), [isMobile]);

  const { leaves, eucalyptusSprays, buds, ribbonBands, ribbonTails } = useMemo(() => {
    const rand = mulberry32(3147);

    // 14 radial collar leaves cradling the entire bouquet dome
    const leafConfigs = [
      // Upper-back crown collar
      { pos: [-0.14, 0.28, -0.14], rot: [-0.28, 2.95, 0.08], width: 0.4, length: 2.05, arch: 0.54, seed: 1 },
      { pos: [0.16, 0.26, -0.14], rot: [-0.26, -2.85, -0.08], width: 0.38, length: 1.98, arch: 0.58, seed: 2 },
      { pos: [0.0, 0.3, -0.18], rot: [-0.32, 3.12, 0.0], width: 0.42, length: 2.12, arch: 0.48, seed: 10 },
      // Mid-outer sweeping collar (left & right)
      { pos: [-0.16, 0.16, 0.0], rot: [-0.04, -1.25, -0.22], width: 0.36, length: 1.72, arch: 0.72, seed: 3 },
      { pos: [0.18, 0.16, 0.0], rot: [-0.04, 1.25, 0.22], width: 0.36, length: 1.72, arch: 0.72, seed: 4 },
      { pos: [-0.14, 0.2, -0.08], rot: [-0.14, -2.05, -0.16], width: 0.32, length: 1.82, arch: 0.65, seed: 8 },
      { pos: [0.14, 0.2, -0.08], rot: [-0.14, 2.05, 0.16], width: 0.32, length: 1.82, arch: 0.65, seed: 9 },
      // Lower bouquet skirt framing the blooms directly above the ribbon wrap
      { pos: [-0.13, 0.08, 0.08], rot: [0.22, -0.78, -0.16], width: 0.34, length: 1.38, arch: 0.88, seed: 5 },
      { pos: [0.14, 0.08, 0.09], rot: [0.2, 0.8, 0.16], width: 0.34, length: 1.36, arch: 0.86, seed: 6 },
      { pos: [-0.05, 0.06, 0.12], rot: [0.32, -0.28, -0.08], width: 0.32, length: 1.18, arch: 0.94, seed: 7 },
      { pos: [0.06, 0.06, 0.12], rot: [0.3, 0.32, 0.08], width: 0.3, length: 1.15, arch: 0.95, seed: 11 },
      { pos: [-0.1, 0.12, 0.05], rot: [0.12, -1.55, -0.2], width: 0.28, length: 1.48, arch: 0.78, seed: 12 },
      { pos: [0.11, 0.12, 0.05], rot: [0.12, 1.55, 0.2], width: 0.28, length: 1.48, arch: 0.78, seed: 13 },
      { pos: [0.0, 0.16, -0.1], rot: [-0.22, 0.05, 0.0], width: 0.34, length: 1.65, arch: 0.62, seed: 14 },
    ];

    const leafItems = leafConfigs.map((cfg, idx) => {
      const { geometry, sampleSurface } = createLeafGeometry({
        width: cfg.width,
        length: cfg.length,
        arch: cfg.arch,
        twist: (rand() - 0.5) * 0.24,
        seed: cfg.seed,
        uSegs: isMobile ? 10 : 14,
        vSegs: isMobile ? 18 : 26,
      });

      const drops = [];
      if (idx < 8) {
        const count = isMobile ? 1 : 2;
        for (let d = 0; d < count; d++) {
          const u = 0.28 + rand() * 0.44;
          const v = 0.34 + rand() * 0.44;
          const { position: pos, normal } = sampleSurface(u, v);
          drops.push({
            position: pos,
            normal: normal.clone().negate(),
            radius: 0.011 + rand() * 0.014,
            flatten: 0.58,
            stretch: 1.18,
          });
        }
      }

      return { ...cfg, geometry, droplets: drops };
    });

    // 4 delicate dark eucalyptus-style botanical sprays around bouquet perimeter
    const sprayDefs = [
      { relTip: [-0.88, 1.38, -0.08], waist: [-0.05, -0.02], splay: [0.06, 0.02], bow: [-0.14, -0.03] },
      { relTip: [0.86, 1.34, -0.06], waist: [0.05, -0.02], splay: [-0.06, 0.02], bow: [0.14, -0.02] },
      { relTip: [-0.74, 0.78, 0.18], waist: [-0.04, 0.02], splay: [0.05, -0.04], bow: [-0.12, 0.05] },
      { relTip: [0.76, 0.76, 0.16], waist: [0.04, 0.02], splay: [-0.05, -0.04], bow: [0.12, 0.04] },
    ];

    const smallLeafGeo = createLeafGeometry({
      width: 0.16,
      length: 0.28,
      arch: 0.35,
      twist: 0.05,
      seed: 22,
      uSegs: 8,
      vSegs: 12,
    }).geometry;

    const sprays = sprayDefs.map((sp) => {
      const { geometry, curve } = buildBouquetStemGeometry({
        relHead: sp.relTip,
        waistOffset: sp.waist,
        lowerSplay: sp.splay,
        bow: sp.bow,
        baseRadius: 0.016,
        tipRadius: 0.008,
      });

      const pairedLeaves = [];
      for (let k = 0; k < 6; k++) {
        const t = 0.54 + k * 0.082;
        const pt = curve.getPointAt(Math.min(0.98, t));
        const sc = 0.85 - k * 0.07;
        pairedLeaves.push({
          pos: [pt.x, pt.y, pt.z],
          rotLeft: [0.35, -0.8 + k * 0.15, 0.45],
          rotRight: [0.35, 0.8 - k * 0.15, -0.45],
          scale: sc,
        });
      }
      return { stemGeo: geometry, pairedLeaves, leafGeo: smallLeafGeo };
    });

    const buildRoseBud = (seedBase) => {
      const petals = [];
      for (let i = 0; i < 7; i++) {
        const { geometry } = createRosePetalGeometry({
          width: 0.2 + (i / 7) * 0.07,
          height: 0.42,
          cupDepth: 0.14,
          curlOut: 0.01,
          ruffle: 0.008,
          seed: seedBase + i,
          uSegs: 10,
          vSegs: 14,
        });
        petals.push({
          geometry,
          theta: i * 2.399,
          tilt: 0.04 + (i / 7) * 0.16,
        });
      }
      return petals;
    };

    const plumBudGeo = createRosePetalGeometry({
      width: 0.22,
      height: 0.58,
      cupDepth: 0.16,
      curlOut: -0.04,
      ruffle: 0.006,
      seed: 91,
      uSegs: 12,
      vSegs: 16,
    }).geometry;

    // 5 tightly furled buds filling out the bouquet silhouette
    const budConfigs = [
      {
        type: 'rose',
        relHead: [-0.68, 1.24, 0.12],
        rot: [0.26, 0.38, 0.4],
        waistOffset: [-0.04, 0.02],
        lowerSplay: [0.09, -0.05],
        bow: [-0.09, 0.03],
        petals: buildRoseBud(70),
      },
      {
        type: 'rose',
        relHead: [0.66, 1.22, 0.1],
        rot: [0.22, -0.38, -0.38],
        waistOffset: [0.04, 0.02],
        lowerSplay: [-0.09, -0.04],
        bow: [0.09, 0.02],
        petals: buildRoseBud(110),
      },
      {
        type: 'plum',
        relHead: [-0.28, 1.62, -0.08],
        rot: [0.1, 0.35, 0.24],
        waistOffset: [-0.02, -0.02],
        lowerSplay: [0.04, 0.06],
        bow: [-0.05, -0.02],
        geo: plumBudGeo,
      },
      {
        type: 'plum',
        relHead: [0.42, 1.56, -0.1],
        rot: [0.1, -0.4, -0.24],
        waistOffset: [0.03, -0.02],
        lowerSplay: [-0.05, 0.06],
        bow: [0.06, -0.02],
        geo: plumBudGeo,
      },
      {
        type: 'rose',
        relHead: [0.58, 0.72, 0.24],
        rot: [0.54, -0.58, -0.42],
        waistOffset: [0.04, 0.03],
        lowerSplay: [-0.06, -0.06],
        bow: [0.08, 0.05],
        petals: buildRoseBud(150),
      },
    ].map((b) => ({
      ...b,
      stemGeo: buildBouquetStemGeometry({
        relHead: b.relHead,
        waistOffset: b.waistOffset,
        lowerSplay: b.lowerSplay,
        bow: b.bow,
        baseRadius: 0.024,
        tipRadius: 0.015,
      }).geometry,
    }));

    // Refined dark wine-velvet ribbon wrap around the tied waist
    const bands = [];
    for (let k = 0; k < 5; k++) {
      const y = -0.18 + k * 0.055;
      const r = 0.145 + Math.sin((k / 4) * Math.PI) * 0.012;
      bands.push({ y, r, tilt: (k - 2) * 0.038 });
    }

    const tail1Pts = [
      new THREE.Vector3(-0.1, -0.08, 0.13),
      new THREE.Vector3(-0.22, -0.42, 0.22),
      new THREE.Vector3(-0.32, -0.82, 0.18),
      new THREE.Vector3(-0.36, -1.28, 0.1),
    ];
    const tail2Pts = [
      new THREE.Vector3(-0.04, -0.1, 0.14),
      new THREE.Vector3(0.06, -0.46, 0.23),
      new THREE.Vector3(0.14, -0.88, 0.17),
      new THREE.Vector3(0.18, -1.36, 0.08),
    ];

    const ribbonTail1 = createTaperedStemGeometry(tail1Pts, 0.032, 0.022, 22, 6).geometry;
    const ribbonTail2 = createTaperedStemGeometry(tail2Pts, 0.028, 0.02, 22, 6).geometry;

    return {
      leaves: leafItems,
      eucalyptusSprays: sprays,
      buds: budConfigs,
      ribbonBands: bands,
      ribbonTails: [ribbonTail1, ribbonTail2],
    };
  }, [isMobile]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.z = Math.sin(t * 0.27 + 0.8) * 0.012;
      groupRef.current.rotation.x = Math.cos(t * 0.21 + 0.4) * 0.009;
    }
  });

  return (
    <group ref={groupRef} position={tieOrigin}>
      {/* Dark Wine-Velvet Bouquet Waist Wrap */}
      {ribbonBands.map((band, i) => (
        <mesh
          key={`band-${i}`}
          position={[0, band.y, 0]}
          rotation={[Math.PI * 0.5 + band.tilt, 0, band.tilt * 0.5]}
          castShadow
          receiveShadow
        >
          <torusGeometry args={[band.r, 0.034, 12, 32]} />
          <meshPhysicalMaterial
            color="#2b0914"
            roughness={0.68}
            sheen={0.92}
            sheenColor="#681D30"
            sheenRoughness={0.55}
          />
        </mesh>
      ))}
      {ribbonTails.map((geo, i) => (
        <mesh key={`tail-${i}`} geometry={geo} scale={[1.45, 1, 0.4]}>
          <meshPhysicalMaterial
            color="#250811"
            roughness={0.66}
            sheen={0.88}
            sheenColor="#681D30"
            sheenRoughness={0.55}
          />
        </mesh>
      ))}

      {/* Collar of Arching Dark Foliage */}
      {leaves.map((leaf, idx) => (
        <group key={`leaf-${idx}`} position={leaf.pos} rotation={leaf.rot}>
          <mesh geometry={leaf.geometry} castShadow receiveShadow>
            <meshPhysicalMaterial
              map={foliageTex.map}
              normalMap={foliageTex.normalMap}
              normalScale={new THREE.Vector2(0.8, 0.8)}
              roughnessMap={foliageTex.roughnessMap}
              roughness={0.46}
              clearcoat={0.22}
              clearcoatRoughness={0.38}
              sheen={0.3}
              sheenColor="#341722"
              side={THREE.DoubleSide}
            />
          </mesh>
          {leaf.droplets.length > 0 && (
            <WaterDroplets droplets={leaf.droplets} segments={isMobile ? 8 : 11} />
          )}
        </group>
      ))}

      {/* Delicate Dark Eucalyptus Sprays */}
      {eucalyptusSprays.map((spray, sIdx) => (
        <group key={`spray-${sIdx}`}>
          <mesh geometry={spray.stemGeo}>
            <meshStandardMaterial color="#101511" roughness={0.65} />
          </mesh>
          {spray.pairedLeaves.map((pair, pIdx) => (
            <group key={`pair-${pIdx}`} position={pair.pos} scale={pair.scale}>
              <mesh geometry={spray.leafGeo} rotation={pair.rotLeft}>
                <meshPhysicalMaterial
                  map={foliageTex.map}
                  normalMap={foliageTex.normalMap}
                  roughness={0.52}
                  sheen={0.35}
                  sheenColor="#382333"
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh geometry={spray.leafGeo} rotation={pair.rotRight}>
                <meshPhysicalMaterial
                  map={foliageTex.map}
                  normalMap={foliageTex.normalMap}
                  roughness={0.52}
                  sheen={0.35}
                  sheenColor="#382333"
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Unopened Buds */}
      {buds.map((bud, idx) => (
        <group key={`bud-${idx}`}>
          <mesh geometry={bud.stemGeo} castShadow>
            <meshPhysicalMaterial map={foliageTex.map} normalMap={foliageTex.normalMap} roughness={0.56} />
          </mesh>
          <group position={bud.relHead} rotation={bud.rot}>
            {bud.type === 'rose' ? (
              <>
                <mesh position={[0, -0.03, 0]} scale={[1, 1.3, 1]}>
                  <sphereGeometry args={[0.062, 12, 10]} />
                  <meshStandardMaterial color="#121713" roughness={0.6} />
                </mesh>
                {bud.petals.map((bp, i) => (
                  <group key={`bp-${i}`} rotation={[0, bp.theta, 0]}>
                    <mesh geometry={bp.geometry} rotation={[bp.tilt, 0, 0]} castShadow>
                      <meshPhysicalMaterial
                        map={roseTex.map}
                        normalMap={roseTex.normalMap}
                        roughness={0.82}
                        sheen={0.88}
                        sheenColor="#681D30"
                        side={THREE.DoubleSide}
                      />
                    </mesh>
                  </group>
                ))}
              </>
            ) : (
              [0, 1, 2].map((k) => (
                <mesh
                  key={`plum-b-${k}`}
                  geometry={bud.geo}
                  rotation={[0.08, (k * Math.PI * 2) / 3, 0]}
                  castShadow
                >
                  <meshPhysicalMaterial
                    map={callaTex.map}
                    normalMap={callaTex.normalMap}
                    roughness={0.48}
                    clearcoat={0.28}
                    sheen={0.5}
                    sheenColor="#4f1628"
                    side={THREE.DoubleSide}
                  />
                </mesh>
              ))
            )}
          </group>
        </group>
      ))}
    </group>
  );
}
