"use client";

import { useState } from "react";
import { useGridStore } from "@/stores/grid-store";
import { useConfigStore } from "@/stores/config-store";
import { useLogStore } from "@/stores/log-store";
import { generateContract } from "@/services/docx-generator";

export function GenerateButton() {
  const { rows, selectedRows } = useGridStore();
  const { templateBuffer, placeholders, config } = useConfigStore();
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

        const result = generateContract(
          templateBuffer,
          data,
          config.fileNamingTemplate
        );

        generated.push({ blob: result.arquivo, name: result.nomeArquivo });

        // Upload to Drive if configured
        if (config.driveFolderId) {
          try {
            const formData = new FormData();
            formData.append("file", result.arquivo, result.nomeArquivo);
            formData.append("folderId", config.driveFolderId);
            formData.append("fileName", result.nomeArquivo);

            const res = await fetch("/api/drive/upload", {
              method: "POST",
              body: formData,
            });

            if (res.ok) {
              const { webViewLink } = await res.json();
              addLog("success", `${result.nomeArquivo} → Drive: ${webViewLink}`);
            } else {
              addLog("warning", `${result.nomeArquivo} gerado, falha no upload Drive`);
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

    // Download files
    if (generated.length === 1) {
      const url = URL.createObjectURL(generated[0].blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = generated[0].name;
      a.click();
      URL.revokeObjectURL(url);
    } else if (generated.length > 1) {
      // Download individual files (ZIP would require additional dependency)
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
