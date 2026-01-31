import type { CamposExtraidos } from "@/types/contract";
import { validarCNPJ, validarCPF } from "./validators";

const PATTERNS = {
  CNPJ: /(\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2})/g,
  CPF: /(\d{3}\.?\d{3}\.?\d{3}-?\d{2})/g,
  CEP: /(\d{5}-?\d{3})/g,
  DATA_CONTRATO: /(\d{2}\/\d{2}\/\d{4})/g,
  VALOR_CONTRATO: /R\$\s*([\d.,]+)/g,
  EMAIL: /[\w.-]+@[\w.-]+\.\w+/g,
};

const LABEL_PATTERNS: Record<string, RegExp> = {
  RAZAO_SOCIAL:
    /(?:raz[ãa]o\s+social|empresa|contratad[ao])\s*[:\-]?\s*([^\n,;]+)/i,
  NOME_FANTASIA: /(?:nome\s+fantasia|fantasia)\s*[:\-]?\s*([^\n,;]+)/i,
  ENDERECO: /(?:endere[çc]o|logradouro)\s*[:\-]?\s*([^\n,;]+)/i,
  CIDADE: /(?:cidade|munic[íi]pio)\s*[:\-]?\s*([^\n,;]+)/i,
  ESTADO: /(?:estado|uf)\s*[:\-]?\s*([A-Z]{2})/i,
  REPRESENTANTE_NOME:
    /(?:representante|respons[áa]vel)\s*[:\-]?\s*([^\n,;]+)/i,
};

export function parseContractFields(text: string): CamposExtraidos {
  const campos: CamposExtraidos = {};
  const confianca: Record<string, number> = {};

  // Extract by regex patterns (high confidence)
  for (const [field, pattern] of Object.entries(PATTERNS)) {
    const matches = text.match(pattern);
    if (matches && matches.length > 0) {
      let value = matches[0];

      // Validate CNPJ/CPF
      if (field === "CNPJ" && !validarCNPJ(value.replace(/\D/g, ""))) continue;
      if (field === "CPF" && !validarCPF(value.replace(/\D/g, ""))) continue;

      campos[field] = value;
      confianca[field] = 0.95;
    }
  }

  // Extract by label proximity (medium confidence)
  for (const [field, pattern] of Object.entries(LABEL_PATTERNS)) {
    if (campos[field]) continue; // already found by regex
    const match = text.match(pattern);
    if (match && match[1]) {
      campos[field] = match[1].trim();
      confianca[field] = 0.7;
    }
  }

  campos._confianca = confianca;
  return campos;
}
