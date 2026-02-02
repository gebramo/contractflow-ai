"use client";

import { useConfigStore } from "@/stores/config-store";
import { useGridStore } from "@/stores/grid-store";
import { useState, useEffect } from "react";

function fuzzyMatch(a: string, b: string): boolean {
  const normalize = (s: string) =>
    s.toLowerCase().replace(/[_\s-]/g, "").replace(/[àáâã]/g, "a").replace(/[éê]/g, "e").replace(/[íî]/g, "i").replace(/[óôõ]/g, "o").replace(/[úû]/g, "u").replace(/[ç]/g, "c");
  // Only match on exact equality after normalization (no substring matching)
  return normalize(a) === normalize(b);
}

export function ColumnMapper() {
  const placeholders = useConfigStore((s) => s.placeholders);
  const headers = useGridStore((s) => s.headers);
  const [mapping, setMapping] = useState<Record<string, string>>({});

  // Auto-map on mount
  useEffect(() => {
    if (placeholders.length === 0 || headers.length === 0) return;
    const autoMap: Record<string, string> = {};
    for (const placeholder of placeholders) {
      const match = headers.find((h) => fuzzyMatch(h, placeholder));
      if (match) autoMap[placeholder] = match;
    }
    setMapping(autoMap);
  }, [placeholders, headers]);

  // Sync local mapping to config store
  useEffect(() => {
    const config = useConfigStore.getState().config;
    if (!config) return;
    useConfigStore.getState().setConfig({ ...config, columnMapping: mapping });
  }, [mapping]);

  if (placeholders.length === 0 || headers.length === 0) return null;

  const unmapped = placeholders.filter((p) => !mapping[p]);

  return (
    <div className="space-y-3 rounded-lg border bg-white p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900">
          Mapeamento de Colunas
        </h3>
        <button
          onClick={() => setMapping({})}
          className="text-xs text-gray-500 hover:text-gray-700"
        >
          Reset
        </button>
      </div>

      {unmapped.length > 0 && (
        <p className="text-xs text-amber-600">
          {unmapped.length} placeholder(s) sem mapeamento
        </p>
      )}

      <div className="space-y-2">
        {placeholders.map((placeholder) => (
          <div key={placeholder} className="flex items-center gap-2">
            <span className="w-40 rounded bg-blue-100 px-2 py-1 text-xs font-mono text-blue-800">
              {`[${placeholder}]`}
            </span>
            <span className="text-xs text-gray-400">→</span>
            <select
              value={mapping[placeholder] || ""}
              onChange={(e) =>
                setMapping((prev) => ({
                  ...prev,
                  [placeholder]: e.target.value,
                }))
              }
              className={`flex-1 rounded-md border px-2 py-1 text-sm ${
                mapping[placeholder]
                  ? "border-green-300 bg-green-50"
                  : "border-amber-300 bg-amber-50"
              }`}
            >
              <option value="">-- Selecionar coluna --</option>
              {[...new Set(headers)].map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </div>
  );
}

export function useColumnMapping() {
  // Hook to access mapping from other components
  return useConfigStore((s) => s.config?.columnMapping ?? {});
}
