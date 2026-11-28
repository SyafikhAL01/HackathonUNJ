"use client";

interface ActionButtonsProps {
  buttons: Array<{
    label: string;
    onClick: () => void;
    variant?: "primary" | "secondary" | "danger";
  }>;
}

const variantStyle = {
  primary: {
    background: "#FFD166",
    color: "#1a1a1a",
    border: "none",
    fontWeight: 700,
  },
  secondary: {
    background: "rgba(255,255,255,0.15)",
    color: "#fff",
    border: "1.5px solid rgba(255,255,255,0.4)",
    fontWeight: 600,
  },
  danger: {
    background: "rgba(239,68,68,0.15)",
    color: "#fca5a5",
    border: "1.5px solid rgba(239,68,68,0.4)",
    fontWeight: 600,
  },
};

export default function ActionButtons({ buttons }: ActionButtonsProps) {
  return (
    <div
      style={{
        display: "flex",
        gap: 10,
        justifyContent: "center",
        flexWrap: "wrap",
      }}
    >
      {buttons.map((btn) => (
        <button
          key={btn.label}
          onClick={btn.onClick}
          style={{
            minWidth: 108,
            minHeight: 44,
            height: 44,
            borderRadius: 22,
            fontSize: 13,
            cursor: "pointer",
            padding: "0 16px",
            ...variantStyle[btn.variant ?? "secondary"],
          }}
        >
          {btn.label}
        </button>
      ))}
    </div>
  );
}
