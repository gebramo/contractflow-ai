"use client";

import { useState, useCallback } from "react";
import { useConfigStore } from "@/stores/config-store";
import { useGridStore } from "@/stores/grid-store";
import { useLogStore } from "@/stores/log-store";
import { extractSheetId, extractDriveFolderId } from "@/lib/utils";
import { detectPlaceholders } from "@/services/docx-generator";

export function ConfigPanel() {
  const {
    sheetConnected,
    driveConnected,
    templateLoaded,
    placeholders,
    setSheetConnected,
    setDriveConnected,
    setTemplate,
    setConfig,
  } = useConfigStore();
  const addLog = useLogStore((s) => s.addLog);
  const setGridData = useGridStore((s) => s.setData);

  const [sheetUrl, setSheetUrl] = useState("");
  const [driveUrl, setDriveUrl] = useState("");
  const [sheetLoading, setSheetLoading] = useState(false);
  const [driveLoading, setDriveLoading] = useState(false);

  const handleSheetConnect = useCallback(async () => {
    const sheetId = extractSheetId(sheetUrl);
    if (!sheetId) {
      addLog("error", "URL do Google Sheets invalida");
      return;
    }
    setSheetLoading(true);
    try {
      const res = await fetch(
        `/api/sheets/data?spreadsheetId=${sheetId}`
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        if (res.status === 401) {
          addLog("error", "Sessao expirada. Faca login novamente.");
          setSheetLoading(false);
          return;
        }
        throw new Error(body.error || `HTTP ${res.status}`);
      }
      const { headers, rows } = await res.json();
      setGridData(headers || [], rows || []);
      setSheetConnected(true);
      setConfig({
        id: "",
        userId: "",
        sheetUrl,
        sheetId,
        driveFolderUrl: null,
        driveFolderId: null,
        columnMapping: {},
        fileNamingTemplate: "Contrato_{{CNPJ}}_{{DATA}}.docx",
      });
      addLog("success", `Planilha conectada: ${sheetId} (${(rows || []).length} linhas)`);
    } catch {
      addLog("error", "Erro ao conectar com a planilha. Verifique permissoes.");
      setSheetConnected(false);
    } finally {
      setSheetLoading(false);
    }
  }, [sheetUrl, addLog, setSheetConnected, setConfig, setGridData]);

  const handleDriveConnect = useCallback(async () => {
    const folderId = extractDriveFolderId(driveUrl);
    if (!folderId) {
      addLog("error", "URL da pasta do Google Drive invalida");
      return;
    }
    setDriveLoading(true);
    try {
      const res = await fetch(
        `/api/drive/upload?folderId=${folderId}&test=true`
      );
      if (!res.ok) {
        if (res.status === 401) {
          addLog("error", "Sessao expirada. Faca login novamente.");
          setDriveLoading(false);
          return;
        }
        throw new Error("Sem permissao");
      }
      setDriveConnected(true);
      // Save driveFolderId to config
      const currentConfig = useConfigStore.getState().config;
      if (currentConfig) {
        setConfig({ ...currentConfig, driveFolderUrl: driveUrl, driveFolderId: folderId });
      }
      addLog("success", `Pasta Drive conectada: ${folderId}`);
    } catch {
      addLog("error", "Erro ao conectar com Drive. Verifique permissoes.");
      setDriveConnected(false);
    } finally {
      setDriveLoading(false);
    }
  }, [driveUrl, addLog, setDriveConnected, setConfig]);

  const handleTemplateUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (!file.name.endsWith(".docx")) {
        addLog("error", "Apenas arquivos .docx sao aceitos");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        addLog("error", "Arquivo deve ter no maximo 5MB");
        return;
      }

      const buffer = await file.arrayBuffer();
      try {
        const detected = detectPlaceholders(buffer);
        setTemplate(buffer, detected, file.name);
        if (detected.length > 0) {
          addLog(
            "success",
            `Template "${file.name}" carregado: ${detected.length} placeholders detectados: ${detected.join(", ")}`
          );
        } else {
          addLog(
            "warning",
            `Template "${file.name}" carregado, mas nenhum placeholder [CAMPO] ou {{CAMPO}} foi encontrado`
          );
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Erro desconhecido";
        addLog("error", `Erro ao processar template .docx: ${msg}`);
      }
    },
    [addLog, setTemplate]
  );

  return (
    <div className="space-y-4 rounded-lg border bg-white p-4">
      <h2 className="text-lg font-semibold text-gray-900">Configuracao</h2>

      {/* Google Sheets URL */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">
          Google Sheets URL
        </label>
        <div className="flex gap-2">
          <input
            type="url"
            value={sheetUrl}
            onChange={(e) => setSheetUrl(e.target.value)}
            placeholder="https://docs.google.com/spreadsheets/d/..."
            className="flex-1 rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleSheetConnect}
            disabled={sheetLoading || !sheetUrl}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {sheetLoading ? "..." : "Conectar"}
          </button>
        </div>
        {sheetConnected && (
          <span className="text-xs text-green-600">Conectado</span>
        )}
      </div>

      {/* Template Upload */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">
          Template .docx
        </label>
        <input
          type="file"
          accept=".docx"
          onChange={handleTemplateUpload}
          className="block w-full text-sm text-gray-500 file:mr-4 file:rounded-md file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
        />
        {templateLoaded && placeholders.length > 0 && (
          <div className="space-y-1">
            <span className="text-xs font-medium text-gray-600">
              Placeholders detectados:
            </span>
            <div className="flex flex-wrap gap-1">
              {placeholders.map((p) => (
                <span
                  key={p}
                  className="rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-800"
                >
                  {`[${p}]`}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Google Drive URL */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">
          Pasta Google Drive
        </label>
        <div className="flex gap-2">
          <input
            type="url"
            value={driveUrl}
            onChange={(e) => setDriveUrl(e.target.value)}
            placeholder="https://drive.google.com/drive/folders/..."
            className="flex-1 rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleDriveConnect}
            disabled={driveLoading || !driveUrl}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {driveLoading ? "..." : "Conectar"}
          </button>
        </div>
        {driveConnected && (
          <span className="text-xs text-green-600">Conectado</span>
        )}
      </div>
    </div>
  );
}
