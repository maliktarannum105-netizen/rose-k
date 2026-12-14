import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mulberry32 } from '../../utils/noise.js';

const BEAM_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BEAM_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uReveal;
  uniform vec3 uColor;

  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec2 vUv;

  void main() {
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(abs(dot(vNormalView, viewDir)), 2.2);
    // Fade out at both top emitter and bottom fade
    float verticalFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
    float breath = 0.88 + 0.12 * sin(uTime * 0.42);
    float alpha = fresnel * verticalFade * 0.044 * uReveal * breath;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

const MOTES_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aMix;

  uniform float uTime;
  uniform float uPixelRatio;

  varying float vAlpha;
  varying float vMix;

  void main() {
    vec3 p = position;
    // Slow organic Brownian drift
    p.x += sin(uTime * 0.22 + aPhase * 6.2831) * 0.16;
    p.y += mod(uTime * 0.045 + aPhase * 3.0, 3.6) - 1.8;
    p.z += cos(uTime * 0.18 + aPhase * 4.7) * 0.14;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float dist = max(1.5, -mvPos.z);
    gl_PointSize = aSize * uPixelRatio * (18.0 / dist);

    // Subtle twinkle + vertical edge fade
    float yFade = smoothstep(-1.7, -0.7, p.y) * smoothstep(1.9, 0.9, p.y);
    float twinkle = 0.45 + 0.55 * sin(uTime * 0.9 + aPhase * 12.0);
    vAlpha = yFade * twinkle;
    vMix = aMix;
  }
`;

const MOTES_FRAGMENT_SHADER = /* glsl */ `
  uniform float uReveal;
  uniform vec3 uIvory;
  uniform vec3 uWine;

  varying float vAlpha;
  varying float vMix;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float soft = exp(-d * d * 14.0);
    vec3 col = mix(uIvory, uWine, vMix);
    gl_FragColor = vec4(col, soft * vAlpha * 0.42 * uReveal);
  }
`;

export default function AtmosphericVFX({ revealed = false, isMobile = false }) {
  const beamMatRef = useRef();
  const motesMatRef = useRef();
  const revealRef = useRef(0);

  const motesGeo = useMemo(() => {
    const count = isMobile ? 64 : 115;
    const rand = mulberry32(7701);
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const mixes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 2.8;
      positions[i * 3 + 1] = (rand() - 0.5) * 3.2;
      positions[i * 3 + 2] = (rand() - 0.5) * 2.2;
      sizes[i] = 1.6 + rand() * 3.2;
      phases[i] = rand();
      mixes[i] = rand() > 0.68 ? 0.85 : 0.12;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aMix', new THREE.BufferAttribute(mixes, 1));
    return geo;
  }, [isMobile]);

  const beamUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uColor: { value: new THREE.Color('#eadbd6') },
    }),
    []
  );

  const motesUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1 },
      uIvory: { value: new THREE.Color('#d8cec9') },
      uWine: { value: new THREE.Color('#8f2741') },
    }),
    []
  );

  useEffect(() => {
    return () => {
      motesGeo.dispose();
    };
  }, [motesGeo]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const target = revealed ? 1 : 0;
    revealRef.current = THREE.MathUtils.lerp(revealRef.current, target, Math.min(1, delta * 0.9));

    if (beamMatRef.current) {
      beamMatRef.current.uniforms.uTime.value = t;
      beamMatRef.current.uniforms.uReveal.value = revealRef.current;
    }
    if (motesMatRef.current) {
      motesMatRef.current.uniforms.uTime.value = t;
      motesMatRef.current.uniforms.uReveal.value = revealRef.current;
    }
  });

  return (
    <group>
      {/* Subtle Volumetric Studio Key Spotlight Cone */}
      <mesh position={[1.1, 1.9, 1.4]} rotation={[0.48, 0.12, -0.52]}>
        <cylinderGeometry args={[0.28, 1.75, 5.8, 28, 1, true]} />
        <shaderMaterial
          ref={beamMatRef}
          vertexShader={BEAM_VERTEX_SHADER}
          fragmentShader={BEAM_FRAGMENT_SHADER}
          uniforms={beamUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Drifting Illuminated Studio Dust & Velvet Pollen Motes */}
      <points geometry={motesGeo}>
        <shaderMaterial
          ref={motesMatRef}
          vertexShader={MOTES_VERTEX_SHADER}
          fragmentShader={MOTES_FRAGMENT_SHADER}
          uniforms={motesUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
