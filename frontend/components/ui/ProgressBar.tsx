"use client";

interface ProgressBarProps {
  current: number; // 0-based
  total: number;
}

export default function ProgressBar({ current, total }: ProgressBarProps) {
  return (
    <div
      style={{
        display: "flex",
        gap: 6,
        justifyContent: "center",
        marginBottom: 8,
      }}
    >
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          style={{
            height: 4,
            flex: 1,
            maxWidth: 60,
            borderRadius: 2,
            background: i <= current ? "#FFD166" : "rgba(255,255,255,0.3)",
            transition: "background 0.3s",
          }}
        />
      ))}
    </div>
  );
}
