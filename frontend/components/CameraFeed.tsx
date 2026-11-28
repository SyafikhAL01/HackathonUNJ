"use client";

import { forwardRef } from "react";

interface CameraFeedProps {
  className?: string;
  digitalZoom?: number;
  mirrored?: boolean;
}

const CameraFeed = forwardRef<HTMLVideoElement, CameraFeedProps>(
  ({ className, digitalZoom = 1, mirrored = false }, ref) => {
    const transform = mirrored
      ? `scaleX(-1) scale(${digitalZoom})`
      : `scale(${digitalZoom})`;

    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          width: "100%",
          height: "100dvh",
          overflow: "hidden",
          zIndex: 0,
          background: "#000",
        }}
      >
        <video
          ref={ref}
          autoPlay
          playsInline
          muted
          className={className}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform,
            transformOrigin: "center center",
            transition: "transform 0.1s ease-out",
          }}
        />
      </div>
    );
  }
);

CameraFeed.displayName = "CameraFeed";
export default CameraFeed;
