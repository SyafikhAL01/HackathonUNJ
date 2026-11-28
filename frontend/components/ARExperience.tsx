"use client";

import {
  useReducer,
  useRef,
  useCallback,
  useEffect,
  useState,
} from "react";
import dynamic from "next/dynamic";
import CameraFeed from "./CameraFeed";
import TopBar from "./ui/TopBar";
import ProgressBar from "./ui/ProgressBar";
import ChatBubble from "./ui/ChatBubble";
import MicButton from "./ui/MicButton";
import ActionButtons from "./ui/ActionButtons";
import { appReducer, initialState } from "@/lib/flow";
import { STEPS, CONFIRM_SPEECH, DUMMY_LISTEN_TEXT } from "@/lib/steps";
import { useCamera } from "@/hooks/useCamera";
import { useSpeech } from "@/hooks/useSpeech";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

function WaveAnimation() {
  return (
    <div style={{ display: "flex", gap: 4, alignItems: "center", height: 24 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <div
          key={i}
          style={{
            width: 4,
            borderRadius: 2,
            background: "#FFD166",
            animationName: "wave",
            animationDuration: "0.8s",
            animationTimingFunction: "ease-in-out",
            animationIterationCount: "infinite",
            animationDelay: `${i * 0.1}s`,
            height: 4 + (i % 3) * 6,
          }}
        />
      ))}
      <style>{`
        @keyframes wave {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(2.2); }
        }
      `}</style>
    </div>
  );
}

