import { create } from "zustand";

interface GridState {
  headers: string[];
  rows: Record<string, string>[];
  selectedRows: Set<number>;
  setData: (headers: string[], rows: Record<string, string>[]) => void;
  toggleRow: (index: number) => void;
  selectAll: () => void;
  deselectAll: () => void;
  updateCell: (rowIndex: number, column: string, value: string) => void;
}

export const useGridStore = create<GridState>((set, get) => ({
  headers: [],
  rows: [],
  selectedRows: new Set(),
  setData: (headers, rows) => set({ headers, rows, selectedRows: new Set() }),
  toggleRow: (index) =>
    set((state) => {
      const next = new Set(state.selectedRows);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return { selectedRows: next };
    }),
  selectAll: () =>
    set((state) => ({
      selectedRows: new Set(state.rows.map((_, i) => i)),
    })),
  deselectAll: () => set({ selectedRows: new Set() }),
  updateCell: (rowIndex, column, value) =>
    set((state) => {
      const rows = [...state.rows];
      rows[rowIndex] = { ...rows[rowIndex], [column]: value };
      return { rows };
    }),
}));
