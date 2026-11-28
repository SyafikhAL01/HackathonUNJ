"use client";

import { useState, useCallback, useRef } from "react";

interface MicButtonProps {
  label: string;
  onPress: () => void;
  onRelease: () => void;
  disabled?: boolean;
  color?: string;
}

export default function MicButton({
  label,
  onPress,
  onRelease,
  disabled = false,
  color = "#0F766E",
}: MicButtonProps) {
  const [pressed, setPressed] = useState(false);
  const pressedRef = useRef(false);

  const handlePressStart = useCallback(
    (e: React.TouchEvent | React.MouseEvent) => {
      e.preventDefault();
      if (disabled || pressedRef.current) return;
      pressedRef.current = true;
      setPressed(true);
      onPress();
    },
    [disabled, onPress]
  );

  const handlePressEnd = useCallback(
    (e: React.TouchEvent | React.MouseEvent) => {
      e.preventDefault();
      if (!pressedRef.current) return;
      pressedRef.current = false;
      setPressed(false);
      onRelease();
    },
    [onRelease]
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      <button
        onTouchStart={handlePressStart}
        onTouchEnd={handlePressEnd}
        onTouchCancel={handlePressEnd}
        onMouseDown={handlePressStart}
        onMouseUp={handlePressEnd}
        onMouseLeave={handlePressEnd}
        disabled={disabled}
        aria-label={label}
        style={{
          width: 58,
          height: 58,
          borderRadius: "50%",
          background: pressed
            ? "rgba(255,209,102,0.95)"
            : color,
          border: "none",
          cursor: disabled ? "not-allowed" : "pointer",
          fontSize: 24,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: pressed
            ? "0 0 0 8px rgba(255,209,102,0.3)"
            : "0 4px 20px rgba(0,0,0,0.5)",
          transform: pressed ? "scale(0.93)" : "scale(1)",
          transition: "all 0.1s ease",
          userSelect: "none",
          WebkitUserSelect: "none",
          touchAction: "none",
        }}
      >
        🎤
      </button>
      <span
        style={{
          color: "#fff",
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: "0.04em",
          textShadow: "0 1px 3px rgba(0,0,0,0.8)",
          userSelect: "none",
        }}
      >
        {label}
      </span>
    </div>
  );
}
