"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Float, RoundedBox, Sparkles } from "@react-three/drei";
import { ScanLine } from "lucide-react";
import { WebGLCanvasWrapper } from "@/components/3d/WebGLCanvasWrapper";

function createFallbackScanTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 620;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, 480, 620);
  ctx.fillStyle = "#0D1628";
  ctx.fillRect(0, 0, 480, 84);
  ctx.fillStyle = "#F1F5FA";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("PRESCRIPTION DOCUMENT", 28, 50);
  ctx.fillStyle = "#20BFD5";
  ctx.font = "bold 46px serif";
  ctx.fillText("Rx", 28, 148);
  ctx.fillStyle = "#1E293B";
  ctx.font = "18px monospace";
  ctx.fillText("1. Tab. Azomax 500mg — OD", 36, 215);
  ctx.fillText("2. Tab. Panadol Extra — q8h", 36, 275);
  ctx.fillText("3. Tab. Softin (?) — HS", 36, 335);
  ctx.fillText("4. Cap. Risek 40mg — AC", 36, 395);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function ScanningContent({
  imageUrl,
  stageIndex,
}: {
  imageUrl: string | null;
  stageIndex: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const beamRef = useRef<THREE.Mesh>(null);
  const glowPlaneRef = useRef<THREE.Mesh>(null);
  const [loadedTexture, setLoadedTexture] = useState<THREE.Texture | null>(
    null
  );
  const fallbackTexture = React.useMemo(() => createFallbackScanTexture(), []);

  useEffect(() => {
    return () => {
      fallbackTexture.dispose();
    };
  }, [fallbackTexture]);

  useEffect(() => {
    let active = true;
    let createdTex: THREE.Texture | null = null;

    if (imageUrl) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (!active) return;
        const tex = new THREE.Texture(img);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        createdTex = tex;
        setLoadedTexture(tex);
      };
      img.onerror = () => {
        if (!active) return;
        setLoadedTexture(null);
      };
      img.src = imageUrl;
    }

    return () => {
      active = false;
      if (createdTex) createdTex.dispose();
    };
  }, [imageUrl]);

  const texture = imageUrl ? loadedTexture ?? fallbackTexture : fallbackTexture;

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (beamRef.current) {
      beamRef.current.position.y = Math.sin(t * 2.2) * 1.3;
    }
    if (glowPlaneRef.current) {
      glowPlaneRef.current.position.y = Math.sin(t * 2.2) * 1.3;
    }
    if (groupRef.current) {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        state.pointer.x * 0.24 + Math.sin(t * 0.7) * 0.08,
        delta * 3
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        -state.pointer.y * 0.14,
        delta * 3
      );
    }
  });

  const stageColor = stageIndex >= 3 ? "#34D399" : "#20BFD5";

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[4, 6, 6]} intensity={1.3} />
      <pointLight position={[0, 0, 3]} intensity={1.5} color={stageColor} />

      <Sparkles
        count={32}
        scale={[5, 4.5, 2.5]}
        size={2.4}
        speed={0.5}
        color={stageColor}
      />

      <Float speed={1.4} rotationIntensity={0.08} floatIntensity={0.22}>
        <group ref={groupRef}>
          <RoundedBox args={[2.55, 3.25, 0.12]} radius={0.12} smoothness={4}>
            <meshPhysicalMaterial
              color="#121F33"
              roughness={0.25}
              metalness={0.4}
            />
          </RoundedBox>

          {texture && (
            <mesh position={[0, 0, 0.068]}>
              <planeGeometry args={[2.25, 2.92]} />
              <meshBasicMaterial map={texture} />
            </mesh>
          )}

          {[
            [-1.14, 1.48],
            [1.14, 1.48],
            [-1.14, -1.48],
            [1.14, -1.48],
          ].map(([x, y], i) => (
            <mesh key={i} position={[x, y, 0.09]}>
              <boxGeometry args={[0.24, 0.06, 0.04]} />
              <meshStandardMaterial
                color={stageColor}
                emissive={stageColor}
                emissiveIntensity={1.6}
              />
            </mesh>
          ))}

          <mesh ref={beamRef} position={[0, 0, 0.12]}>
            <boxGeometry args={[2.58, 0.065, 0.08]} />
            <meshStandardMaterial
              color={stageColor}
              emissive={stageColor}
              emissiveIntensity={2.6}
            />
          </mesh>
          <mesh ref={glowPlaneRef} position={[0, 0, 0.1]}>
            <planeGeometry args={[2.38, 0.42]} />
            <meshBasicMaterial
              color={stageColor}
              transparent
              opacity={0.22}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      </Float>
    </>
  );
}

function ScanningFallback2D({ imageUrl }: { imageUrl: string | null }) {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-3xl border border-[#20BFD5]/40 bg-[#0D1628] p-6">
      <div className="relative h-full max-h-[340px] w-full max-w-[260px] overflow-hidden rounded-2xl border-2 border-[#20BFD5]/60 bg-[#121F33] shadow-2xl">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt="Prescription scanning preview"
            className="h-full w-full object-cover opacity-90"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-4 text-center text-[#F1F5FA]">
            <ScanLine className="h-10 w-10 text-[#20BFD5]" />
            <p className="mt-2 text-xs font-semibold">Scanning Prescription</p>
          </div>
        )}
        <div className="animate-scan-beam pointer-events-none absolute left-0 right-0 h-1.5 bg-[#20BFD5] shadow-[0_0_24px_#20BFD5]" />
      </div>
    </div>
  );
}

export function ScanningFrame3D({
  imageUrl,
  stageIndex,
}: {
  imageUrl: string | null;
  stageIndex: number;
}) {
  return (
    <div className="h-[360px] w-full overflow-hidden rounded-3xl border border-[#20BFD5]/30 bg-gradient-to-br from-[#080E1B] via-[#0D1628] to-[#121F33] shadow-2xl">
      <WebGLCanvasWrapper
        cameraPosition={[0, 0, 5.2]}
        fov={44}
        fallback={<ScanningFallback2D imageUrl={imageUrl} />}
      >
        <ScanningContent imageUrl={imageUrl} stageIndex={stageIndex} />
      </WebGLCanvasWrapper>
    </div>
  );
}
