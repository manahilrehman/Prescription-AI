"use client";

import React, { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Float, RoundedBox } from "@react-three/drei";
import { Activity, ShieldCheck } from "lucide-react";
import { WebGLCanvasWrapper } from "@/components/3d/WebGLCanvasWrapper";

function MiniSceneContent() {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.55;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        state.pointer.y * 0.2,
        delta * 3
      );
    }
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * 0.6;
    }
  });

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 5, 5]} intensity={1.3} color="#F1F5FA" />
      <pointLight position={[-3, -2, 3]} intensity={1.3} color="#20BFD5" />
      <Float speed={2} rotationIntensity={0.2} floatIntensity={0.45}>
        <group ref={groupRef}>
          <RoundedBox args={[1.3, 1.3, 0.34]} radius={0.26} smoothness={4}>
            <meshPhysicalMaterial
              color="#172840"
              roughness={0.2}
              metalness={0.3}
              clearcoat={0.8}
            />
          </RoundedBox>
          <mesh position={[0, 0, 0.19]}>
            <boxGeometry args={[0.7, 0.22, 0.08]} />
            <meshStandardMaterial
              color="#398BFF"
              emissive="#398BFF"
              emissiveIntensity={0.55}
            />
          </mesh>
          <mesh position={[0, 0, 0.19]}>
            <boxGeometry args={[0.22, 0.7, 0.08]} />
            <meshStandardMaterial
              color="#20BFD5"
              emissive="#20BFD5"
              emissiveIntensity={0.75}
            />
          </mesh>
          <mesh ref={ringRef} rotation={[Math.PI / 3, 0.4, 0]}>
            <torusGeometry args={[1.18, 0.032, 16, 64]} />
            <meshStandardMaterial
              color="#20BFD5"
              emissive="#20BFD5"
              emissiveIntensity={0.95}
            />
          </mesh>
        </group>
      </Float>
    </>
  );
}

function MiniFallback() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#0D1628] to-[#172840] p-4 text-[#F1F5FA]">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#20BFD5]/15">
        <Activity className="h-6 w-6 text-[#20BFD5]" />
      </div>
      <p className="mt-2 text-xs font-semibold">Digital Health Core</p>
      <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-[#20BFD5]">
        <ShieldCheck className="h-3 w-3" /> Safety Active
      </span>
    </div>
  );
}

export function DashboardMini3D() {
  return (
    <div className="h-44 w-full overflow-hidden rounded-2xl border border-[#24364D] bg-gradient-to-br from-[#0D1628] to-[#121F33]">
      <WebGLCanvasWrapper
        cameraPosition={[0, 0, 4.1]}
        fov={42}
        fallback={<MiniFallback />}
      >
        <MiniSceneContent />
      </WebGLCanvasWrapper>
    </div>
  );
}
