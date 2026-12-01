"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Float, RoundedBox, Sparkles } from "@react-three/drei";
import { Activity, FileText, Pill, ShieldCheck } from "lucide-react";
import { WebGLCanvasWrapper } from "@/components/3d/WebGLCanvasWrapper";

function createPrescriptionTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext("2d")!;

  // Sleek dark slate surface
  ctx.fillStyle = "#0D1628";
  ctx.fillRect(0, 0, 512, 680);

  // Header band
  const grad = ctx.createLinearGradient(0, 0, 512, 100);
  grad.addColorStop(0, "#121F33");
  grad.addColorStop(1, "#172840");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 108);

  ctx.fillStyle = "#F1F5FA";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText("PRESCRIPTION AI", 30, 48);
  ctx.fillStyle = "#20BFD5";
  ctx.font = "14px monospace";
  ctx.fillText("DIGITAL EXTRACTION VIEW", 30, 76);

  ctx.fillStyle = "#20BFD5";
  ctx.font = "bold 54px serif";
  ctx.fillText("Rx", 30, 175);

  const items = [
    { name: "Augmentin 625 mg", sub: "1 tab BD x 7 days", color: "#34D399" },
    { name: "Risek 20 mg", sub: "1 cap OD before breakfast", color: "#34D399" },
    { name: "Panadol 500 mg", sub: "1 tab q8h SOS fever", color: "#34D399" },
    { name: "Unclear Line #4", sub: "Flagged for manual verification", color: "#F87171" },
  ];

  items.forEach((item, idx) => {
    const y = 215 + idx * 102;
    ctx.fillStyle = idx === 3 ? "rgba(127, 29, 29, 0.38)" : "#121F33";
    ctx.fillRect(28, y, 456, 82);
    ctx.strokeStyle = idx === 3 ? "#F87171" : "#24364D";
    ctx.lineWidth = 2;
    ctx.strokeRect(28, y, 456, 82);

    ctx.fillStyle = "#F1F5FA";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText(item.name, 46, y + 34);

    ctx.fillStyle = "#A7B5C9";
    ctx.font = "16px sans-serif";
    ctx.fillText(item.sub, 46, y + 62);

    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.arc(452, y + 41, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createDashboardCardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 240;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#121F33";
  ctx.fillRect(0, 0, 400, 240);

  ctx.strokeStyle = "#24364D";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 392, 232);

  ctx.fillStyle = "#20BFD5";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText("STRUCTURED MEDICINE TABLE", 24, 38);

  ctx.fillStyle = "#A7B5C9";
  ctx.font = "14px monospace";
  ctx.fillText("Medicine      Dosage     Timing", 24, 78);
  ctx.fillStyle = "#24364D";
  ctx.fillRect(24, 90, 352, 2);

  ctx.fillStyle = "#F1F5FA";
  ctx.font = "15px sans-serif";
  ctx.fillText("Augmentin     625mg      Morning/Night", 24, 124);
  ctx.fillText("Risek         20mg       Before Meal", 24, 160);
  ctx.fillStyle = "#20BFD5";
  ctx.fillText("Safety Guard  <85%       Active Alert", 24, 198);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function MedicalCapsule({ position }: { position: [number, number, number] }) {
  const capsuleRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!capsuleRef.current) return;
    capsuleRef.current.rotation.y += delta * 0.65;
    capsuleRef.current.rotation.z =
      Math.sin(state.clock.getElapsedTime() * 1.2) * 0.25 + 0.35;
  });

  return (
    <Float speed={2.2} rotationIntensity={0.35} floatIntensity={0.6}>
      <group ref={capsuleRef} position={position} scale={0.9}>
        <mesh position={[0, 0.34, 0]}>
          <capsuleGeometry args={[0.28, 0.34, 16, 32]} />
          <meshPhysicalMaterial
            color="#398BFF"
            roughness={0.18}
            metalness={0.15}
            clearcoat={0.95}
          />
        </mesh>
        <mesh position={[0, -0.34, 0]}>
          <capsuleGeometry args={[0.282, 0.34, 16, 32]} />
          <meshPhysicalMaterial
            color="#20BFD5"
            roughness={0.15}
            metalness={0.1}
            clearcoat={1}
          />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.292, 0.292, 0.08, 32]} />
          <meshStandardMaterial color="#F1F5FA" roughness={0.2} metalness={0.6} />
        </mesh>
      </group>
    </Float>
  );
}

