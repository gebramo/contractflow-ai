import { extractText } from "unpdf";
import type { CamposExtraidos } from "@/types/contract";
import { parseContractFields } from "./contract-parser";

export async function extractFromPdf(file: File): Promise<CamposExtraidos> {
  const buffer = await file.arrayBuffer();

  const result = await extractText(buffer);
  const rawText = Array.isArray(result.text)
    ? result.text.join("\n")
    : result.text || "";

  if (!rawText || rawText.trim().length < 10) {
    throw new Error(
      "Nao foi possivel extrair texto do PDF. O arquivo pode ser escaneado (imagem)."
    );
  }

  const campos = parseContractFields(rawText);
  campos._fonte = file.name;
  return campos;
}
