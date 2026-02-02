"use client";

import { useState } from "react";
import { useGridStore } from "@/stores/grid-store";
import { useConfigStore } from "@/stores/config-store";
import { useLogStore } from "@/stores/log-store";
import { generateContract } from "@/services/docx-generator";
import { uploadToDriveDirect } from "@/lib/drive-upload-client";

export function GenerateButton() {
  const { rows, selectedRows } = useGridStore();
  const { templateBuffer, templateFileName, placeholders, config } = useConfigStore();
  const headers = useGridStore((s) => s.headers);
  const addLog = useLogStore((s) => s.addLog);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  const selectedCount = selectedRows.size;
  const canGenerate = selectedCount > 0 && templateBuffer;

  const handleGenerate = async () => {
    if (!templateBuffer || !config) return;

    setGenerating(true);
    const indices = Array.from(selectedRows);
    setProgress({ current: 0, total: indices.length });
    addLog("info", `Iniciando geracao de ${indices.length} contrato(s)...`);

    const generated: { blob: Blob; name: string }[] = [];
    let errors = 0;
    let accessToken: string | null = null;

    for (let i = 0; i < indices.length; i++) {
      const row = rows[indices[i]];
      setProgress({ current: i + 1, total: indices.length });

      try {
        // Map columns to placeholders
        const data: Record<string, string> = {};
        const mapping = config.columnMapping || {};
        for (const placeholder of placeholders) {
          const column = mapping[placeholder] || placeholder;
          data[placeholder] = row[column] || "";
        }

        const polosValue = row["POLOS"] || row[headers[0]] || "";
        const result = generateContract(
          templateBuffer,
          data,
          templateFileName || "Contrato.docx",
          polosValue
        );

        generated.push({ blob: result.arquivo, name: result.nomeArquivo });

        // Upload to Drive if configured (direct from browser)
        if (config.driveFolderId) {
          try {
            if (!accessToken) {
              const tokenRes = await fetch("/api/auth/token");
              if (tokenRes.ok) {
                accessToken = (await tokenRes.json()).accessToken;
              }
            }
            if (accessToken) {
              const driveResult = await uploadToDriveDirect(
                accessToken,
                config.driveFolderId,
                result.nomeArquivo,
                result.arquivo
              );
              addLog("success", `${result.nomeArquivo} → Drive: ${driveResult.webViewLink}`);
            } else {
              addLog("warning", `${result.nomeArquivo} gerado, sessao expirada`);
            }
          } catch {
            addLog("warning", `${result.nomeArquivo} gerado, erro no upload Drive`);
          }
        } else {
          addLog("success", `${result.nomeArquivo} gerado`);
        }

        if (result.camposNaoEncontrados.length > 0) {
          addLog(
            "warning",
            `Campos nao preenchidos: ${result.camposNaoEncontrados.join(", ")}`
          );
        }
      } catch {
        errors++;
        addLog("error", `Erro ao gerar contrato para linha ${indices[i] + 1}`);
      }
    }

    // If Drive not configured, download locally as fallback
    if (!config.driveFolderId && generated.length > 0) {
      for (const file of generated) {
        const url = URL.createObjectURL(file.blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        a.click();
        URL.revokeObjectURL(url);
      }
    }

    addLog(
      "info",
      `Concluido: ${generated.length} sucesso, ${errors} erro(s)`
    );
    setGenerating(false);
    setProgress({ current: 0, total: 0 });
  };

  return (
    <div className="space-y-2">
      <button
        onClick={handleGenerate}
        disabled={!canGenerate || generating}
        className="w-full rounded-md bg-green-600 px-4 py-3 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50 transition-colors"
      >
        {generating
          ? `Gerando ${progress.current}/${progress.total}...`
          : `Gerar ${selectedCount > 0 ? selectedCount : ""} Contrato${selectedCount !== 1 ? "s" : ""}`}
      </button>

      {generating && progress.total > 0 && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
          <div
            className="h-full rounded-full bg-green-600 transition-all"
            style={{
              width: `${(progress.current / progress.total) * 100}%`,
            }}
          />
        </div>
      )}
    </div>
  );
}
