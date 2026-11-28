"use client";

export type AnimationName = "walk" | "idle" | "cross";

export interface Step {
  id: number;
  animation: AnimationName;
  shortLabel: string;
  title: string;
  speech: string;
  highlight: string | null;
}

export const STEPS: Step[] = [
  {
    id: 0,
    animation: "walk",
    shortLabel: "1 Jalan",
    title: "Langkah 1 dari 3",
    speech: "Siapkan tensimeter, lalu dekatkan ke tempat duduk.",
    highlight: null,
  },
  {
    id: 1,
    animation: "idle",
    shortLabel: "2 Diam",
    title: "Langkah 2 dari 3",
    speech: "Sekarang tekan tombol START, lalu duduk tenang.",
    highlight: "START",
  },
  {
    id: 2,
    animation: "cross",
    shortLabel: "3 Cross",
    title: "Langkah 3 dari 3",
    speech: "Tunggu sampai angka muncul di layar, lalu catat hasilnya.",
    highlight: null,
  },
];

export const CONFIRM_SPEECH =
  "Ini tensimeter digital ya? Kalau benar, aku peragain.";

export const DUMMY_LISTEN_TEXT =
  "Dok, ini alat apa? Cara pakainya gimana?";
