"use client";

import { useState, useCallback } from "react";
import { useLogStore } from "@/stores/log-store";
import type { CamposExtraidos } from "@/types/contract";

interface PdfUploaderProps {
  onExtracted: (results: CamposExtraidos[]) => void;
}

export function PdfUploader({ onExtracted }: PdfUploaderProps) {
  const addLog = useLogStore((s) => s.addLog);
  const [extracting, setExtracting] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [dragOver, setDragOver] = useState(false);

  const processFiles = useCallback(
    async (files: File[]) => {
      const pdfs = files.filter(
        (f) => f.type === "application/pdf" || f.name.endsWith(".pdf")
      );

      if (pdfs.length === 0) {
        addLog("error", "Nenhum arquivo PDF encontrado");
        return;
      }
      if (pdfs.length > 10) {
        addLog("error", "Maximo 10 PDFs por vez");
        return;
      }

      setExtracting(true);
      setProgress({ current: 0, total: pdfs.length });
      addLog("info", `Processando ${pdfs.length} PDF(s)...`);

      const results: CamposExtraidos[] = [];

      for (let i = 0; i < pdfs.length; i++) {
        const pdf = pdfs[i];
        setProgress({ current: i + 1, total: pdfs.length });

        if (pdf.size > 10 * 1024 * 1024) {
          addLog("error", `${pdf.name}: arquivo maior que 10MB, ignorado`);
          continue;
        }

        try {
          // Dynamic import to avoid loading heavy libs at startup
          const { extractFromPdf } = await import("@/services/pdf-extractor");
          const campos = await extractFromPdf(pdf);
          results.push(campos);

          const fieldCount = Object.keys(campos).filter(
            (k) => !k.startsWith("_") && campos[k]
          ).length;
          addLog("success", `${pdf.name}: ${fieldCount} campos extraidos`);
        } catch {
          addLog("error", `${pdf.name}: erro na extracao`);
        }
      }

      onExtracted(results);
      addLog("info", `Extracao concluida: ${results.length}/${pdfs.length} PDFs processados`);
      setExtracting(false);
      setProgress({ current: 0, total: 0 });
    },
    [addLog, onExtracted]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const files = Array.from(e.dataTransfer.files);
      processFiles(files);
    },
    [processFiles]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      processFiles(files);
    },
    [processFiles]
  );

  return (
    <div className="space-y-2 rounded-lg border bg-white p-4">
      <h3 className="text-sm font-semibold text-gray-900">Extrair PDFs</h3>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 transition-colors ${
          dragOver
            ? "border-blue-500 bg-blue-50"
            : "border-gray-300 hover:border-gray-400"
        }`}
      >
        <p className="text-sm text-gray-600">
          {extracting
            ? `Extraindo ${progress.current}/${progress.total}...`
            : "Arraste PDFs aqui"}
        </p>
        {!extracting && (
          <>
            <p className="mt-1 text-xs text-gray-400">ou</p>
            <label className="mt-2 cursor-pointer rounded-md bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200">
              Selecionar arquivos
              <input
                type="file"
                accept=".pdf"
                multiple
                onChange={handleFileInput}
                className="hidden"
              />
            </label>
          </>
        )}
      </div>

      {extracting && progress.total > 0 && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
          <div
            className="h-full rounded-full bg-blue-600 transition-all"
            style={{
              width: `${(progress.current / progress.total) * 100}%`,
            }}
          />
        </div>
      )}
    </div>
  );
}