function Hero3DContent() {
  const rootGroupRef = useRef<THREE.Group>(null);
  const scanBeamRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const rxTexture = useMemo(() => createPrescriptionTexture(), []);
  const dashTexture = useMemo(() => createDashboardCardTexture(), []);

  useEffect(() => {
    return () => {
      rxTexture.dispose();
      dashTexture.dispose();
    };
  }, [rxTexture, dashTexture]);

  useFrame((state, delta) => {
    if (rootGroupRef.current) {
      const targetRotY = state.pointer.x * 0.26;
      const targetRotX = -state.pointer.y * 0.16;
      rootGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        rootGroupRef.current.rotation.y,
        targetRotY,
        delta * 3.5
      );
      rootGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        rootGroupRef.current.rotation.x,
        targetRotX,
        delta * 3.5
      );
    }

    if (scanBeamRef.current) {
      const t = state.clock.getElapsedTime();
      scanBeamRef.current.position.y = Math.sin(t * 1.7) * 1.18;
    }

    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.35;
    }
  });

  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[5, 6, 6]} intensity={1.3} color="#F1F5FA" />
      <pointLight position={[-4, -2, 4]} intensity={1.4} color="#20BFD5" />
      <pointLight position={[4, 3, -2]} intensity={1.1} color="#398BFF" />

      <Sparkles
        count={26}
        scale={[6.5, 5, 3]}
        size={2.2}
        speed={0.35}
        color="#20BFD5"
        opacity={0.5}
      />

      <group ref={rootGroupRef}>
        <mesh ref={ringRef} position={[0, 0, -0.8]} rotation={[0.35, 0.2, 0]}>
          <torusGeometry args={[2.22, 0.022, 16, 80]} />
          <meshStandardMaterial
            color="#20BFD5"
            emissive="#20BFD5"
            emissiveIntensity={0.95}
          />
        </mesh>

        {/* Central Floating Dark Glass Prescription Document */}
        <Float speed={1.5} rotationIntensity={0.14} floatIntensity={0.32}>
          <group position={[0, 0.05, 0]}>
            <RoundedBox args={[2.25, 2.95, 0.1]} radius={0.12} smoothness={4}>
              <meshPhysicalMaterial
                color="#172840"
                roughness={0.22}
                metalness={0.25}
                clearcoat={0.7}
              />
            </RoundedBox>
            <mesh position={[0, 0, 0.055]}>
              <planeGeometry args={[2.1, 2.8]} />
              <meshBasicMaterial map={rxTexture} />
            </mesh>
            <mesh ref={scanBeamRef} position={[0, 0, 0.09]}>
              <boxGeometry args={[2.32, 0.07, 0.06]} />
              <meshStandardMaterial
                color="#20BFD5"
                emissive="#20BFD5"
                emissiveIntensity={2.1}
                transparent
                opacity={0.92}
              />
            </mesh>
          </group>
        </Float>

        <MedicalCapsule position={[-1.95, 1.05, 0.7]} />

        {/* Floating 3D Medical Cross Badge */}
        <Float speed={2} rotationIntensity={0.25} floatIntensity={0.45}>
          <group position={[-1.85, -1.05, 0.55]} rotation={[0.2, 0.35, 0]}>
            <RoundedBox args={[0.92, 0.92, 0.22]} radius={0.2} smoothness={4}>
              <meshPhysicalMaterial
                color="#172840"
                roughness={0.2}
                metalness={0.3}
              />
            </RoundedBox>
            <mesh position={[0, 0, 0.13]}>
              <boxGeometry args={[0.48, 0.16, 0.06]} />
              <meshStandardMaterial
                color="#398BFF"
                emissive="#398BFF"
                emissiveIntensity={0.6}
              />
            </mesh>
            <mesh position={[0, 0, 0.13]}>
              <boxGeometry args={[0.16, 0.48, 0.06]} />
              <meshStandardMaterial
                color="#20BFD5"
                emissive="#20BFD5"
                emissiveIntensity={0.75}
              />
            </mesh>
          </group>
        </Float>

        {/* Floating 3D Mini Dashboard Card */}
        <Float speed={1.7} rotationIntensity={0.16} floatIntensity={0.42}>
          <group position={[1.75, -0.78, 0.85]} rotation={[-0.12, -0.32, 0]}>
            <RoundedBox args={[1.85, 1.15, 0.09]} radius={0.1} smoothness={4}>
              <meshPhysicalMaterial
                color="#121F33"
                roughness={0.2}
                metalness={0.3}
                clearcoat={0.7}
              />
            </RoundedBox>
            <mesh position={[0, 0, 0.05]}>
              <planeGeometry args={[1.74, 1.04]} />
              <meshBasicMaterial map={dashTexture} />
            </mesh>
          </group>
        </Float>

        <Float speed={2.5} rotationIntensity={0.3} floatIntensity={0.5}>
          <mesh position={[1.85, 1.25, 0.45]}>
            <icosahedronGeometry args={[0.34, 1]} />
            <meshPhysicalMaterial
              color="#20BFD5"
              wireframe
              emissive="#398BFF"
              emissiveIntensity={0.85}
            />
          </mesh>
        </Float>
      </group>
    </>
  );
}

