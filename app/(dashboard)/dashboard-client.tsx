"use client";

import { useState } from "react";
import { ConfigPanel } from "@/components/config-panel";
import { DataGrid } from "@/components/data-grid";
import { PdfUploader } from "@/components/pdf-uploader";
import { GenerateButton } from "@/components/generate-button";
import { ColumnMapper } from "@/components/column-mapper";
import { StatusLog } from "@/components/status-log";
import { useGridStore } from "@/stores/grid-store";
import { useLogStore } from "@/stores/log-store";
import type { CamposExtraidos } from "@/types/contract";

export function DashboardClient() {
  const addLog = useLogStore((s) => s.addLog);
  const { headers } = useGridStore();
  const [extractedData, setExtractedData] = useState<CamposExtraidos[]>([]);
  const [showExtracted, setShowExtracted] = useState(false);

  const handlePdfExtracted = (results: CamposExtraidos[]) => {
    setExtractedData(results);
    setShowExtracted(true);
    addLog("info", `${results.length} registros extraidos de PDFs. Revise antes de enviar.`);
  };

  const handlePushToSheets = async () => {
    if (extractedData.length === 0) return;

    addLog("info", "Enviando dados extraidos para Google Sheets...");

    try {
      const values = extractedData.map((item) => {
        return headers.map((h) => {
          const value = item[h];
          return typeof value === "string" ? value : "";
        });
      });

      const res = await fetch("/api/sheets/append", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spreadsheetId: "", // TODO: get from config store
          values,
        }),
      });

      if (res.ok) {
        addLog("success", `${extractedData.length} linha(s) adicionada(s) a planilha`);
        setExtractedData([]);
        setShowExtracted(false);
      } else {
        addLog("error", "Erro ao enviar dados para planilha");
      }
    } catch {
      addLog("error", "Falha na conexao com Google Sheets");
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      {/* Left sidebar */}
      <div className="space-y-4">
        <ConfigPanel />
        <PdfUploader onExtracted={handlePdfExtracted} />
        <ColumnMapper />
        <GenerateButton />
      </div>

      {/* Right content */}
      <div className="space-y-4">
        <DataGrid />

        {showExtracted && extractedData.length > 0 && (
          <div className="rounded-lg border bg-amber-50 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-amber-900">
                Dados Extraidos de PDFs ({extractedData.length} registros)
              </h3>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setShowExtracted(false);
                    setExtractedData([]);
                  }}
                  className="rounded px-3 py-1 text-xs text-gray-600 hover:bg-gray-200"
                >
                  Descartar
                </button>
                <button
                  onClick={handlePushToSheets}
                  className="rounded bg-amber-600 px-3 py-1 text-xs font-medium text-white hover:bg-amber-700"
                >
                  Enviar para Planilha
                </button>
              </div>
            </div>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b">
                    {Object.keys(extractedData[0])
                      .filter((k) => !k.startsWith("_"))
                      .map((key) => (
                        <th key={key} className="px-2 py-1 text-left font-medium">
                          {key}
                        </th>
                      ))}
                  </tr>
                </thead>
                <tbody>
                  {extractedData.map((item, i) => (
                    <tr key={i} className="border-b">
                      {Object.entries(item)
                        .filter(([k]) => !k.startsWith("_"))
                        .map(([key, val]) => (
                          <td key={key} className="px-2 py-1">
                            {typeof val === "string" ? val : ""}
                          </td>
                        ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <StatusLog />
      </div>
    </div>
  );
}
