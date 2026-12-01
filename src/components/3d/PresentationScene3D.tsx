"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Float, RoundedBox, Sparkles } from "@react-three/drei";
import { Activity, ArrowRight, FileText, Sparkles as SparklesIcon } from "lucide-react";
import { WebGLCanvasWrapper } from "@/components/3d/WebGLCanvasWrapper";

export type PresentationMode = "intro" | "problem" | "solution" | "workflow";

function createHandwrittenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 420;
  canvas.height = 540;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#121F33";
  ctx.fillRect(0, 0, 420, 540);
  ctx.fillStyle = "#0D1628";
  ctx.fillRect(0, 0, 420, 74);
  ctx.fillStyle = "#F1F5FA";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("HANDWRITTEN RX", 24, 46);
  ctx.fillStyle = "#20BFD5";
  ctx.font = "bold 48px serif";
  ctx.fillText("Rx", 24, 140);

  ctx.strokeStyle = "#A7B5C9";
  ctx.lineWidth = 3;
  for (let row = 0; row < 4; row++) {
    const baseY = 195 + row * 72;
    ctx.beginPath();
    ctx.moveTo(32, baseY);
    for (let x = 32; x < 375; x += 18) {
      const jitter = Math.sin(x * 0.25 + row * 2.1) * 9;
      ctx.lineTo(x, baseY + jitter);
    }
    ctx.stroke();
  }

  ctx.fillStyle = "#F87171";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText("Difficult to decipher manually", 24, 495);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDigitalOutputTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 420;
  canvas.height = 540;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#0D1628";
  ctx.fillRect(0, 0, 420, 540);
  ctx.fillStyle = "#172840";
  ctx.fillRect(0, 0, 420, 74);
  ctx.fillStyle = "#20BFD5";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("DIGITAL MEDICINE TABLE", 24, 46);

  const rows = [
    ["Augmentin", "625 mg", "Morning / Night"],
    ["Risek", "20 mg", "Before Breakfast"],
    ["Panadol", "500 mg", "Every 8 hrs SOS"],
    ["Safety", "<85%", "Verification Alert"],
  ];

  rows.forEach((r, idx) => {
    const y = 115 + idx * 90;
    ctx.fillStyle = idx === 3 ? "rgba(127, 29, 29, 0.45)" : "#121F33";
    ctx.fillRect(22, y, 376, 72);
    ctx.strokeStyle = idx === 3 ? "#F87171" : "#24364D";
    ctx.lineWidth = 2;
    ctx.strokeRect(22, y, 376, 72);

    ctx.fillStyle = "#F1F5FA";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText(r[0], 36, y + 30);
    ctx.fillStyle = "#A7B5C9";
    ctx.font = "15px sans-serif";
    ctx.fillText(`${r[1]}  •  ${r[2]}`, 36, y + 54);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function IntroOrProblemScene({ mode }: { mode: "intro" | "problem" }) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const tex = useMemo(() => createHandwrittenTexture(), []);

  useEffect(() => {
    return () => tex.dispose();
  }, [tex]);

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * (mode === "intro" ? 0.35 : 0.22);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        -state.pointer.y * 0.18,
        delta * 3
      );
    }
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * 0.45;
    }
  });

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[5, 6, 5]} intensity={1.3} color="#F1F5FA" />
      <pointLight
        position={[-4, 2, 4]}
        intensity={1.4}
        color={mode === "problem" ? "#F87171" : "#20BFD5"}
      />
      <Sparkles
        count={28}
        scale={[6, 4.5, 3]}
        size={2.2}
        color={mode === "problem" ? "#F87171" : "#20BFD5"}
      />

      <Float speed={1.7} rotationIntensity={0.2} floatIntensity={0.4}>
        <group ref={groupRef}>
          <RoundedBox args={[2.1, 2.75, 0.1]} radius={0.1} smoothness={4}>
            <meshPhysicalMaterial
              color="#172840"
              roughness={0.22}
              metalness={0.35}
            />
          </RoundedBox>
          <mesh position={[0, 0, 0.056]}>
            <planeGeometry args={[1.96, 2.6]} />
            <meshBasicMaterial map={tex} />
          </mesh>

          <mesh position={[1.55, 0.85, 0.55]}>
            <octahedronGeometry args={[0.38, 1]} />
            <meshPhysicalMaterial
              color={mode === "problem" ? "#F87171" : "#20BFD5"}
              emissive={mode === "problem" ? "#F87171" : "#398BFF"}
              emissiveIntensity={0.75}
              wireframe
            />
          </mesh>

          <mesh ref={ringRef} rotation={[0.45, 0.3, 0]}>
            <torusGeometry args={[2.05, 0.028, 16, 80]} />
            <meshStandardMaterial
              color={mode === "problem" ? "#F87171" : "#20BFD5"}
              emissive={mode === "problem" ? "#F87171" : "#20BFD5"}
              emissiveIntensity={0.9}
            />
          </mesh>
        </group>
      </Float>
    </>
  );
}

