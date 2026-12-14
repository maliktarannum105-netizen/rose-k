import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import gsap from 'gsap';

const FLOWER_FOCUS_TARGETS = {
  center: new THREE.Vector3(0, 0.22, 0.08),
  rose: new THREE.Vector3(0.2, 0.36, 0.44),
  rose2: new THREE.Vector3(-0.1, 0.96, 0.14),
  rose3: new THREE.Vector3(0.0, 0.66, -0.34),
  lily: new THREE.Vector3(-0.68, 0.46, 0.3),
  lily2: new THREE.Vector3(0.58, 0.96, 0.12),
  lily3: new THREE.Vector3(-0.24, 0.06, 0.46),
  lily4: new THREE.Vector3(-0.44, 0.66, -0.34),
  lily5: new THREE.Vector3(0.42, 0.46, -0.36),
};

export default function StudioLighting({ activeFlower = null, isMobile = false, revealed = false }) {
  const keyLightRef = useRef();
  const shadowFillRef = useRef();
  const rimLightRef = useRef();
  const ribbonAccentRef = useRef();
  const targetObj = useRef(new THREE.Object3D());
  const lightReveal = useRef({ value: 0.75 });
  const currentTargetPos = useRef(new THREE.Vector3(0, 0.22, 0.08));

  useEffect(() => {
    targetObj.current.position.set(0, 0.22, 0.08);
  }, []);

  useEffect(() => {
    if (revealed) {
      gsap.to(lightReveal.current, {
        value: 1,
        duration: 0.45,
        ease: 'power2.out',
      });
    }
  }, [revealed]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const rev = lightReveal.current.value;
    const breath = 1 + Math.sin(t * 0.38) * 0.045;

    const desiredTarget = FLOWER_FOCUS_TARGETS[activeFlower] || FLOWER_FOCUS_TARGETS.center;
    currentTargetPos.current.lerp(desiredTarget, Math.min(1, delta * 1.8));
    targetObj.current.position.copy(currentTargetPos.current);

    if (keyLightRef.current) {
      keyLightRef.current.intensity = 92 * rev * breath;
      keyLightRef.current.target = targetObj.current;
      keyLightRef.current.target.updateMatrixWorld();
    }
    if (shadowFillRef.current) {
      shadowFillRef.current.intensity = 18 * rev * (1 + Math.sin(t * 0.26 + 1.1) * 0.06);
      shadowFillRef.current.target = targetObj.current;
      shadowFillRef.current.target.updateMatrixWorld();
    }
    if (rimLightRef.current) {
      rimLightRef.current.intensity = 52 * rev * (1 + Math.cos(t * 0.32) * 0.08);
      rimLightRef.current.target = targetObj.current;
      rimLightRef.current.target.updateMatrixWorld();
    }
    if (ribbonAccentRef.current) {
      ribbonAccentRef.current.intensity = 11 * rev;
    }
  });

  return (
    <>
      <primitive object={targetObj.current} />

      {/* Restrained warm-darkroom ambient so crevices hold deep chiaroscuro velvet shadows */}
      <ambientLight intensity={0.09} color="#24161c" />

      {/* Primary Upper-Left-Front Warm Ivory Chiaroscuro Key Spotlight (matches reference lighting angle) */}
      <spotLight
        ref={keyLightRef}
        position={[-2.5, 4.3, 3.8]}
        angle={0.48}
        penumbra={0.92}
        intensity={0}
        distance={16}
        decay={1.45}
        color="#fff1e6"
        castShadow
        shadow-mapSize-width={isMobile ? 512 : 1024}
        shadow-mapSize-height={isMobile ? 512 : 1024}
        shadow-bias={-0.00035}
        shadow-normalBias={0.015}
        shadow-radius={3}
      />

      {/* Soft Cool-Twilight Right Fill to reveal hydrangea depth & petal shadow folds */}
      <spotLight
        ref={shadowFillRef}
        position={[2.8, 1.1, 3.0]}
        angle={0.58}
        penumbra={0.96}
        intensity={0}
        distance={14}
        decay={1.55}
        color="#d4cde3"
      />

      {/* Grazing Back-Right Warm Rose Rim Light for Silky Petal Arch Highlights & 360° Separation */}
      <spotLight
        ref={rimLightRef}
        position={[3.1, 3.0, -3.2]}
        angle={0.56}
        penumbra={0.92}
        intensity={0}
        distance={15}
        decay={1.45}
        color="#e6b8c9"
      />

      {/* Gentle Back-Left Rim Accent for Seamless 360° Turntable Continuity */}
      <pointLight position={[-2.8, 1.6, -2.6]} intensity={5.2} distance={8} decay={2} color="#c48ca3" />

      {/* Soft Grounded Accent so the Silk Ribbon Wrap & Trimmed Stems Read Clearly Above Inscription */}
      <pointLight
        ref={ribbonAccentRef}
        position={[-0.35, -0.95, 2.4]}
        intensity={0}
        distance={5.5}
        decay={1.9}
        color="#ebd7d0"
      />

      {/* Diffused Fine-Art Darkroom Softbox Environment (Zero Harsh Plastic Glare) */}
      <Environment resolution={128} frames={1}>
        <color attach="background" args={['#020202']} />
        {/* Large Soft Diffused Upper-Left Painterly Window Light */}
        <Lightformer
          form="rect"
          intensity={1.55}
          color="#f7ece4"
          position={[-4.2, 4.4, 3.6]}
          scale={[3.8, 6.2, 1]}
          target={[0, 0, 0]}
        />
        {/* Soft Warm-Plum Back-Right Rim Softbox */}
        <Lightformer
          form="rect"
          intensity={1.45}
          color="#c78ca3"
          position={[4.0, 2.8, -3.6]}
          scale={[2.6, 5.4, 1]}
          target={[0, 0, 0]}
        />
        {/* Subtle Twilight Back-Left Fill Panel */}
        <Lightformer
          form="rect"
          intensity={0.9}
          color="#8f89b0"
          position={[-3.8, 1.8, -3.4]}
          scale={[2.4, 4.8, 1]}
          target={[0, 0, 0]}
        />
        {/* Small Restrained Specular Highlight for Micro-Dewdrops */}
        <Lightformer
          form="circle"
          intensity={2.4}
          color="#fff7f2"
          position={[-1.4, 3.1, 4.2]}
          scale={[0.4, 0.4, 1]}
          target={[0, 0, 0]}
        />
      </Environment>
    </>
  );
}
