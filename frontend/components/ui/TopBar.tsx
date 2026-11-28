"use client";

interface TopBarProps {
  status: string;
  onHelp: () => void;
  onExit: () => void;
}

export default function TopBar({ status, onHelp, onExit }: TopBarProps) {
  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        paddingTop: "calc(var(--safe-top) + 8px)",
        paddingLeft: 16,
        paddingRight: 16,
        paddingBottom: 8,
        zIndex: 100,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
        background: "linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, transparent 100%)",
      }}
    >
      {/* Exit button */}
      <button
        onClick={onExit}
        aria-label="Keluar"
        style={{
          width: 44,
          height: 44,
          borderRadius: "50%",
          background: "rgba(30,30,30,0.75)",
          border: "none",
          color: "#fff",
          fontSize: 20,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        ✕
      </button>

      {/* Status pill */}
      <div
        style={{
          flex: 1,
          textAlign: "center",
        }}
      >
        <span
          style={{
            display: "inline-block",
            background: "rgba(15,118,110,0.85)",
            color: "#fff",
            fontSize: 13,
            fontWeight: 600,
            borderRadius: 999,
            padding: "4px 14px",
            letterSpacing: "0.02em",
          }}
        >
          {status}
        </span>
      </div>

      {/* Help button */}
      <button
        onClick={onHelp}
        aria-label="Bantuan"
        style={{
          width: 44,
          height: 44,
          borderRadius: "50%",
          background: "rgba(30,30,30,0.75)",
          border: "none",
          color: "#fff",
          fontSize: 18,
          fontWeight: 700,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        ?
      </button>
    </div>
  );
}
