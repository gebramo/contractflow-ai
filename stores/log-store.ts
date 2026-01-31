import { create } from "zustand";
import type { LogEntry, LogLevel } from "@/types/operations";

interface LogState {
  entries: LogEntry[];
  addLog: (level: LogLevel, message: string) => void;
  clearLogs: () => void;
}

let logId = 0;

export const useLogStore = create<LogState>((set) => ({
  entries: [],
  addLog: (level, message) =>
    set((state) => ({
      entries: [
        ...state.entries,
        {
          id: String(++logId),
          timestamp: new Date(),
          level,
          message,
        },
      ],
    })),
  clearLogs: () => set({ entries: [] }),
}));
