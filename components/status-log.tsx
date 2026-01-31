"use client";

import { useLogStore } from "@/stores/log-store";
import { formatTimestamp } from "@/lib/utils";
import { useEffect, useRef } from "react";

const levelIcons: Record<string, string> = {
  info: "ℹ️",
  success: "✅",
  error: "❌",
  warning: "⚠️",
};

const levelColors: Record<string, string> = {
  info: "text-gray-700",
  success: "text-green-700",
  error: "text-red-700",
  warning: "text-amber-700",
};

export function StatusLog() {
  const entries = useLogStore((s) => s.entries);
  const clearLogs = useLogStore((s) => s.clearLogs);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [entries.length]);

  return (
    <div className="flex h-64 flex-col rounded-lg border bg-white">
      <div className="flex items-center justify-between border-b px-4 py-2">
        <h3 className="text-sm font-semibold text-gray-900">Log do Sistema</h3>
        {entries.length > 0 && (
          <button
            onClick={clearLogs}
            className="text-xs text-gray-400 hover:text-gray-600"
          >
            Limpar
          </button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-2 font-mono text-xs">
        {entries.length === 0 ? (
          <p className="text-gray-400">Aguardando operacoes...</p>
        ) : (
          entries.map((entry) => (
            <div key={entry.id} className="py-0.5">
              <span className="text-gray-400">
                {formatTimestamp(entry.timestamp)}
              </span>{" "}
              <span>{levelIcons[entry.level]}</span>{" "}
              <span className={levelColors[entry.level]}>{entry.message}</span>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
