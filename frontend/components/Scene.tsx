"use client";

import { Suspense, useRef, useState, useEffect, useCallback } from "react";
import { Canvas } from "@react-three/fiber";
import { useProgress } from "@react-three/drei";
import DoctorModel from "./DoctorModel";
import DummyDevice from "./DummyDevice";
import type { AnimationName } from "@/lib/steps";
import type { AppStage } from "@/lib/flow";
import { MIN_CAMERA_ZOOM, MAX_CAMERA_ZOOM } from "@/hooks/useCamera";

export type ZoomMode = "character" | "camera";

interface SceneProps {
  animationName: AnimationName;
  stage: AppStage;
  stepIndex: number;
  repeatKey: number;
  resetTrigger: number;
  onCameraZoomChange: (zoom: number) => Promise<number>;
  onCameraZoomReset: () => Promise<void>;
}

interface GestureState {
  mode: "none" | "rotate" | "panPinch";
  pinchActive: boolean;
  lastX: number;
  lastY: number;
  lastCenterX: number;
  lastCenterY: number;
  lastDist: number;
}

interface MouseState {
  mode: "none" | "rotate" | "pan";
  lastX: number;
  lastY: number;
}

const MIN_CHAR_SCALE = 0.4;
const MAX_CHAR_SCALE = 2.5;

function ModelLoadingOverlay() {
  const { active, progress } = useProgress();
  if (!active) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        zIndex: 60,
        background: "rgba(0,0,0,0.75)",
        color: "#fff",
        padding: "12px 18px",
        borderRadius: 14,
        fontSize: 13,
        fontWeight: 600,
        pointerEvents: "none",
        textAlign: "center",
      }}
    >
      Memuat dokter 3D... {Math.round(progress)}%
    </div>
  );
}

