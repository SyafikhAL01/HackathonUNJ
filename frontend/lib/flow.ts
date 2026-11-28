"use client";

export type AppStage =
  | "init"
  | "ready"
  | "listening"
  | "detecting"
  | "confirm"
  | "step"
  | "done";

export interface AppState {
  stage: AppStage;
  stepIndex: number; // 0-2
  micHeld: boolean;
  listeningText: string;
  readyMessage: string;
  muted: boolean;
  showHelp: boolean;
  cameraActive: boolean;
  cameraError: string | null;
  needsCameraTap: boolean;
  repeatCount: number; // triggers animation reset
}

export type AppAction =
  | { type: "CAMERA_READY" }
  | { type: "CAMERA_NEEDS_TAP" }
  | { type: "CAMERA_ERROR"; error: string }
  | { type: "CAMERA_RETRY" }
  | { type: "MIC_PRESS" }
  | { type: "MIC_CANCEL" }
  | { type: "MIC_RELEASE" }
  | { type: "LISTENING_TEXT_UPDATE"; text: string }
  | { type: "DETECTING_DONE" }
  | { type: "CONFIRM_YES" }
  | { type: "CONFIRM_NO" }
  | { type: "STEP_NEXT" }
  | { type: "STEP_REPEAT" }
  | { type: "SELECT_STEP"; stepIndex: number }
  | { type: "RESTART" }
  | { type: "ASK_AGAIN" }
  | { type: "TOGGLE_MUTE" }
  | { type: "TOGGLE_HELP" }
  | { type: "EXIT" };

export const DEFAULT_READY_MESSAGE =
  "Halo! Arahkan kamera ke alat kesehatanmu, lalu tahan tombol mic untuk bertanya.";

export const RETRY_SHOW_MESSAGE =
  "Baik, coba tunjukkan ulang alatnya ya, lalu tahan tombol mic untuk bertanya.";

export const ASK_AGAIN_MESSAGE =
  "Silakan tahan tombol mic di bawah untuk bertanya lagi.";

export const initialState: AppState = {
  stage: "init",
  stepIndex: 0,
  micHeld: false,
  listeningText: "",
  readyMessage: DEFAULT_READY_MESSAGE,
  muted: false,
  showHelp: false,
  cameraActive: false,
  cameraError: null,
  needsCameraTap: false,
  repeatCount: 0,
};

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "CAMERA_READY":
      return {
        ...state,
        cameraActive: true,
        cameraError: null,
        needsCameraTap: false,
        stage: "ready",
      };
    case "CAMERA_NEEDS_TAP":
      return {
        ...state,
        cameraActive: false,
        cameraError: null,
        needsCameraTap: true,
        stage: "init",
      };
    case "CAMERA_ERROR":
      return {
        ...state,
        cameraActive: false,
        cameraError: action.error,
        needsCameraTap: false,
        stage: "init",
      };
    case "CAMERA_RETRY":
      return {
        ...state,
        cameraError: null,
        needsCameraTap: false,
        stage: "init",
      };

    case "MIC_PRESS":
      if (state.stage === "ready" || state.stage === "step" || state.stage === "done") {
        return {
          ...state,
          micHeld: true,
          stage: "listening",
          listeningText: "",
        };
      }
      return state;

    case "MIC_CANCEL":
      return {
        ...state,
        micHeld: false,
        stage: "ready",
        listeningText: "",
        readyMessage: DEFAULT_READY_MESSAGE,
      };

    case "MIC_RELEASE":
      if (!state.micHeld) return state;
      return {
        ...state,
        micHeld: false,
        stage: "detecting",
      };

    case "LISTENING_TEXT_UPDATE":
      return { ...state, listeningText: action.text };

    case "DETECTING_DONE":
      if (state.stage !== "detecting") return state;
      return { ...state, stage: "confirm" };

    case "CONFIRM_YES":
      return { ...state, stage: "step", stepIndex: 0, repeatCount: 0 };

    case "CONFIRM_NO":
      return {
        ...state,
        stage: "ready",
        listeningText: "",
        readyMessage: RETRY_SHOW_MESSAGE,
      };

    case "STEP_NEXT":
      if (state.stepIndex < 2) {
        return { ...state, stepIndex: state.stepIndex + 1, repeatCount: 0 };
      }
      return { ...state, stage: "done" };

    case "STEP_REPEAT":
      return { ...state, repeatCount: state.repeatCount + 1 };

    case "SELECT_STEP": {
      const clamped = Math.max(0, Math.min(2, action.stepIndex));
      const sameStep = state.stage === "step" && state.stepIndex === clamped;
      return {
        ...state,
        stage: "step",
        stepIndex: clamped,
        micHeld: false,
        repeatCount: sameStep ? state.repeatCount + 1 : 0,
      };
    }

    case "RESTART":
      return {
        ...initialState,
        cameraActive: state.cameraActive,
        muted: state.muted,
        stage: "ready",
      };

    case "ASK_AGAIN":
      return {
        ...state,
        stage: "ready",
        listeningText: "",
        micHeld: false,
        readyMessage: ASK_AGAIN_MESSAGE,
      };

    case "TOGGLE_MUTE":
      return { ...state, muted: !state.muted };

    case "TOGGLE_HELP":
      return { ...state, showHelp: !state.showHelp };

    case "EXIT":
      return { ...initialState };

    default:
      return state;
  }
}
