import { create } from "zustand";
import type { UserConfig } from "@/types/config";

interface ConfigState {
  config: UserConfig | null;
  sheetConnected: boolean;
  driveConnected: boolean;
  templateLoaded: boolean;
  templateBuffer: ArrayBuffer | null;
  placeholders: string[];
  setConfig: (config: UserConfig) => void;
  setSheetConnected: (connected: boolean) => void;
  setDriveConnected: (connected: boolean) => void;
  setTemplate: (buffer: ArrayBuffer, placeholders: string[]) => void;
  clearTemplate: () => void;
}

export const useConfigStore = create<ConfigState>((set) => ({
  config: null,
  sheetConnected: false,
  driveConnected: false,
  templateLoaded: false,
  templateBuffer: null,
  placeholders: [],
  setConfig: (config) => set({ config }),
  setSheetConnected: (connected) => set({ sheetConnected: connected }),
  setDriveConnected: (connected) => set({ driveConnected: connected }),
  setTemplate: (buffer, placeholders) =>
    set({ templateBuffer: buffer, placeholders, templateLoaded: true }),
  clearTemplate: () =>
    set({ templateBuffer: null, placeholders: [], templateLoaded: false }),
}));
