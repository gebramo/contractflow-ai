import Docxtemplater from "docxtemplater";
import PizZip from "pizzip";
import type { ContratoGerado } from "@/types/contract";

export function detectPlaceholders(templateBuffer: ArrayBuffer): string[] {
  const zip = new PizZip(templateBuffer);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
  });
  const text = doc.getFullText();
  const matches = text.match(/\{\{(\w+)\}\}/g) || [];
  return [...new Set(matches.map((m) => m.replace(/[{}]/g, "")))];
}

export function generateContract(
  templateBuffer: ArrayBuffer,
  data: Record<string, string>,
  fileNameTemplate: string = "Contrato_{{CNPJ}}.docx"
): ContratoGerado {
  const zip = new PizZip(templateBuffer);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
  });

  // Get all placeholders in template
  const fullText = doc.getFullText();
  const allPlaceholders = [
    ...new Set(
      (fullText.match(/\{\{(\w+)\}\}/g) || []).map((m) =>
        m.replace(/[{}]/g, "")
      )
    ),
  ];

  const camposPreenchidos: string[] = [];
  const camposNaoEncontrados: string[] = [];

  for (const placeholder of allPlaceholders) {
    if (data[placeholder] !== undefined && data[placeholder] !== "") {
      camposPreenchidos.push(placeholder);
    } else {
      camposNaoEncontrados.push(placeholder);
    }
  }

  doc.render(data);

  const output = doc.getZip().generate({
    type: "blob",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });

  // Generate filename from template
  let nomeArquivo = fileNameTemplate;
  for (const [key, value] of Object.entries(data)) {
    nomeArquivo = nomeArquivo.replace(`{{${key}}}`, value || "");
  }

  return {
    arquivo: output,
    nomeArquivo,
    camposPreenchidos,
    camposNaoEncontrados,
    timestamp: new Date(),
  };
}