export default function ARExperience() {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const videoRef = useRef<HTMLVideoElement>(null);
  const detectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const micPressTimeRef = useRef<number>(0);
  const [resetTrigger, setResetTrigger] = useState(0);
  const [isMobileLandscape, setIsMobileLandscape] = useState(false);

  const { speak, stop: stopSpeech, unlock: unlockSpeech, isSpeaking } = useSpeech(
    state.muted
  );

  // Landscape overlay ONLY for touch phones when short & landscape, never on desktop
  useEffect(() => {
    const checkOrientation = () => {
      const hasTouch =
        "ontouchstart" in window || (navigator.maxTouchPoints ?? 0) > 0;
      const isCoarse = window.matchMedia("(pointer: coarse)").matches;
      const mobileLandscape =
        (hasTouch || isCoarse) &&
        window.innerWidth > window.innerHeight &&
        window.innerHeight < 500;
      setIsMobileLandscape(mobileLandscape);
    };

    checkOrientation();
    window.addEventListener("resize", checkOrientation);
    window.addEventListener("orientationchange", checkOrientation);
    return () => {
      window.removeEventListener("resize", checkOrientation);
      window.removeEventListener("orientationchange", checkOrientation);
    };
  }, []);

  const clearAllTimers = useCallback(() => {
    if (detectTimerRef.current) {
      clearTimeout(detectTimerRef.current);
      detectTimerRef.current = null;
    }
    if (textIntervalRef.current) {
      clearInterval(textIntervalRef.current);
      textIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearAllTimers();
    };
  }, [clearAllTimers]);

  const onCameraReady = useCallback(() => {
    dispatch({ type: "CAMERA_READY" });
  }, []);

  const onCameraNeedsTap = useCallback(() => {
    dispatch({ type: "CAMERA_NEEDS_TAP" });
  }, []);

  const onCameraError = useCallback((error: string) => {
    dispatch({ type: "CAMERA_ERROR", error });
  }, []);

  const {
    startCamera,
    stopCamera,
    switchCamera,
    hasMultipleCameras,
    isMirrored,
    applyCameraZoom,
    resetCameraZoom,
    digitalZoom,
  } = useCamera(videoRef, {
    onReady: onCameraReady,
    onNeedsTap: onCameraNeedsTap,
    onError: onCameraError,
  });

  // Start camera on mount for both mobile and desktop
  useEffect(() => {
    startCamera();
  }, [startCamera]);

  useEffect(() => {
    if (state.stage === "confirm") {
      speak(CONFIRM_SPEECH);
    }
  }, [state.stage, speak]);

  useEffect(() => {
    if (state.stage === "step") {
      stopSpeech();
      const step = STEPS[state.stepIndex];
      if (step) speak(step.speech);
    }
  }, [state.stage, state.stepIndex, state.repeatCount, speak, stopSpeech]);

  const handleMicPress = useCallback(() => {
    clearAllTimers();
    unlockSpeech();
    stopSpeech();
    dispatch({ type: "MIC_PRESS" });
    micPressTimeRef.current = Date.now();

    let charIdx = 0;
    textIntervalRef.current = setInterval(() => {
      charIdx += 1;
      dispatch({
        type: "LISTENING_TEXT_UPDATE",
        text: DUMMY_LISTEN_TEXT.slice(0, charIdx),
      });
      if (charIdx >= DUMMY_LISTEN_TEXT.length && textIntervalRef.current) {
        clearInterval(textIntervalRef.current);
        textIntervalRef.current = null;
      }
    }, 45);
  }, [clearAllTimers, stopSpeech, unlockSpeech]);

  const handleMicRelease = useCallback(() => {
    const held = Date.now() - micPressTimeRef.current;
    clearAllTimers();

    if (held < 500) {
      dispatch({ type: "MIC_CANCEL" });
      return;
    }

    dispatch({ type: "MIC_RELEASE" });
    detectTimerRef.current = setTimeout(() => {
      dispatch({ type: "DETECTING_DONE" });
    }, 1200);
  }, [clearAllTimers]);

  // Keyboard shortcuts for desktop: ArrowRight, ArrowLeft, 1/2/3, R, hold Space
  useEffect(() => {
    if (state.stage === "init" || state.showHelp) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) {
          handleMicPress();
        }
        return;
      }

      if (e.key === "1" || e.key === "2" || e.key === "3") {
        clearAllTimers();
        unlockSpeech();
        dispatch({ type: "SELECT_STEP", stepIndex: Number(e.key) - 1 });
        return;
      }

      if (e.key === "r" || e.key === "R") {
        setResetTrigger((n) => n + 1);
        return;
      }

      if (e.key === "ArrowRight") {
        e.preventDefault();
        unlockSpeech();
        if (state.stage === "step") {
          stopSpeech();
          dispatch({ type: "STEP_NEXT" });
        } else if (state.stage === "confirm") {
          dispatch({ type: "CONFIRM_YES" });
        }
        return;
      }

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (state.stage === "step" && state.stepIndex > 0) {
          unlockSpeech();
          dispatch({ type: "SELECT_STEP", stepIndex: state.stepIndex - 1 });
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        handleMicRelease();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [
    state.stage,
    state.stepIndex,
    state.showHelp,
    handleMicPress,
    handleMicRelease,
    clearAllTimers,
    unlockSpeech,
    stopSpeech,
  ]);

  const handleExit = useCallback(() => {
    clearAllTimers();
    stopSpeech();
    stopCamera();
    dispatch({ type: "EXIT" });
  }, [clearAllTimers, stopSpeech, stopCamera]);

  const handleActivateCamera = useCallback(() => {
    unlockSpeech();
    dispatch({ type: "CAMERA_RETRY" });
    startCamera();
  }, [startCamera, unlockSpeech]);

  const currentAnim =
    state.stage === "step" ? STEPS[state.stepIndex]?.animation ?? "idle" : "idle";

  const statusLabel = (() => {
    switch (state.stage) {
      case "init":
        return "Memulai kamera...";
      case "ready":
        return "Siap";
      case "listening":
        return "Mendengarkan...";
      case "detecting":
        return "Mengenali alat...";
      case "confirm":
        return "Alat terdeteksi";
      case "step":
        return STEPS[state.stepIndex]?.title ?? "";
      case "done":
        return "Selesai";
    }
  })();

  const showDeviceLabel = state.stage === "confirm" || state.stage === "step";

  return (
    <div style={{ position: "fixed", inset: 0, height: "100dvh", overflow: "hidden" }}>
      {/* Layer 0: Camera feed (mirrored only for front/webcam, never mirroring 3D/UI) */}
      <CameraFeed ref={videoRef} digitalZoom={digitalZoom} mirrored={isMirrored} />

      {state.stage === "init" ? (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 150,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "#0a1a1a",
            padding: 32,
            gap: 20,
          }}
        >
          <div style={{ fontSize: 56 }}>🩺</div>
          <h1
            style={{
              color: "#fff",
              fontSize: 24,
              fontWeight: 700,
              textAlign: "center",
              margin: 0,
            }}
          >
            MedTwin-AR
          </h1>

          {state.cameraError ? (
            <>
              <p
                style={{
                  color: "#fca5a5",
                  textAlign: "center",
                  fontSize: 14,
                  lineHeight: 1.6,
                  maxWidth: 320,
                  margin: 0,
                }}
              >
                {state.cameraError}
              </p>
              <button
                onClick={handleActivateCamera}
                style={{
                  background: "#FFD166",
                  color: "#1a1a1a",
                  border: "none",
                  borderRadius: 24,
                  minHeight: 48,
                  padding: "12px 28px",
                  fontSize: 15,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Coba Lagi
              </button>
            </>
          ) : (
            <>
              <p
                style={{
                  color: "#94a3b8",
                  textAlign: "center",
                  fontSize: 14,
                  margin: 0,
                }}
              >
                {state.needsCameraTap
                  ? "Ketuk tombol di bawah untuk menyalakan kamera."
                  : "Mengaktifkan kamera..."}
              </p>
              <button
                onClick={handleActivateCamera}
                style={{
                  background: "#0F766E",
                  color: "#fff",
                  border: "none",
                  borderRadius: 24,
                  minHeight: 48,
                  padding: "12px 28px",
                  fontSize: 15,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Aktifkan Kamera
              </button>
            </>
          )}

          <p style={{ color: "#64748b", fontSize: 11, textAlign: "center", margin: 0 }}>
            Simulasi, bukan petunjuk resmi medis
          </p>
        </div>
      ) : (
        <>
          {/* Layer 1: 3D Canvas */}
          <Scene
            animationName={currentAnim}
            stage={state.stage}
            stepIndex={state.stepIndex}
            repeatKey={state.repeatCount}
            resetTrigger={resetTrigger}
            onCameraZoomChange={applyCameraZoom}
            onCameraZoomReset={resetCameraZoom}
          />

          {/* Layer 2: TopBar */}
          <TopBar
            status={statusLabel}
            onHelp={() => dispatch({ type: "TOGGLE_HELP" })}
            onExit={handleExit}
          />

          {/* Top-left controls: Mute & Switch Camera (if >1 camera) */}
          <div
            style={{
              position: "fixed",
              top: "calc(var(--safe-top) + 64px)",
              left: 12,
              zIndex: 100,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <button
              onClick={() => dispatch({ type: "TOGGLE_MUTE" })}
              style={{
                width: 44,
                height: 44,
                borderRadius: "50%",
                background: "rgba(0,0,0,0.58)",
                border: "1px solid rgba(255,255,255,0.3)",
                color: "#fff",
                fontSize: 18,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
              aria-label={state.muted ? "Aktifkan suara" : "Bisukan"}
            >
              {state.muted ? "🔇" : "🔊"}
            </button>

            {hasMultipleCameras && (
              <button
                onClick={() => void switchCamera()}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  background: "rgba(0,0,0,0.58)",
                  border: "1px solid rgba(255,255,255,0.3)",
                  color: "#fff",
                  fontSize: 18,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                aria-label="Ganti kamera"
              >
                🔄
              </button>
            )}
          </div>

          {/* Device label overlay */}
          {showDeviceLabel && (
            <div
              style={{
                position: "fixed",
                top: "40%",
                right: 68,
                zIndex: 50,
                background: "rgba(0,0,0,0.72)",
                color: "#FFD166",
                border: "1.5px dashed #FFD166",
                borderRadius: 8,
                padding: "4px 10px",
                fontSize: 11,
                fontWeight: 700,
                pointerEvents: "none",
              }}
            >
              Tensimeter digital
            </div>
          )}

          {/* Bottom UI panel: centered maxWidth 420px on desktop, full width on mobile */}
          <div
            style={{
              position: "fixed",
              bottom: 0,
              left: 0,
              right: 0,
              paddingBottom: "calc(var(--safe-bottom) + 8px)",
              paddingLeft: 12,
              paddingRight: 12,
              paddingTop: 10,
              zIndex: 100,
              background:
                "linear-gradient(to top, rgba(0,0,0,0.48) 0%, rgba(0,0,0,0.2) 70%, transparent 100%)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              pointerEvents: "none",
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: 420,
                display: "flex",
                flexDirection: "column",
                gap: 6,
                alignItems: "center",
                pointerEvents: "auto",
              }}
            >
              {/* Quick step buttons */}
              <div
                style={{
                  display: "flex",
                  gap: 8,
                  width: "100%",
                  justifyContent: "center",
                }}
              >
                {STEPS.map((step) => {
                  const isActive =
                    state.stage === "step" && state.stepIndex === step.id;
                  return (
                    <button
                      key={step.id}
                      onClick={() => {
                        clearAllTimers();
                        unlockSpeech();
                        dispatch({ type: "SELECT_STEP", stepIndex: step.id });
                      }}
                      style={{
                        flex: 1,
                        minHeight: 44,
                        borderRadius: 22,
                        padding: "0 10px",
                        fontSize: 13,
                        fontWeight: isActive ? 700 : 600,
                        cursor: "pointer",
                        background: isActive
                          ? "#FFD166"
                          : "rgba(15, 23, 42, 0.72)",
                        color: isActive ? "#1a1a1a" : "#ffffff",
                        border: isActive
                          ? "none"
                          : "1px solid rgba(255,255,255,0.28)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {step.shortLabel}
                    </button>
                  );
                })}
              </div>

              {state.stage === "ready" && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 8,
                    width: "100%",
                  }}
                >
                  <ChatBubble variant="doctor">{state.readyMessage}</ChatBubble>
                  <MicButton
                    label="Tahan untuk bicara"
                    onPress={handleMicPress}
                    onRelease={handleMicRelease}
                  />
                </div>
              )}

              {state.stage === "listening" && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 8,
                    width: "100%",
                  }}
                >
                  <WaveAnimation />
                  {state.listeningText && (
                    <ChatBubble variant="user">{state.listeningText}</ChatBubble>
                  )}
                  <MicButton
                    label="Lepas untuk kirim"
                    onPress={handleMicPress}
                    onRelease={handleMicRelease}
                    color="#FFD166"
                  />
                </div>
              )}

              {state.stage === "detecting" && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 10,
                    paddingBottom: 10,
                  }}
                >
                  {state.listeningText && (
                    <ChatBubble variant="user">{state.listeningText}</ChatBubble>
                  )}
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <div
                      style={{
                        width: 20,
                        height: 20,
                        border: "2px solid #FFD166",
                        borderTopColor: "transparent",
                        borderRadius: "50%",
                        animation: "spin 0.8s linear infinite",
                      }}
                    />
                    <span style={{ color: "#fff", fontSize: 14, fontWeight: 600 }}>
                      Mengenali alat...
                    </span>
                  </div>
                  <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                </div>
              )}

              {state.stage === "confirm" && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 8,
                    width: "100%",
                  }}
                >
                  <ChatBubble variant="doctor">{CONFIRM_SPEECH}</ChatBubble>
                  <ActionButtons
                    buttons={[
                      {
                        label: "Ya, benar ✓",
                        variant: "primary",
                        onClick: () => {
                          unlockSpeech();
                          dispatch({ type: "CONFIRM_YES" });
                        },
                      },
                      {
                        label: "Bukan",
                        variant: "secondary",
                        onClick: () => {
                          stopSpeech();
                          dispatch({ type: "CONFIRM_NO" });
                        },
                      },
                    ]}
                  />
                </div>
              )}

              {state.stage === "step" && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 6,
                    width: "100%",
                  }}
                >
                  <ProgressBar current={state.stepIndex} total={3} />
                  {isSpeaking && !state.muted && (
                    <span
                      style={{
                        background: "rgba(15,118,110,0.85)",
                        color: "#fff",
                        fontSize: 11,
                        fontWeight: 600,
                        padding: "2px 10px",
                        borderRadius: 999,
                      }}
                    >
                      🔊 Dokter sedang bicara
                    </span>
                  )}
                  <ChatBubble variant="doctor">
                    {STEPS[state.stepIndex]?.speech}
                  </ChatBubble>
                  {state.stepIndex === 1 && (
                    <div
                      style={{
                        background: "rgba(255,209,102,0.18)",
                        border: "1px solid #FFD166",
                        borderRadius: 8,
                        padding: "3px 10px",
                        color: "#FFD166",
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      Tombol START
                    </div>
                  )}
                  <ActionButtons
                    buttons={[
                      {
                        label: "Ulangi",
                        variant: "secondary",
                        onClick: () => {
                          unlockSpeech();
                          dispatch({ type: "STEP_REPEAT" });
                        },
                      },
                      {
                        label: state.stepIndex < 2 ? "Lanjut" : "Selesai",
                        variant: "primary",
                        onClick: () => {
                          unlockSpeech();
                          stopSpeech();
                          dispatch({ type: "STEP_NEXT" });
                        },
                      },
                    ]}
                  />
                  <MicButton
                    label="Tanya lagi"
                    onPress={handleMicPress}
                    onRelease={handleMicRelease}
                    color="#0F766E"
                  />
                </div>
              )}

              {state.stage === "done" && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 8,
                    width: "100%",
                  }}
                >
                  <ChatBubble variant="doctor">
                    Bagus! Kamu sudah selesai mempelajari cara pakai tensimeter.
                  </ChatBubble>
                  <ActionButtons
                    buttons={[
                      {
                        label: "Ulang dari awal",
                        variant: "secondary",
                        onClick: () => dispatch({ type: "RESTART" }),
                      },
                      {
                        label: "Tanya lagi",
                        variant: "primary",
                        onClick: () => dispatch({ type: "ASK_AGAIN" }),
                      },
                    ]}
                  />
                  <MicButton
                    label="Tanya lagi"
                    onPress={handleMicPress}
                    onRelease={handleMicRelease}
                  />
                </div>
              )}

              <p
                style={{
                  color: "rgba(255,255,255,0.5)",
                  fontSize: 10,
                  textAlign: "center",
                  margin: 0,
                }}
              >
                Simulasi, bukan petunjuk resmi medis
              </p>
            </div>
          </div>
        </>
      )}

      {/* Help panel */}
      {state.showHelp && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 200,
            background: "rgba(0,0,0,0.85)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 32,
          }}
          onClick={() => dispatch({ type: "TOGGLE_HELP" })}
        >
          <div
            style={{
              background: "#1e3a3a",
              borderRadius: 20,
              padding: 24,
              maxWidth: 340,
              color: "#fff",
              fontSize: 13,
              lineHeight: 1.65,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ marginTop: 0, color: "#FFD166" }}>Cara Pakai</h2>
            <ul style={{ paddingLeft: 18, margin: 0 }}>
              <li>Tahan tombol mic (atau tahan Spasi) untuk bertanya.</li>
              <li>HP: geser 1 jari putar, geser 2 jari pindah, cubit zoom.</li>
              <li>Desktop: drag kiri putar, drag kanan pindah, scroll zoom.</li>
              <li>Shortcut: tombol 1/2/3 pilih step, Panah Kiri/Kanan, R reset.</li>
              <li>Toggle Karakter/Kamera untuk memilih target zoom + / −.</li>
            </ul>
            <p style={{ color: "#94a3b8", fontSize: 11, marginBottom: 0 }}>
              Simulasi, bukan petunjuk resmi medis.
            </p>
            <button
              onClick={() => dispatch({ type: "TOGGLE_HELP" })}
              style={{
                marginTop: 16,
                width: "100%",
                height: 44,
                borderRadius: 22,
                background: "#FFD166",
                color: "#1a1a1a",
                border: "none",
                fontWeight: 700,
                fontSize: 15,
                cursor: "pointer",
              }}
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Landscape overlay ONLY for touch phones */}
      {isMobileLandscape && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 300,
            background: "rgba(10, 26, 26, 0.96)",
            color: "#fff",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 32,
            gap: 16,
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 48 }}>📱</div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "#FFD166" }}>
            Putar HP ke posisi tegak
          </h2>
          <p style={{ margin: 0, fontSize: 14, color: "#cbd5e1", maxWidth: 280 }}>
            MedTwin-AR di HP menggunakan mode portrait.
          </p>
        </div>
      )}
    </div>
  );
}
