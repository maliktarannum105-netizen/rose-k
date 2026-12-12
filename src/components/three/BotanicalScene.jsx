import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import gsap from 'gsap';
import StudioLighting from './StudioLighting.jsx';
import CallaLily from './flowers/CallaLily.jsx';
import VelvetRose from './flowers/VelvetRose.jsx';
import BlackIris from './flowers/BlackIris.jsx';
import BurgundyLily from './flowers/BurgundyLily.jsx';
import BotanicalBudsAndFoliage from './flowers/BotanicalBudsAndFoliage.jsx';

const TIE_ORIGIN = [0, -0.82, -0.04];

// 3 curated editorial camera studies for smooth transitions
const STUDY_PRESETS = [
  {
    id: 'full',
    offset: new THREE.Vector3(0.12, 0.38, 1.0),
    target: new THREE.Vector3(0, 0.04, 0.1),
    distMultiplier: 1.0,
  },
  {
    id: 'heart',
    offset: new THREE.Vector3(-0.24, 0.34, 1.0),
    target: new THREE.Vector3(0.02, 0.24, 0.18),
    distMultiplier: 0.72,
  },
  {
    id: 'silhouette',
    offset: new THREE.Vector3(0.72, 0.26, 0.8),
    target: new THREE.Vector3(-0.02, 0.12, 0.08),
    distMultiplier: 0.88,
  },
];

