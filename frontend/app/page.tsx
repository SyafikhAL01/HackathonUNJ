"use client";

import dynamic from "next/dynamic";

// Load the full AR experience only on client, no SSR
const ARExperience = dynamic(() => import("@/components/ARExperience"), {
  ssr: false,
  loading: () => (
    <div
      style={{
        position: "fixed",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0a1a1a",
        color: "#fff",
        fontSize: 16,
      }}
    >
      Memuat MedTwin-AR...
    </div>
  ),
});

export default function HomePage() {
  return <ARExperience />;
}