const controlBtnStyle: React.CSSProperties = {
  width: 44,
  height: 44,
  borderRadius: "50%",
  background: "rgba(0,0,0,0.58)",
  border: "1px solid rgba(255,255,255,0.3)",
  color: "#fff",
  fontSize: 16,
  fontWeight: 700,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

export default function Scene({
  animationName,
  stage,
  stepIndex,
  repeatKey,
  resetTrigger,
  onCameraZoomChange,
  onCameraZoomReset,
}: SceneProps) {
  const [docOffset, setDocOffset] = useState<[number, number, number]>([0, 0, 0]);
  const [docScale, setDocScale] = useState(1.0);
  const [docRotY, setDocRotY] = useState(0);
  const [zoomMode, setZoomMode] = useState<ZoomMode>("character");
  const [cameraZoom, setCameraZoom] = useState(1.0);
  const [zoomBadge, setZoomBadge] = useState<string | null>(null);
  const badgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [metrics, setMetrics] = useState({
    viewportWidth: 2.15,
    viewportHeight: 4.66,
    feetY: -2.33,
    baseX: 0,
  });

  const zoomModeRef = useRef(zoomMode);
  const cameraZoomRef = useRef(cameraZoom);
  useEffect(() => {
    zoomModeRef.current = zoomMode;
  }, [zoomMode]);
  useEffect(() => {
    cameraZoomRef.current = cameraZoom;
  }, [cameraZoom]);

  const showZoomBadge = useCallback((value: number) => {
    setZoomBadge(`${value.toFixed(1)}x`);
    if (badgeTimerRef.current) clearTimeout(badgeTimerRef.current);
    badgeTimerRef.current = setTimeout(() => {
      setZoomBadge(null);
    }, 1000);
  }, []);

  useEffect(() => {
    return () => {
      if (badgeTimerRef.current) clearTimeout(badgeTimerRef.current);
    };
  }, []);

  // Dummy device positioned beside the doctor, clamped within viewport width
  const rawDeviceX = metrics.baseX + docOffset[0] + Math.min(metrics.viewportWidth * 0.24, 0.85);
  const clampedDeviceX = Math.min(metrics.viewportWidth * 0.36, rawDeviceX);
  const devicePos: [number, number, number] = [
    clampedDeviceX,
    metrics.feetY + docOffset[1] + metrics.viewportHeight * 0.44,
    docOffset[2] + 0.12,
  ];

  const showDevice = stage === "confirm" || stage === "step" || stage === "done";
  const isDemo = stage === "step";
  const deviceHighlighted = stage === "confirm" || stage === "step";

  const gestureRef = useRef<GestureState>({
    mode: "none",
    pinchActive: false,
    lastX: 0,
    lastY: 0,
    lastCenterX: 0,
    lastCenterY: 0,
    lastDist: 0,
  });

  const mouseRef = useRef<MouseState>({
    mode: "none",
    lastX: 0,
    lastY: 0,
  });

  const containerRef = useRef<HTMLDivElement>(null);

  const getDist = (touches: TouchList) =>
    Math.hypot(
      touches[0].clientX - touches[1].clientX,
      touches[0].clientY - touches[1].clientY
    );

  const getCenter = (touches: TouchList) => ({
    x: (touches[0].clientX + touches[1].clientX) / 2,
    y: (touches[0].clientY + touches[1].clientY) / 2,
  });

  // Touch gestures: 1-finger rotate, 2-finger pan + pinch zoom
  const handleTouchStart = useCallback((e: TouchEvent) => {
    if ((e.target as HTMLElement)?.closest("button")) return;
    e.preventDefault();
    const g = gestureRef.current;
    if (e.touches.length === 1 && !g.pinchActive) {
      g.mode = "rotate";
      g.lastX = e.touches[0].clientX;
      g.lastY = e.touches[0].clientY;
    } else if (e.touches.length === 2) {
      g.mode = "panPinch";
      g.pinchActive = true;
      const c = getCenter(e.touches);
      g.lastCenterX = c.x;
      g.lastCenterY = c.y;
      g.lastDist = getDist(e.touches);
    }
  }, []);

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      const g = gestureRef.current;
      if (g.mode === "none") return;
      e.preventDefault();

      if (g.mode === "rotate" && !g.pinchActive && e.touches.length === 1) {
        const dx = e.touches[0].clientX - g.lastX;
        g.lastX = e.touches[0].clientX;
        g.lastY = e.touches[0].clientY;
        setDocRotY((r) => r + (dx / window.innerWidth) * Math.PI * 1.8);
      } else if (g.mode === "panPinch" && e.touches.length === 2) {
        const c = getCenter(e.touches);
        const dx = ((c.x - g.lastCenterX) / window.innerWidth) * 3.0;
        const dy = -((c.y - g.lastCenterY) / window.innerHeight) * 4.2;
        g.lastCenterX = c.x;
        g.lastCenterY = c.y;

        setDocOffset((p) => [
          Math.max(-1.8, Math.min(1.8, p[0] + dx)),
          Math.max(-1.0, Math.min(1.0, p[1] + dy)),
          p[2],
        ]);

        const dist = getDist(e.touches);
        if (g.lastDist > 0) {
          const ratio = dist / g.lastDist;
          if (zoomModeRef.current === "character") {
            setDocScale((s) => {
              const next = Math.min(
                MAX_CHAR_SCALE,
                Math.max(MIN_CHAR_SCALE, +(s * ratio).toFixed(2))
              );
              showZoomBadge(next);
              return next;
            });
          } else {
            const nextCam = Math.min(
              MAX_CAMERA_ZOOM,
              Math.max(MIN_CAMERA_ZOOM, +(cameraZoomRef.current * ratio).toFixed(2))
            );
            setCameraZoom(nextCam);
            showZoomBadge(nextCam);
            void onCameraZoomChange(nextCam);
          }
        }
        g.lastDist = dist;
      }
    },
    [onCameraZoomChange, showZoomBadge]
  );

  const handleTouchEnd = useCallback((e: TouchEvent) => {
    const g = gestureRef.current;
    if (e.touches.length === 0) {
      g.mode = "none";
      g.pinchActive = false;
    } else if (e.touches.length < 2) {
      g.mode = "none";
    }
  }, []);

  // Mouse controls: left drag = rotate, right drag = pan, scroll = zoom
  const handleMouseDown = useCallback((e: MouseEvent) => {
    if ((e.target as HTMLElement)?.closest("button")) return;
    if (e.button === 0) {
      mouseRef.current = { mode: "rotate", lastX: e.clientX, lastY: e.clientY };
    } else if (e.button === 2) {
      mouseRef.current = { mode: "pan", lastX: e.clientX, lastY: e.clientY };
    }
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    const m = mouseRef.current;
    if (m.mode === "none") return;
    const dx = e.clientX - m.lastX;
    const dy = e.clientY - m.lastY;
    m.lastX = e.clientX;
    m.lastY = e.clientY;

    if (m.mode === "rotate") {
      setDocRotY((r) => r + (dx / Math.max(400, window.innerWidth)) * Math.PI * 2.2);
    } else if (m.mode === "pan") {
      const worldDx = (dx / window.innerWidth) * 4.5;
      const worldDy = -(dy / window.innerHeight) * 4.5;
      setDocOffset((p) => [
        Math.max(-2.2, Math.min(2.2, p[0] + worldDx)),
        Math.max(-1.0, Math.min(1.0, p[1] + worldDy)),
        p[2],
      ]);
    }
  }, []);

  const handleMouseUp = useCallback(() => {
    mouseRef.current.mode = "none";
  }, []);

  const handleWheel = useCallback(
    (e: WheelEvent) => {
      e.preventDefault();
      const direction = e.deltaY < 0 ? 1 : -1;
      if (zoomModeRef.current === "character") {
        setDocScale((s) => {
          const next = Math.min(
            MAX_CHAR_SCALE,
            Math.max(MIN_CHAR_SCALE, +(s + direction * 0.1).toFixed(2))
          );
          showZoomBadge(next);
          return next;
        });
      } else {
        const nextCam = Math.min(
          MAX_CAMERA_ZOOM,
          Math.max(MIN_CAMERA_ZOOM, +(cameraZoomRef.current + direction * 0.15).toFixed(2))
        );
        setCameraZoom(nextCam);
        showZoomBadge(nextCam);
        void onCameraZoomChange(nextCam);
      }
    },
    [onCameraZoomChange, showZoomBadge]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener("touchstart", handleTouchStart, { passive: false });
    el.addEventListener("touchmove", handleTouchMove, { passive: false });
    el.addEventListener("touchend", handleTouchEnd, { passive: false });
    el.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      el.removeEventListener("touchstart", handleTouchStart);
      el.removeEventListener("touchmove", handleTouchMove);
      el.removeEventListener("touchend", handleTouchEnd);
      el.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      el.removeEventListener("wheel", handleWheel);
    };
  }, [
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleWheel,
  ]);

  const handleReset = useCallback(() => {
    setDocOffset([0, 0, 0]);
    setDocScale(1.0);
    setDocRotY(0);
    setCameraZoom(1.0);
    void onCameraZoomReset();
    showZoomBadge(1.0);
  }, [onCameraZoomReset, showZoomBadge]);

  useEffect(() => {
    if (resetTrigger > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      handleReset();
    }
  }, [resetTrigger, handleReset]);

  const handleZoomIn = useCallback(() => {
    if (zoomMode === "character") {
      setDocScale((s) => {
        const next = Math.min(MAX_CHAR_SCALE, +(s + 0.2).toFixed(2));
        showZoomBadge(next);
        return next;
      });
    } else {
      const next = Math.min(MAX_CAMERA_ZOOM, +(cameraZoom + 0.25).toFixed(2));
      setCameraZoom(next);
      showZoomBadge(next);
      void onCameraZoomChange(next);
    }
  }, [zoomMode, cameraZoom, onCameraZoomChange, showZoomBadge]);

  const handleZoomOut = useCallback(() => {
    if (zoomMode === "character") {
      setDocScale((s) => {
        const next = Math.max(MIN_CHAR_SCALE, +(s - 0.2).toFixed(2));
        showZoomBadge(next);
        return next;
      });
    } else {
      const next = Math.max(MIN_CAMERA_ZOOM, +(cameraZoom - 0.25).toFixed(2));
      setCameraZoom(next);
      showZoomBadge(next);
      void onCameraZoomChange(next);
    }
  }, [zoomMode, cameraZoom, onCameraZoomChange, showZoomBadge]);

  const handleRotateLeft = useCallback(() => {
    setDocRotY((r) => r - Math.PI / 6);
  }, []);

  const handleRotateRight = useCallback(() => {
    setDocRotY((r) => r + Math.PI / 6);
  }, []);

  return (
    <div
      ref={containerRef}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10,
        touchAction: "none",
      }}
    >
      <ModelLoadingOverlay />

      {/* Brief zoom value pill (1s) */}
      {zoomBadge && (
        <div
          style={{
            position: "fixed",
            top: "calc(var(--safe-top) + 64px)",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 60,
            background: "rgba(0,0,0,0.72)",
            color: "#FFD166",
            borderRadius: 999,
            padding: "4px 12px",
            fontSize: 12,
            fontWeight: 700,
            pointerEvents: "none",
          }}
        >
          {zoomMode === "character" ? "Karakter" : "Kamera"} {zoomBadge}
        </div>
      )}

      {/* Right-side controls: mode toggle + single +/- zoom + rotate + reset */}
      <div
        style={{
          position: "fixed",
          top: "calc(var(--safe-top) + 64px)",
          right: 12,
          zIndex: 40,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          gap: 6,
        }}
      >
        <div
          style={{
            display: "flex",
            background: "rgba(0,0,0,0.62)",
            border: "1px solid rgba(255,255,255,0.28)",
            borderRadius: 999,
            padding: 2,
            gap: 2,
          }}
        >
          <button
            onClick={() => setZoomMode("character")}
            style={{
              minHeight: 36,
              padding: "0 8px",
              borderRadius: 999,
              border: "none",
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
              background: zoomMode === "character" ? "#FFD166" : "transparent",
              color: zoomMode === "character" ? "#1a1a1a" : "#fff",
            }}
          >
            Karakter
          </button>
          <button
            onClick={() => setZoomMode("camera")}
            style={{
              minHeight: 36,
              padding: "0 8px",
              borderRadius: 999,
              border: "none",
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
              background: zoomMode === "camera" ? "#FFD166" : "transparent",
              color: zoomMode === "camera" ? "#1a1a1a" : "#fff",
            }}
          >
            Kamera
          </button>
        </div>

        <button onClick={handleZoomIn} style={controlBtnStyle} aria-label="Perbesar">
          +
        </button>
        <button onClick={handleZoomOut} style={controlBtnStyle} aria-label="Perkecil">
          −
        </button>
        <button onClick={handleRotateLeft} style={controlBtnStyle} aria-label="Putar kiri">
          ↺
        </button>
        <button onClick={handleRotateRight} style={controlBtnStyle} aria-label="Putar kanan">
          ↻
        </button>
        <button onClick={handleReset} style={controlBtnStyle} aria-label="Reset posisi dokter dan kamera">
          ⌖
        </button>
      </div>

      <Canvas
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 5], fov: 50 }}
        style={{ background: "transparent" }}
        shadows
      >
        <ambientLight intensity={0.75} />
        <hemisphereLight args={["#ffffff", "#888888", 0.5]} />
        <directionalLight
          position={[3, 6, 4]}
          intensity={1.1}
          castShadow
          shadow-mapSize={[512, 512]}
        />

        {/* Soft shadow plane right under doctor's feet */}
        <mesh
          receiveShadow
          rotation={[-Math.PI / 2, 0, 0]}
          position={[metrics.baseX + docOffset[0], metrics.feetY + docOffset[1], docOffset[2]]}
        >
          <planeGeometry args={[2.0 * docScale, 2.0 * docScale]} />
          <shadowMaterial opacity={0.28} transparent />
        </mesh>

        <Suspense fallback={null}>
          <DoctorModel
            animationName={animationName}
            position={docOffset}
            scale={docScale}
            rotationY={docRotY}
            replayKey={repeatKey}
            onViewportMetrics={setMetrics}
          />
          <DummyDevice
            visible={showDevice}
            position={devicePos}
            scale={docScale * 0.42}
            stepIndex={stepIndex}
            isDemo={isDemo}
            highlighted={deviceHighlighted}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