export default function BotanicalScene({
  studyIndex = 0,
  bloomedFlowers,
  activeFlower,
  onSelectFlower,
  onFirstInteract,
  isMobile,
  revealed,
}) {
  const arrangementRef = useRef();
  const controlsRef = useRef();
  const { camera, size } = useThree();
  const hasPlayedIntro = useRef(false);

  // Responsive camera distance so the full bouquet occupies ~65-75% of mobile viewport
  const baseDistance = useMemo(() => {
    const aspect = Math.max(0.4, size.width / Math.max(1, size.height));
    const fovRad = THREE.MathUtils.degToRad(36);
    const neededHeight = isMobile ? 3.55 : 3.45;
    const neededWidth = isMobile ? 2.45 : 2.95;

    const distForHeight = (neededHeight * 0.5) / Math.tan(fovRad * 0.5);
    const hFov = 2 * Math.atan(Math.tan(fovRad * 0.5) * aspect);
    const distForWidth = (neededWidth * 0.5) / Math.tan(hFov * 0.5);

    return Math.max(distForHeight, distForWidth);
  }, [size.width, size.height, isMobile]);

  useEffect(() => {
    const preset = STUDY_PRESETS[studyIndex] || STUDY_PRESETS[0];
    const dir = preset.offset.clone().normalize();
    const targetCamPos = preset.target.clone().addScaledVector(dir, baseDistance * preset.distMultiplier);

    if (!hasPlayedIntro.current) {
      hasPlayedIntro.current = true;
      camera.position.copy(
        preset.target.clone().addScaledVector(dir, baseDistance * 1.18)
      );
      if (controlsRef.current) {
        controlsRef.current.target.copy(preset.target);
        controlsRef.current.update();
      }
      gsap.to(camera.position, {
        x: targetCamPos.x,
        y: targetCamPos.y,
        z: targetCamPos.z,
        duration: 3.1,
        ease: 'power2.out',
      });
      return;
    }

    gsap.to(camera.position, {
      x: targetCamPos.x,
      y: targetCamPos.y,
      z: targetCamPos.z,
      duration: 2.2,
      ease: 'power2.inOut',
    });

    if (controlsRef.current) {
      gsap.to(controlsRef.current.target, {
        x: preset.target.x,
        y: preset.target.y,
        z: preset.target.z,
        duration: 2.2,
        ease: 'power2.inOut',
      });
    }
  }, [studyIndex, baseDistance, camera]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (arrangementRef.current) {
      arrangementRef.current.rotation.y = Math.sin(t * 0.14) * 0.08;
      arrangementRef.current.position.y = Math.sin(t * 0.25) * 0.016;
    }
  });

  const handleFlowerClick = (id) => {
    onFirstInteract?.();
    onSelectFlower?.(id);
  };

  return (
    <>
      <color attach="background" args={['#050505']} />
      <fog attach="fog" args={['#050505', 5.8, 11.6]} />

      <StudioLighting activeFlower={activeFlower} isMobile={isMobile} revealed={revealed} />

      <group ref={arrangementRef} position={[0, 0.02, 0]}>
        {/* Upper Crown: Two Black-Purple Bearded Irises */}
        <BlackIris
          flowerId="iris"
          tieOrigin={TIE_ORIGIN}
          relHead={[-0.1, 1.46, -0.06]}
          headRotation={[0.16, 0.15, 0.1]}
          waistOffset={[-0.02, -0.02]}
          lowerSplay={[0.02, 0.08]}
          bow={[-0.02, -0.02]}
          scale={0.86}
          bloomed={!!bloomedFlowers.iris}
          onSelect={handleFlowerClick}
          phaseOffset={2.2}
          isMobile={isMobile}
        />
        <BlackIris
          flowerId="iris2"
          tieOrigin={TIE_ORIGIN}
          relHead={[0.32, 1.38, -0.1]}
          headRotation={[0.2, -0.45, -0.22]}
          waistOffset={[0.03, -0.02]}
          lowerSplay={[-0.04, 0.07]}
          bow={[0.04, -0.02]}
          scale={0.76}
          bloomed={!!bloomedFlowers.iris2}
          onSelect={handleFlowerClick}
          phaseOffset={3.1}
          isMobile={isMobile}
        />

        {/* Sweeping Side Silhouettes: Two Dark Burgundy Calla Lilies */}
        <CallaLily
          flowerId="calla"
          tieOrigin={TIE_ORIGIN}
          relHead={[-0.48, 1.18, 0.08]}
          headRotation={[0.24, 0.54, 0.36]}
          waistOffset={[-0.04, 0.02]}
          lowerSplay={[0.1, -0.08]}
          bow={[-0.07, 0.03]}
          scale={0.86}
          bloomed={!!bloomedFlowers.calla}
          onSelect={handleFlowerClick}
          phaseOffset={0.2}
          isMobile={isMobile}
        />
        <CallaLily
          flowerId="calla2"
          tieOrigin={TIE_ORIGIN}
          relHead={[0.5, 1.12, 0.02]}
          headRotation={[0.22, -0.68, -0.38]}
          waistOffset={[0.04, 0.0]}
          lowerSplay={[-0.09, -0.05]}
          bow={[0.07, 0.02]}
          scale={0.76}
          bloomed={!!bloomedFlowers.calla2}
          onSelect={handleFlowerClick}
          phaseOffset={1.9}
          isMobile={isMobile}
        />

        {/* Lush Overlapping Bouquet Heart: Four Velvet Wine-Red Roses */}
        <VelvetRose
          flowerId="rose"
          tieOrigin={TIE_ORIGIN}
          relHead={[0.24, 1.0, 0.26]}
          headRotation={[0.42, -0.28, -0.18]}
          waistOffset={[0.02, 0.03]}
          lowerSplay={[-0.07, -0.06]}
          bow={[0.04, 0.04]}
          scale={1.0}
          petalCount={26}
          baseOpen={0.18}
          seedOffset={0}
          bloomed={!!bloomedFlowers.rose}
          onSelect={handleFlowerClick}
          phaseOffset={1.4}
          isMobile={isMobile}
        />
        <VelvetRose
          flowerId="rose2"
          tieOrigin={TIE_ORIGIN}
          relHead={[-0.24, 0.96, 0.26]}
          headRotation={[0.44, 0.32, 0.2]}
          waistOffset={[-0.02, 0.03]}
          lowerSplay={[0.07, -0.06]}
          bow={[-0.04, 0.04]}
          scale={0.92}
          petalCount={22}
          baseOpen={0.12}
          seedOffset={31}
          bloomed={!!bloomedFlowers.rose2}
          onSelect={handleFlowerClick}
          phaseOffset={2.6}
          isMobile={isMobile}
        />
        <VelvetRose
          flowerId="rose3"
          tieOrigin={TIE_ORIGIN}
          relHead={[0.02, 1.18, 0.16]}
          headRotation={[0.28, 0.05, -0.05]}
          waistOffset={[0.0, 0.01]}
          lowerSplay={[0.01, -0.04]}
          bow={[0.0, 0.03]}
          scale={0.86}
          petalCount={20}
          baseOpen={0.08}
          seedOffset={67}
          bloomed={!!bloomedFlowers.rose3}
          onSelect={handleFlowerClick}
          phaseOffset={0.9}
          isMobile={isMobile}
        />
        <VelvetRose
          flowerId="rose4"
          tieOrigin={TIE_ORIGIN}
          relHead={[-0.44, 0.72, 0.24]}
          headRotation={[0.56, 0.56, 0.34]}
          waistOffset={[-0.04, 0.03]}
          lowerSplay={[0.09, -0.07]}
          bow={[-0.06, 0.05]}
          scale={0.78}
          petalCount={18}
          baseOpen={0.05}
          seedOffset={103}
          bloomed={!!bloomedFlowers.rose4}
          onSelect={handleFlowerClick}
          phaseOffset={3.5}
          isMobile={isMobile}
        />

        {/* Lower Front Cascade: Two Deep Burgundy Stargazer Lilies */}
        <BurgundyLily
          flowerId="lily"
          tieOrigin={TIE_ORIGIN}
          relHead={[0.04, 0.72, 0.34]}
          headRotation={[0.42, -0.06, -0.04]}
          waistOffset={[0.01, 0.04]}
          lowerSplay={[-0.05, -0.09]}
          bow={[0.02, 0.08]}
          scale={0.84}
          bloomed={!!bloomedFlowers.lily}
          onSelect={handleFlowerClick}
          phaseOffset={3.8}
          isMobile={isMobile}
        />
        <BurgundyLily
          flowerId="lily2"
          tieOrigin={TIE_ORIGIN}
          relHead={[0.44, 0.76, 0.22]}
          headRotation={[0.44, -0.58, -0.3]}
          waistOffset={[0.04, 0.03]}
          lowerSplay={[-0.08, -0.06]}
          bow={[0.06, 0.06]}
          scale={0.72}
          bloomed={!!bloomedFlowers.lily2}
          onSelect={handleFlowerClick}
          phaseOffset={4.7}
          isMobile={isMobile}
        />

        {/* Hand-Tied Ribbon Waist, Eucalyptus Sprays, Unopened Buds & 14-Leaf Foliage Collar */}
        <BotanicalBudsAndFoliage tieOrigin={TIE_ORIGIN} isMobile={isMobile} />
      </group>

      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.045}
        rotateSpeed={0.45}
        autoRotate
        autoRotateSpeed={0.18}
        minPolarAngle={Math.PI * 0.34}
        maxPolarAngle={Math.PI * 0.58}
        minAzimuthAngle={-Math.PI * 0.42}
        maxAzimuthAngle={Math.PI * 0.42}
        onStart={onFirstInteract}
      />
    </>
  );
}
