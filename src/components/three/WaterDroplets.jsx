import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);

const sharedWaterMaterial = new THREE.MeshPhysicalMaterial({
  color: new THREE.Color('#ffffff'),
  roughness: 0.015,
  metalness: 0.0,
  transmission: 0.96,
  ior: 1.333,
  thickness: 0.14,
  attenuationColor: new THREE.Color('#4f1024'),
  attenuationDistance: 0.38,
  clearcoat: 1.0,
  clearcoatRoughness: 0.015,
  envMapIntensity: 3.4,
  transparent: true,
  opacity: 0.98,
});

const geometryCache = new Map();
function getSharedDropletGeometry(segments) {
  if (!geometryCache.has(segments)) {
    geometryCache.set(segments, new THREE.SphereGeometry(1, segments, Math.max(10, Math.floor(segments * 0.85))));
  }
  return geometryCache.get(segments);
}

/**
 * Instanced physical water droplets resting flush against petal/leaf surface normals.
 */
export default function WaterDroplets({ droplets = [], segments = 12 }) {
  const meshRef = useRef();
  const geometry = useMemo(() => getSharedDropletGeometry(segments), [segments]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || droplets.length === 0) return;

    const dummy = new THREE.Object3D();
    const n = new THREE.Vector3();
    const quat = new THREE.Quaternion();

    droplets.forEach((drop, i) => {
      n.copy(drop.normal).normalize();
      quat.setFromUnitVectors(UP, n);

      const radius = drop.radius ?? 0.015;
      const flatten = drop.flatten ?? 0.6;
      const stretch = drop.stretch ?? 1.15;

      dummy.position.copy(drop.position).addScaledVector(n, radius * flatten * 0.55);
      dummy.quaternion.copy(quat);
      dummy.scale.set(radius, radius * flatten, radius * stretch);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [droplets]);

  if (!droplets.length) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, sharedWaterMaterial, droplets.length]}
      castShadow={false}
      receiveShadow={false}
    />
  );
}