function HeroFallback2D() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-3xl border border-[#24364D] bg-gradient-to-br from-[#0D1628] via-[#121F33] to-[#172840] p-6 shadow-2xl">
      <div className="relative w-full max-w-sm rounded-2xl border border-[#24364D] bg-[#0D1628]/95 p-5 shadow-xl">
        <div className="animate-scan-beam pointer-events-none absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#20BFD5] to-transparent shadow-[0_0_16px_#20BFD5]" />
        <div className="flex items-center justify-between border-b border-[#24364D] pb-3">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#20BFD5]" />
            <span className="text-sm font-bold text-[#F1F5FA]">
              Digital Rx Preview
            </span>
          </div>
          <span className="rounded-full bg-[#20BFD5]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#20BFD5]">
            AI Scan View
          </span>
        </div>
        <div className="mt-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between rounded-xl border border-[#24364D] bg-[#121F33] p-2.5">
            <span className="font-semibold text-[#F1F5FA]">Augmentin 625 mg</span>
            <span className="font-medium text-emerald-400">Morning &amp; Night</span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[#24364D] bg-[#121F33] p-2.5">
            <span className="font-semibold text-[#F1F5FA]">Risek 20 mg</span>
            <span className="font-medium text-emerald-400">Before Breakfast</span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-red-500/30 bg-red-950/35 p-2.5 text-red-300">
            <span className="font-semibold">Unclear Script Flag</span>
            <span className="font-medium">&lt;85% Check</span>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between text-[11px] text-[#A7B5C9]">
          <span className="inline-flex items-center gap-1">
            <Pill className="h-3.5 w-3.5 text-[#20BFD5]" /> Medicine Info
          </span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Safety Guard
          </span>
          <span className="inline-flex items-center gap-1">
            <Activity className="h-3.5 w-3.5 text-[#398BFF]" /> Active View
          </span>
        </div>
      </div>
    </div>
  );
}

export function HeroScene3D() {
  return (
    <div className="relative h-[380px] w-full sm:h-[440px] lg:h-[500px]">
      <div className="pointer-events-none absolute inset-6 rounded-full bg-gradient-to-tr from-[#20BFD5]/20 via-[#398BFF]/15 to-transparent blur-3xl" />
      <WebGLCanvasWrapper
        cameraPosition={[0, 0, 5.7]}
        fov={44}
        fallback={<HeroFallback2D />}
      >
        <Hero3DContent />
      </WebGLCanvasWrapper>
    </div>
  );
}