function SolutionTransformationScene({
  activeStep,
}: {
  activeStep: number;
}) {
  const pulseRef = useRef<THREE.Mesh>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const leftTex = useMemo(() => createHandwrittenTexture(), []);
  const rightTex = useMemo(() => createDigitalOutputTexture(), []);

  useEffect(() => {
    return () => {
      leftTex.dispose();
      rightTex.dispose();
    };
  }, [leftTex, rightTex]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (pulseRef.current) {
      const norm = ((t * 0.55) % 1) * 4.6 - 2.3;
      pulseRef.current.position.x = norm;
      pulseRef.current.position.y = Math.sin(t * 4) * 0.12;
    }
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.9;
      coreRef.current.rotation.x += delta * 0.45;
    }
  });

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[4, 6, 6]} intensity={1.2} />
      <pointLight position={[0, 1, 3]} intensity={1.5} color="#20BFD5" />
      <Sparkles count={30} scale={[7, 4, 2]} size={2.1} color="#20BFD5" />

      <Float speed={1.5} floatIntensity={0.25}>
        <group position={[-2.25, 0, 0]} rotation={[0, 0.25, 0]}>
          <RoundedBox args={[1.55, 2.05, 0.08]} radius={0.08} smoothness={4}>
            <meshStandardMaterial color="#172840" />
          </RoundedBox>
          <mesh position={[0, 0, 0.045]}>
            <planeGeometry args={[1.42, 1.92]} />
            <meshBasicMaterial map={leftTex} />
          </mesh>
        </group>
      </Float>

      <group position={[0, 0, 0.25]}>
        <mesh ref={coreRef}>
          <icosahedronGeometry args={[0.62, 1]} />
          <meshPhysicalMaterial
            color="#20BFD5"
            emissive="#398BFF"
            emissiveIntensity={0.85}
            wireframe
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.34, 24, 24]} />
          <meshStandardMaterial
            color="#0D1628"
            emissive="#20BFD5"
            emissiveIntensity={0.7 + (activeStep % 3) * 0.2}
          />
        </mesh>
      </group>

      <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.025, 0.025, 4.5, 16]} />
        <meshStandardMaterial
          color="#20BFD5"
          emissive="#20BFD5"
          emissiveIntensity={1.1}
          transparent
          opacity={0.65}
        />
      </mesh>
      <mesh ref={pulseRef} position={[0, 0, 0.1]}>
        <sphereGeometry args={[0.14, 16, 16]} />
        <meshStandardMaterial
          color="#F1F5FA"
          emissive="#20BFD5"
          emissiveIntensity={2.5}
        />
      </mesh>

      <Float speed={1.6} floatIntensity={0.25}>
        <group position={[2.25, 0, 0]} rotation={[0, -0.25, 0]}>
          <RoundedBox args={[1.55, 2.05, 0.08]} radius={0.08} smoothness={4}>
            <meshStandardMaterial color="#172840" />
          </RoundedBox>
          <mesh position={[0, 0, 0.045]}>
            <planeGeometry args={[1.42, 1.92]} />
            <meshBasicMaterial map={rightTex} />
          </mesh>
        </group>
      </Float>
    </>
  );
}

function PresentationFallback({ mode }: { mode: PresentationMode }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center rounded-3xl border border-[#24364D] bg-gradient-to-br from-[#0D1628] to-[#121F33] p-6 text-[#F1F5FA]">
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#24364D] bg-[#172840]">
          <FileText className="h-8 w-8 text-[#20BFD5]" />
        </div>
        <ArrowRight className="h-6 w-6 text-[#20BFD5]" />
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#20BFD5]/30 bg-[#20BFD5]/15">
          <SparklesIcon className="h-8 w-8 text-[#20BFD5]" />
        </div>
        <ArrowRight className="h-6 w-6 text-[#398BFF]" />
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/15">
          <Activity className="h-8 w-8 text-emerald-400" />
        </div>
      </div>
      <p className="mt-4 text-sm font-semibold text-[#A7B5C9]">
        {mode === "problem"
          ? "Handwritten Complexity Visualization"
          : "AI Prescription Transformation View"}
      </p>
    </div>
  );
}

export function PresentationScene3D({
  mode,
  activeStep = 0,
  heightClass = "h-[360px]",
}: {
  mode: PresentationMode;
  activeStep?: number;
  heightClass?: string;
}) {
  return (
    <div
      className={`${heightClass} w-full overflow-hidden rounded-3xl border border-[#24364D] bg-gradient-to-br from-[#080E1B] via-[#0D1628] to-[#121F33] shadow-2xl`}
    >
      <WebGLCanvasWrapper
        cameraPosition={mode === "solution" ? [0, 0, 6.2] : [0, 0, 5.2]}
        fov={44}
        fallback={<PresentationFallback mode={mode} />}
      >
        {mode === "solution" || mode === "workflow" ? (
          <SolutionTransformationScene activeStep={activeStep} />
        ) : (
          <IntroOrProblemScene mode={mode} />
        )}
      </WebGLCanvasWrapper>
    </div>
  );
}
