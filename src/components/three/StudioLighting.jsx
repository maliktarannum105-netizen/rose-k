import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import gsap from 'gsap';

const FLOWER_FOCUS_TARGETS = {
  center: new THREE.Vector3(0, 0.14, 0.12),
  calla: new THREE.Vector3(-0.46, 0.36, 0.1),
  calla2: new THREE.Vector3(0.48, 0.28, 0.02),
  rose: new THREE.Vector3(0.24, 0.18, 0.24),
  rose2: new THREE.Vector3(-0.24, 0.14, 0.24),
  rose3: new THREE.Vector3(0.02, 0.34, 0.18),
  rose4: new THREE.Vector3(-0.42, -0.06, 0.24),
  iris: new THREE.Vector3(-0.1, 0.64, -0.06),
  iris2: new THREE.Vector3(0.32, 0.56, -0.1),
  lily: new THREE.Vector3(0.04, -0.08, 0.36),
  lily2: new THREE.Vector3(0.44, -0.02, 0.22),
};

export default function StudioLighting({ activeFlower = null, isMobile = false, revealed = false }) {
  const keyLightRef = useRef();
  const rimLightRef = useRef();
  const targetObj = useRef(new THREE.Object3D());
  const lightReveal = useRef({ value: 0 });
  const currentTargetPos = useRef(new THREE.Vector3(0, 0.25, 0));

  useEffect(() => {
    targetObj.current.position.set(0, 0.25, 0);
  }, []);

  useEffect(() => {
    if (revealed) {
      gsap.to(lightReveal.current, {
        value: 1,
        duration: 2.8,
        ease: 'power2.out',
      });
    }
  }, [revealed]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const rev = lightReveal.current.value;
    const breath = 1 + Math.sin(t * 0.42) * 0.065;

    const desiredTarget = FLOWER_FOCUS_TARGETS[activeFlower] || FLOWER_FOCUS_TARGETS.center;
    currentTargetPos.current.lerp(desiredTarget, Math.min(1, delta * 1.8));
    targetObj.current.position.copy(currentTargetPos.current);

    if (keyLightRef.current) {
      keyLightRef.current.intensity = 86 * rev * breath;
      keyLightRef.current.target = targetObj.current;
      keyLightRef.current.target.updateMatrixWorld();
    }
    if (rimLightRef.current) {
      rimLightRef.current.intensity = 48 * rev * (1 + Math.cos(t * 0.35) * 0.08);
      rimLightRef.current.target = targetObj.current;
      rimLightRef.current.target.updateMatrixWorld();
    }
  });

  return (
    <>
      <primitive object={targetObj.current} />

      {/* Minimal ambient so shadows stay near #050505 */}
      <ambientLight intensity={0.07} color="#170a0f" />

      {/* Primary Directional Studio Key Spotlight */}
      <spotLight
        ref={keyLightRef}
        position={[2.7, 4.4, 3.2]}
        angle={0.4}
        penumbra={0.86}
        intensity={0}
        distance={14}
        decay={1.5}
        color="#f1e4df"
        castShadow
        shadow-mapSize-width={isMobile ? 1024 : 2048}
        shadow-mapSize-height={isMobile ? 1024 : 2048}
        shadow-bias={-0.0004}
        shadow-radius={4}
      />

      {/* Grazing Back-Left Rim Light for Translucent Petal Silhouettes & Dewdrops */}
      <spotLight
        ref={rimLightRef}
        position={[-3.1, 2.7, -2.9]}
        angle={0.52}
        penumbra={0.9}
        intensity={0}
        distance={13}
        decay={1.5}
        color="#cfb9c2"
      />

      {/* Subtle Deep-Burgundy Under-Bounce + Low Velvet Wrap Accent */}
      <pointLight position={[0.2, -1.2, 1.5]} intensity={3.8} distance={5.5} decay={2} color="#40101E" />
      <spotLight
        position={[0.7, -0.35, 2.5]}
        angle={0.55}
        penumbra={0.95}
        intensity={12}
        distance={6}
        decay={1.8}
        color="#d8b9be"
      />

      {/* Darkroom Studio Softbox Environment (Pure Black Surround + Surgical Lightformers) */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#020202']} />
        {/* Narrow Top-Right Key Softbox */}
        <Lightformer
          form="rect"
          intensity={3.2}
          color="#efe3de"
          position={[3.5, 4.2, 3.0]}
          scale={[1.6, 5.2, 1]}
          target={[0, 0, 0]}
        />
        {/* Back-Left Rim Strip */}
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#a87c89"
          position={[-3.8, 2.5, -3.2]}
          scale={[0.9, 4.8, 1]}
          target={[0, 0, 0]}
        />
        {/* Tiny Specular Pin-Light for Water Droplet Glints */}
        <Lightformer
          form="circle"
          intensity={4.5}
          color="#f6eeeb"
          position={[1.4, 2.8, 3.6]}
          scale={[0.45, 0.45, 1]}
          target={[0, 0, 0]}
        />
      </Environment>
    </>
  );
}
