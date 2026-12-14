import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import gsap from 'gsap';
import StudioLighting from './StudioLighting.jsx';
import AtmosphericVFX from './AtmosphericVFX.jsx';
import VelvetRose from './flowers/VelvetRose.jsx';
import BurgundyLily from './flowers/BurgundyLily.jsx';
import BotanicalBudsAndFoliage from './flowers/BotanicalBudsAndFoliage.jsx';

const TIE_ORIGIN = [0, -0.58, 0];

// 3 curated editorial camera studies for smooth transitions
const STUDY_PRESETS = [
  {
    id: 'full',
    offset: new THREE.Vector3(0.04, 0.24, 1.0),
    target: new THREE.Vector3(0, 0.14, 0.04),
    distMultiplier: 1.0,
  },
  {
    id: 'heart',
    offset: new THREE.Vector3(-0.22, 0.26, 1.0),
    target: new THREE.Vector3(0.02, 0.34, 0.16),
    distMultiplier: 0.72,
  },
  {
    id: 'silhouette',
    offset: new THREE.Vector3(0.68, 0.22, 0.8),
    target: new THREE.Vector3(-0.02, 0.18, 0.06),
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
  const prevStudyRef = useRef(studyIndex);

  const aspect = Math.max(0.38, size.width / Math.max(1, size.height));
  const isPortrait = aspect < 0.82;
  const isShortLandscape = size.height <= 520 && aspect > 1.3;

  // Responsive camera distance so the full bouquet fits cleanly across phones, tablets, and desktops
  const baseDistance = useMemo(() => {
    const fovRad = THREE.MathUtils.degToRad(36);
    const neededHeight = isShortLandscape ? 3.95 : isPortrait ? 4.35 : 4.1;
    const neededWidth = isPortrait ? 3.65 : isMobile ? 3.55 : 3.6;

    const distForHeight = (neededHeight * 0.5) / Math.tan(fovRad * 0.5);
    const hFov = 2 * Math.atan(Math.tan(fovRad * 0.5) * aspect);
    const distForWidth = (neededWidth * 0.5) / Math.tan(hFov * 0.5);

    return Math.max(distForHeight, distForWidth);
  }, [aspect, isPortrait, isShortLandscape, isMobile]);

  useEffect(() => {
    const preset = STUDY_PRESETS[studyIndex] || STUDY_PRESETS[0];
    const dir = preset.offset.clone().normalize();
    const responsiveTarget = preset.target.clone();
    if (isPortrait && studyIndex === 0) {
      // Center bouquet cleanly horizontally & vertically above inscription on portrait phones/tablets
      responsiveTarget.x = 0.04;
      responsiveTarget.y = 0.05;
    } else if (isShortLandscape && studyIndex === 0) {
      responsiveTarget.y = 0.16;
    }
    const targetCamPos = responsiveTarget.clone().addScaledVector(dir, baseDistance * preset.distMultiplier);

    if (!hasPlayedIntro.current) {
      hasPlayedIntro.current = true;
      prevStudyRef.current = studyIndex;
      camera.position.copy(
        responsiveTarget.clone().addScaledVector(dir, baseDistance * 1.14)
      );
      if (controlsRef.current) {
        controlsRef.current.target.copy(responsiveTarget);
        controlsRef.current.update();
      }
      gsap.to(camera.position, {
        x: targetCamPos.x,
        y: targetCamPos.y,
        z: targetCamPos.z,
        duration: 1.2,
        ease: 'power2.out',
      });
      return;
    }

    const isStudySwitch = prevStudyRef.current !== studyIndex;
    prevStudyRef.current = studyIndex;
    const tweenDuration = isStudySwitch ? 1.9 : 0.45;

    gsap.to(camera.position, {
      x: targetCamPos.x,
      y: targetCamPos.y,
      z: targetCamPos.z,
      duration: tweenDuration,
      ease: isStudySwitch ? 'power2.inOut' : 'power2.out',
      overwrite: 'auto',
    });

    if (controlsRef.current) {
      gsap.to(controlsRef.current.target, {
        x: responsiveTarget.x,
        y: responsiveTarget.y,
        z: responsiveTarget.z,
        duration: tweenDuration,
        ease: isStudySwitch ? 'power2.inOut' : 'power2.out',
        overwrite: 'auto',
      });
    }
  }, [studyIndex, baseDistance, camera, isPortrait, isShortLandscape]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (arrangementRef.current) {
      // Continuous luxury turntable rotation: 1 full 360° turn every ~30 seconds
      const clampedDelta = Math.min(delta, 0.1);
      arrangementRef.current.rotation.y += clampedDelta * ((Math.PI * 2) / 30);
      arrangementRef.current.position.y = -0.04 + Math.sin(t * 0.25) * 0.012;
    }
  });

  const handleFlowerClick = (id) => {
    onFirstInteract?.();
    onSelectFlower?.(id);
  };

  return (
    <>
      <color attach="background" args={['#030303']} />
      <fog attach="fog" args={['#030303', 6.4, 12.6]} />

      <StudioLighting activeFlower={activeFlower} isMobile={isMobile} revealed={revealed} />
      <AtmosphericVFX revealed={revealed} isMobile={isMobile} />

      <group ref={arrangementRef} position={[0, -0.04, 0]} scale={0.9}>
        {/* Hero 1: Large Luminous Ivory-Blush Oriental Lily (Left) */}
        <BurgundyLily
          flowerId="lily"
          variant="ivory"
          tieOrigin={TIE_ORIGIN}
          relHead={[-0.68, 1.04, 0.3]}
          headRotation={[0.96, 0.38, 0.32]}
          waistOffset={[-0.03, 0.02]}
          lowerSplay={[0.055, -0.038]}
          bow={[-0.09, 0.04]}
          scale={0.96}
          bloomed={!!bloomedFlowers.lily}
          onSelect={handleFlowerClick}
          phaseOffset={3.8}
          isMobile={isMobile}
        />

        {/* Hero 2: Tall Dramatic Deep Plum-Burgundy Oriental Lily (Top-Right) */}
        <BurgundyLily
          flowerId="lily2"
          variant="plum"
          tieOrigin={TIE_ORIGIN}
          relHead={[0.62, 1.64, 0.12]}
          headRotation={[0.82, -0.46, -0.26]}
          waistOffset={[0.03, 0.01]}
          lowerSplay={[-0.05, 0.01]}
          bow={[0.07, 0.02]}
          scale={1.04}
          bloomed={!!bloomedFlowers.lily2}
          onSelect={handleFlowerClick}
          phaseOffset={4.7}
          isMobile={isMobile}
        />

        {/* Hero 3: Medium Deep Plum-Burgundy Lily (Lower-Center-Left) */}
        <BurgundyLily
          flowerId="lily3"
          variant="burgundy"
          tieOrigin={TIE_ORIGIN}
          relHead={[-0.32, 0.6, 0.42]}
          headRotation={[1.18, 0.24, 0.2]}
          waistOffset={[-0.02, 0.03]}
          lowerSplay={[0.03, -0.055]}
          bow={[-0.04, 0.06]}
          scale={0.68}
          bloomed={!!bloomedFlowers.lily3}
          onSelect={handleFlowerClick}
          phaseOffset={5.3}
          isMobile={isMobile}
        />

        {/* Rear Lilies for Seamless 360° Turntable Continuity */}
        <BurgundyLily
          flowerId="lily4"
          variant="wine"
          tieOrigin={TIE_ORIGIN}
          relHead={[-0.44, 1.24, -0.34]}
          headRotation={[0.9, 2.55, 0.2]}
          waistOffset={[-0.02, -0.02]}
          lowerSplay={[0.04, 0.048]}
          bow={[-0.05, -0.04]}
          scale={0.86}
          bloomed={!!bloomedFlowers.lily4}
          onSelect={handleFlowerClick}
          phaseOffset={1.1}
          isMobile={isMobile}
        />
        <BurgundyLily
          flowerId="lily5"
          variant="ivory"
          tieOrigin={TIE_ORIGIN}
          relHead={[0.42, 1.04, -0.36]}
          headRotation={[0.92, -2.55, -0.22]}
          waistOffset={[0.03, -0.02]}
          lowerSplay={[-0.048, 0.048]}
          bow={[0.05, -0.04]}
          scale={0.84}
          bloomed={!!bloomedFlowers.lily5}
          onSelect={handleFlowerClick}
          phaseOffset={2.9}
          isMobile={isMobile}
        />

        {/* Front-Center-Right Sculpted Dusty Mauve-Rose (Unobstructed Foreground Star) */}
        <VelvetRose
          flowerId="rose"
          variant="mauve"
          tieOrigin={TIE_ORIGIN}
          relHead={[0.24, 1.0, 0.48]}
          headRotation={[1.22, -0.14, -0.08]}
          waistOffset={[0.015, 0.028]}
          lowerSplay={[-0.028, -0.042]}
          bow={[0.035, 0.06]}
          scale={0.62}
          petalCount={28}
          baseOpen={0.08}
          seedOffset={0}
          bloomed={!!bloomedFlowers.rose}
          onSelect={handleFlowerClick}
          phaseOffset={1.4}
          isMobile={isMobile}
        />

        {/* Upper-Center Dusty Blush-Pink Rose (Clearly Framed Against Black Above) */}
        <VelvetRose
          flowerId="rose2"
          variant="blush"
          tieOrigin={TIE_ORIGIN}
          relHead={[-0.1, 1.62, 0.18]}
          headRotation={[0.78, 0.12, 0.08]}
          waistOffset={[-0.01, 0.01]}
          lowerSplay={[0.02, -0.02]}
          bow={[-0.015, 0.02]}
          scale={0.6}
          petalCount={26}
          baseOpen={0.08}
          seedOffset={31}
          bloomed={!!bloomedFlowers.rose2}
          onSelect={handleFlowerClick}
          phaseOffset={2.6}
          isMobile={isMobile}
        />

        {/* Rear Center Rose for 360° Depth */}
        <VelvetRose
          flowerId="rose3"
          variant="blush"
          tieOrigin={TIE_ORIGIN}
          relHead={[0.0, 1.24, -0.34]}
          headRotation={[0.92, 3.1, 0.0]}
          waistOffset={[0.0, -0.02]}
          lowerSplay={[0.0, 0.04]}
          bow={[0.0, -0.04]}
          scale={0.62}
          petalCount={22}
          baseOpen={0.08}
          seedOffset={67}
          bloomed={!!bloomedFlowers.rose3}
          onSelect={handleFlowerClick}
          phaseOffset={0.9}
          isMobile={isMobile}
        />

        {/* Hand-Tied Silk Ribbon, Trimmed Stems, Sweeping Leaves, Baby's Breath, Violet Cluster & Mini Accents */}
        <BotanicalBudsAndFoliage tieOrigin={TIE_ORIGIN} isMobile={isMobile} />
      </group>

      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.045}
        rotateSpeed={isMobile ? 0.65 : 0.45}
        minPolarAngle={Math.PI * 0.34}
        maxPolarAngle={Math.PI * 0.58}
        minAzimuthAngle={-Math.PI * 0.42}
        maxAzimuthAngle={Math.PI * 0.42}
        onStart={onFirstInteract}
      />
    </>
  );
}
