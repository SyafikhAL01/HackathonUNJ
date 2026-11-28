"use client";

import { useEffect, useRef, useCallback, useState } from "react";

type CameraCallbacks = {
  onReady: () => void;
  onNeedsTap: () => void;
  onError: (msg: string) => void;
};

interface ZoomCapabilities {
  zoom?: {
    min?: number;
    max?: number;
    step?: number;
  };
}

export const MIN_CAMERA_ZOOM = 1.0;
export const MAX_CAMERA_ZOOM = 3.0;

export function useCamera(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  callbacks: CameraCallbacks
) {
  const streamRef = useRef<MediaStream | null>(null);
  const startedRef = useRef(false);
  const activeRunIdRef = useRef(0);
  const callbacksRef = useRef(callbacks);
  const [digitalZoom, setDigitalZoom] = useState(1.0);
  const [isMirrored, setIsMirrored] = useState(false);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const currentDeviceIdRef = useRef<string | null>(null);

  useEffect(() => {
    callbacksRef.current = callbacks;
  }, [callbacks]);

  const stopCamera = useCallback(() => {
    activeRunIdRef.current += 1;
    startedRef.current = false;
    setDigitalZoom(1.0);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.onloadedmetadata = null;
      videoRef.current.srcObject = null;
    }
  }, [videoRef]);

  const refreshDevices = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      setVideoDevices(devices.filter((d) => d.kind === "videoinput"));
    } catch {
      // Ignore enumerateDevices errors
    }
  }, []);

  const applyCameraZoom = useCallback(async (requestedZoom: number): Promise<number> => {
    const clampedTarget = Math.min(
      MAX_CAMERA_ZOOM,
      Math.max(MIN_CAMERA_ZOOM, requestedZoom)
    );

    const track = streamRef.current?.getVideoTracks()[0];
    if (track && typeof track.getCapabilities === "function") {
      try {
        const caps = track.getCapabilities() as MediaTrackCapabilities & ZoomCapabilities;
        if (caps.zoom && typeof caps.zoom.min === "number" && typeof caps.zoom.max === "number") {
          const min = caps.zoom.min;
          const max = caps.zoom.max;
          const step = caps.zoom.step && caps.zoom.step > 0 ? caps.zoom.step : 0.1;
          let hwZoom = Math.min(max, Math.max(min, clampedTarget));
          hwZoom = Math.round((hwZoom - min) / step) * step + min;
          hwZoom = Math.min(max, Math.max(min, +hwZoom.toFixed(2)));

          await track.applyConstraints({
            advanced: [{ zoom: hwZoom } as unknown as MediaTrackConstraintSet],
          });
          setDigitalZoom(1.0);
          return hwZoom;
        }
      } catch {
        // Fallback to digital CSS zoom if hardware zoom fails or is unsupported
      }
    }

    const digital = +clampedTarget.toFixed(2);
    setDigitalZoom(digital);
    return digital;
  }, []);

  const resetCameraZoom = useCallback(async () => {
    await applyCameraZoom(1.0);
  }, [applyCameraZoom]);

  const startCamera = useCallback(
    async (explicitDeviceId?: string) => {
      if (startedRef.current && !explicitDeviceId) return;
      if (explicitDeviceId) {
        stopCamera();
      }
      startedRef.current = true;
      const runId = ++activeRunIdRef.current;

      if (
        typeof window !== "undefined" &&
        window.location.protocol !== "https:" &&
        window.location.hostname !== "localhost" &&
        window.location.hostname !== "127.0.0.1"
      ) {
        startedRef.current = false;
        callbacksRef.current.onError(
          "Kamera membutuhkan HTTPS. Buka halaman ini lewat https:// atau gunakan npm run dev:phone."
        );
        return;
      }

      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        startedRef.current = false;
        callbacksRef.current.onError("Browser ini tidak mendukung akses kamera.");
        return;
      }

      try {
        const videoConstraints: MediaTrackConstraints = explicitDeviceId
          ? { deviceId: { exact: explicitDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } };

        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });

        if (activeRunIdRef.current !== runId) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const track = stream.getVideoTracks()[0];
        const settings = track?.getSettings?.();
        currentDeviceIdRef.current = settings?.deviceId ?? null;

        // Front camera or laptop webcam (not explicitly "environment") should be mirrored
        const facing = settings?.facingMode;
        const isRear = facing === "environment";
        setIsMirrored(!isRear);

        void refreshDevices();

        const video = videoRef.current;
        if (!video) {
          stream.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
          startedRef.current = false;
          callbacksRef.current.onNeedsTap();
          return;
        }

        video.srcObject = stream;

        const handleReady = async () => {
          if (activeRunIdRef.current !== runId) return;
          try {
            await video.play();
            callbacksRef.current.onReady();
          } catch {
            startedRef.current = false;
            callbacksRef.current.onNeedsTap();
          }
        };

        if (video.readyState >= 1) {
          void handleReady();
        } else {
          video.onloadedmetadata = () => {
            void handleReady();
          };
        }
      } catch (err: unknown) {
        if (activeRunIdRef.current !== runId) return;
        startedRef.current = false;
        const e = err as { name?: string; message?: string };
        if (e.name === "NotAllowedError" || e.name === "PermissionDeniedError") {
          callbacksRef.current.onError(
            "Izin kamera ditolak. Aktifkan izin kamera di pengaturan browser lalu tekan Coba Lagi."
          );
        } else if (e.name === "NotFoundError" || e.name === "DevicesNotFoundError") {
          callbacksRef.current.onError("Kamera tidak ditemukan pada perangkat ini.");
        } else if (e.name === "NotReadableError" || e.name === "TrackStartError") {
          callbacksRef.current.onError(
            "Kamera sedang dipakai aplikasi lain. Tutup aplikasi kamera lain lalu coba lagi."
          );
        } else {
          callbacksRef.current.onError(
            "Gagal mengakses kamera: " + (e.message || "kesalahan tidak diketahui")
          );
        }
      }
    },
    [videoRef, stopCamera, refreshDevices]
  );

  const switchCamera = useCallback(async () => {
    if (videoDevices.length < 2) return;
    const currentIdx = videoDevices.findIndex(
      (d) => d.deviceId === currentDeviceIdRef.current
    );
    const nextIdx = (currentIdx + 1) % videoDevices.length;
    const nextDevice = videoDevices[nextIdx];
    if (nextDevice) {
      await startCamera(nextDevice.deviceId);
    }
  }, [videoDevices, startCamera]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  return {
    startCamera,
    stopCamera,
    switchCamera,
    hasMultipleCameras: videoDevices.length > 1,
    isMirrored,
    applyCameraZoom,
    resetCameraZoom,
    digitalZoom,
  };
}
