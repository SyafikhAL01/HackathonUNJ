"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface DummyDeviceProps {
  visible: boolean;
  position: [number, number, number];
  scale: number;
  stepIndex: number;
  isDemo: boolean;
  highlighted: boolean;
}

export default function DummyDevice({
  visible,
  position,
  scale,
  stepIndex,
  isDemo,
  highlighted,
}: DummyDeviceProps) {
  const startRingRef = useRef<THREE.Mesh>(null!);
  const startBtnRef = useRef<THREE.Mesh>(null!);

  // Offline canvas texture for "120 / 80" display
  const screenTexture = useMemo(() => {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 192;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#102020";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#4ade80";
      ctx.font = "bold 56px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("120 / 80", canvas.width / 2, canvas.height / 2);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText("mmHg", canvas.width / 2, canvas.height - 28);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  useFrame(({ clock }) => {
    // Pulsing yellow ring around START button on step 2 (stepIndex === 1)
    if (isDemo && stepIndex === 1 && startRingRef.current) {
      const t = clock.getElapsedTime();
      const pulseScale = 1 + Math.sin(t * 5) * 0.2;
      startRingRef.current.scale.set(pulseScale, pulseScale, 1);
      const mat = startRingRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.55 + Math.sin(t * 5) * 0.4;
    }
    if (isDemo && stepIndex === 1 && startBtnRef.current) {
      const t = clock.getElapsedTime();
      const mat = startBtnRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.4 + Math.sin(t * 5) * 0.35;
    }
  });

  if (!visible) return null;

  // Enlarge slightly during demonstration steps
  const bodyScale = isDemo ? scale * 1.18 : scale;
  const showStartPulse = isDemo && stepIndex === 1;

  return (
    <group position={position} scale={[bodyScale, bodyScale, bodyScale]}>
      {/* Main body - white rounded-look box */}
      <mesh castShadow>
        <boxGeometry args={[0.36, 0.5, 0.1]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.35} metalness={0.08} />
      </mesh>

      {/* Top/bottom bezel accent */}
      <mesh position={[0, 0, 0.048]}>
        <boxGeometry args={[0.32, 0.46, 0.01]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
      </mesh>

      {/* Dark screen with "120 / 80" */}
      <mesh position={[0, 0.08, 0.056]}>
        <planeGeometry args={[0.26, 0.19]} />
        {screenTexture ? (
          <meshBasicMaterial map={screenTexture} />
        ) : (
          <meshStandardMaterial color="#102020" />
        )}
      </mesh>

      {/* Small grey button */}
      <mesh position={[0.09, -0.08, 0.056]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.016, 20]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.5} />
      </mesh>

      {/* Green START button */}
      <mesh ref={startBtnRef} position={[-0.02, -0.14, 0.056]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.02, 28]} />
        <meshStandardMaterial
          color="#22c55e"
          emissive={showStartPulse ? "#22c55e" : "#000000"}
          emissiveIntensity={showStartPulse ? 0.5 : 0}
          roughness={0.3}
        />
      </mesh>

      {/* Pulsing yellow ring on START button (Step 2) */}
      {showStartPulse && (
        <mesh ref={startRingRef} position={[-0.02, -0.14, 0.068]}>
          <ringGeometry args={[0.056, 0.078, 32]} />
          <meshBasicMaterial color="#FFD166" transparent opacity={0.9} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Yellow highlight frame during confirm/demo */}
      {highlighted && (
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.42, 0.56, 0.12]} />
          <meshStandardMaterial
            color="#FFD166"
            wireframe
            emissive="#FFD166"
            emissiveIntensity={0.8}
          />
        </mesh>
      )}
    </group>
  );
}
