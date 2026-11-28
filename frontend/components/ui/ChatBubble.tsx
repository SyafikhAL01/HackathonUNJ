"use client";

type BubbleVariant = "doctor" | "user";

interface ChatBubbleProps {
  variant?: BubbleVariant;
  children: React.ReactNode;
}

export default function ChatBubble({ variant = "user", children }: ChatBubbleProps) {
  const isDoctor = variant === "doctor";
  return (
    <div
      style={{
        background: isDoctor ? "#0F766E" : "rgba(255,255,255,0.95)",
        color: isDoctor ? "#fff" : "#1a1a1a",
        borderRadius: isDoctor ? "16px 16px 16px 4px" : "16px 16px 4px 16px",
        padding: "8px 14px",
        fontSize: 13,
        lineHeight: 1.4,
        maxWidth: "85vw",
        alignSelf: isDoctor ? "flex-start" : "flex-end",
        boxShadow: "0 2px 12px rgba(0,0,0,0.3)",
        marginBottom: 0,
      }}
    >
      {children}
    </div>
  );
}
