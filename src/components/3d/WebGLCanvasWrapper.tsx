"use client";

import React, { Component, useMemo, useState, useSyncExternalStore } from "react";
import { Canvas } from "@react-three/fiber";
import { getOptimalDpr, isWebGLAvailable } from "@/lib/webgl";
import { useApp } from "@/context/AppContext";

interface ErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

const emptySubscribe = () => () => {};

interface WebGLCanvasWrapperProps {
  children: React.ReactNode;
  fallback: React.ReactNode;
  className?: string;
  cameraPosition?: [number, number, number];
  fov?: number;
}

export function WebGLCanvasWrapper({
  children,
  fallback,
  className = "h-full w-full",
  cameraPosition = [0, 0, 6.2],
  fov = 42,
}: WebGLCanvasWrapperProps) {
  const { settings } = useApp();
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [contextLost, setContextLost] = useState(false);

  const webglReady = useMemo(
    () => (isMounted ? isWebGLAvailable() : false),
    [isMounted]
  );
  const dpr = useMemo<[number, number]>(
    () => (isMounted ? getOptimalDpr() : [1, 1.5]),
    [isMounted]
  );

  if (!isMounted) {
    return (
      <div
        className={`${className} flex items-center justify-center rounded-3xl border border-[#24364D] bg-gradient-to-br from-[#0D1628] to-[#121F33]`}
      >
        <div className="flex flex-col items-center gap-2 text-xs font-medium text-[#A7B5C9]">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#20BFD5] border-t-transparent" />
          <span>Initializing 3D Scene...</span>
        </div>
      </div>
    );
  }

  if (settings.privacy_preferences.reduced_motion_3d || !webglReady || contextLost) {
    return <div className={className}>{fallback}</div>;
  }

  return (
    <CanvasErrorBoundary fallback={<div className={className}>{fallback}</div>}>
      <div className={className}>
        <Canvas
          dpr={dpr}
          camera={{ position: cameraPosition, fov }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
              setContextLost(true);
            });
          }}
        >
          {children}
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
