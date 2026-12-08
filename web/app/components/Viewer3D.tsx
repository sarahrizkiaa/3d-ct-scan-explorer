'use client';

import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useCTStore } from '../store/useCTStore';

// Palet warna cerah dan mencolok untuk setiap organ
const ORGAN_COLORS: Record<string, string> = {
  liver: '#FF6B81',          // Hati: Merah Mawar / Rose Coral
  spleen: '#A55EEA',         // Limpa: Ungu Lavender
  stomach: '#FF9F43',        // Lambung: Oranye / Peach Cerah
  kidney_right: '#FF5252',   // Ginjal Kanan: Coral Merah
  kidney_left: '#FF5252',    // Ginjal Kiri: Coral Merah
  aorta: '#EE5253',          // Aorta: Merah Cerah
  inferior_vena_cava: '#2E86DE', // IVC: Biru Cerah
  spine: '#FECA57',          // Tulang Belakang: Kuning Emas
};

function OrganMesh({ name }: { name: string }) {
  const { scene } = useGLTF(`/data/meshes/${name}.glb`);
  const selectedOrgan = useCTStore((s) => s.selectedOrgan);
  const visible = useCTStore((s) => s.visibleOrgans[name]);
  const setSelectedOrgan = useCTStore((s) => s.setSelectedOrgan);
  const setCrosshair = useCTStore((s) => s.setCrosshair);
  const meta = useCTStore((s) => s.meta);

  if (!visible) return null;

  const isSelected = selectedOrgan === name;
  const opacity = selectedOrgan ? (isSelected ? 0.95 : 0.2) : 0.65;

  // Memaksa ganti warna dan material pada setiap mesh di dalam GLB
  const clonedScene = useMemo(() => {
    const cloned = scene.clone(true);
    const hexColor = ORGAN_COLORS[name] || '#FFFFFF';

    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.material = new THREE.MeshStandardMaterial({
          color: new THREE.Color(hexColor),
          transparent: true,
          opacity: opacity,
          roughness: 0.3,
          metalness: 0.1,
          side: THREE.DoubleSide, // Agar bagian dalam & luar mesh terwarnai dengan baik
        });
      }
    });

    return cloned;
  }, [scene, name, opacity]);

  return (
    <primitive
      object={clonedScene}
      onClick={(e: any) => {
        e.stopPropagation();
        setSelectedOrgan(name);
        if (meta?.centroids[name]) {
          const [i, j, k] = meta.centroids[name];
          setCrosshair({ i: Math.round(i), j: Math.round(j), k: Math.round(k) });
        }
      }}
    />
  );
}

export default function Viewer3D() {
  const meta = useCTStore((s) => s.meta);
  const selectedOrgan = useCTStore((s) => s.selectedOrgan);

  if (!meta) return <div className="text-pink-200 p-4">Loading 3D Models...</div>;

  const organs = Object.keys(meta.centroids);

  return (
    <div className="relative w-full h-full bg-[#1A0D14] rounded-lg overflow-hidden border border-[#3A1C2B]">
      {selectedOrgan && (
        <div className="absolute top-4 left-4 z-10 pointer-events-none">
          <h2 className="text-3xl font-serif text-[#FCE4EC] capitalize italic drop-shadow-md">
            {selectedOrgan.replace('_', ' ')}
          </h2>
        </div>
      )}
      <Canvas camera={{ position: [0, 0, 350], fov: 45 }}>
        {/* Pencahayaan agar organ 3D mengkilap & terlihat konturnya */}
        <ambientLight intensity={1.5} />
        <directionalLight position={[10, 20, 15]} intensity={1.5} />
        <directionalLight position={[-10, -20, -15]} intensity={0.8} />
        <pointLight position={[0, 50, 100]} intensity={1.0} />
        
        <group>
          {organs.map((org) => (
            <OrganMesh key={org} name={org} />
          ))}
        </group>
        <OrbitControls makeDefault />
      </Canvas>
    </div>
  );
}