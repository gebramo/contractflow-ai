import PizZip from "pizzip";
import type { ContratoGerado } from "@/types/contract";

const PLACEHOLDER_RE = /(?:\[([A-Z_][A-Z0-9_]*)\]|\{\{([A-Z_]\w*)\}\})/g;

/**
 * Replace [FIELD] and {{FIELD}} placeholders with actual values in the DOCX XML.
 * Handles Word's run-splitting (placeholders split across multiple <w:r> elements).
 * Replacement values are bold. Signature lines get a line break before the name.
 */
function replacePlaceholdersInXml(
  zip: PizZip,
  data: Record<string, string>
): void {
  const xmlFiles = Object.keys(zip.files).filter((name) =>
    name.endsWith(".xml")
  );

  for (const fileName of xmlFiles) {
    try {
      const file = zip.file(fileName);
      if (!file || file.dir) continue;
      let content = file.asText();
      if (!content) continue;

      let replacedCount = 0;

      content = content.replace(
        /<w:p[\s>][\s\S]*?<\/w:p>/g,
        (paragraph: string) => {
          // Extract visible text from all <w:t> elements
          const textParts: string[] = [];
          paragraph.replace(/<w:t[^>]*>([^<]*)<\/w:t>/g, (_m, txt) => {
            textParts.push(txt);
            return _m;
          });
          const visibleText = textParts.join("");

          // Check for any placeholders
          PLACEHOLDER_RE.lastIndex = 0;
          if (!PLACEHOLDER_RE.test(visibleText)) return paragraph;
          PLACEHOLDER_RE.lastIndex = 0;

          replacedCount++;
          console.log(`[docx-gen] Paragraph ${replacedCount} in ${fileName}:`);
          console.log(`[docx-gen]   visibleText: "${visibleText}"`);

          // Extract paragraph properties (<w:pPr>...</w:pPr>) to preserve
          const pPrMatch = paragraph.match(/<w:pPr>[\s\S]*?<\/w:pPr>/);
          const pTagMatch = paragraph.match(/^<w:p[^>]*>/);
          const pOpen = (pTagMatch ? pTagMatch[0] : "<w:p>") + (pPrMatch ? pPrMatch[0] : "");

          // Extract base run properties from the first <w:r> for formatting
          const rPrMatch = paragraph.match(
            /<w:rPr>([\s\S]*?)<\/w:rPr>/
          );
          const baseRPr = rPrMatch ? rPrMatch[1] : "";

          // Build normal and bold run property strings
          // Remove bold and color tags for clean base properties
          const rPrClean = baseRPr
            .replace(/<w:b\/>/g, "")
            .replace(/<w:bCs\/>/g, "")
            .replace(/<w:b [^/]*\/>/g, "")
            .replace(/<w:bCs [^/]*\/>/g, "")
            .replace(/<w:color[^/]*\/>/g, "");
          const boldRPr = rPrClean.trim()
            ? `<w:rPr><w:b/><w:bCs/>${rPrClean}</w:rPr>`
            : "<w:rPr><w:b/><w:bCs/></w:rPr>";
          // Also strip color from normal runs (template may have colored placeholders)
          const normalRPrClean = baseRPr.replace(/<w:color[^/]*\/>/g, "");
          const normalRPr = normalRPrClean ? `<w:rPr>${normalRPrClean}</w:rPr>` : "";

          console.log(`[docx-gen]   baseRPr: "${baseRPr}"`);
          console.log(`[docx-gen]   boldRPr: "${boldRPr}"`);

          // Split visible text into segments: normal text vs replacement values
          const segments: { text: string; bold: boolean }[] = [];
          let lastIdx = 0;
          let m: RegExpExecArray | null;

          while ((m = PLACEHOLDER_RE.exec(visibleText)) !== null) {
            if (m.index > lastIdx) {
              segments.push({
                text: visibleText.slice(lastIdx, m.index),
                bold: false,
              });
            }
            const field = m[1] || m[2];
            segments.push({ text: data[field] ?? m[0], bold: true });
            lastIdx = PLACEHOLDER_RE.lastIndex;
          }
          if (lastIdx < visibleText.length) {
            segments.push({
              text: visibleText.slice(lastIdx),
              bold: false,
            });
          }

          console.log(`[docx-gen]   segments:`, JSON.stringify(segments));

          // Build new <w:r> elements from segments
          const newRuns: string[] = [];
          for (let i = 0; i < segments.length; i++) {
            const seg = segments[i];
            if (seg.text === "") continue;

            // Signature line: underscores before a bold replacement → add line break
            const nextIsBold = i + 1 < segments.length && segments[i + 1].bold;
            if (!seg.bold && nextIsBold && /_{3,}/.test(seg.text)) {
              const trimmed = seg.text.replace(/\s+$/, "");
              newRuns.push(
                `<w:r>${normalRPr}<w:t xml:space="preserve">${trimmed}</w:t></w:r>`
              );
              newRuns.push(`<w:r>${normalRPr}<w:br/></w:r>`);
              console.log(`[docx-gen]   → Signature line break added before: "${segments[i + 1].text}"`);
              continue;
            }

            const props = seg.bold ? boldRPr : normalRPr;
            newRuns.push(
              `<w:r>${props}<w:t xml:space="preserve">${seg.text}</w:t></w:r>`
            );
          }

          const result = `${pOpen}${newRuns.join("")}</w:p>`;
          console.log(`[docx-gen]   → output (first 300): "${result.slice(0, 300)}"`);
          return result;
        }
      );

      if (replacedCount > 0) {
        console.log(`[docx-gen] ${fileName}: replaced ${replacedCount} paragraph(s)`);
      }
      zip.file(fileName, content);
    } catch (err) {
      console.error(`[docx-gen] Error in ${fileName}:`, err);
      continue;
    }
  }
}

export function detectPlaceholders(templateBuffer: ArrayBuffer): string[] {
  const zip = new PizZip(templateBuffer);
  const found = new Set<string>();

  for (const fileName of Object.keys(zip.files)) {
    if (!fileName.endsWith(".xml")) continue;
    try {
      const file = zip.file(fileName);
      if (!file || file.dir) continue;
      const content = file.asText();
      if (!content) continue;

      content.replace(
        /<w:p[ >][\s\S]*?<\/w:p>/g,
        (paragraph: string) => {
          const parts: string[] = [];
          paragraph.replace(/<w:t[^>]*>([^<]*)<\/w:t>/g, (_m, txt) => {
            parts.push(txt);
            return _m;
          });
          const visibleText = parts.join("");

          let m: RegExpExecArray | null;
          const bracketRe = /\[([A-Z_][A-Z0-9_]*)\]/g;
          while ((m = bracketRe.exec(visibleText)) !== null) {
            found.add(m[1]);
          }
          const curlyRe = /\{\{([A-Z_]\w*)\}\}/g;
          while ((m = curlyRe.exec(visibleText)) !== null) {
            found.add(m[1]);
          }
          return paragraph;
        }
      );
    } catch {
      continue;
    }
  }

  return [...found];
}

export function generateContract(
  templateBuffer: ArrayBuffer,
  data: Record<string, string>,
  templateFileName: string,
  polosValue: string
): ContratoGerado {
  const zip = new PizZip(templateBuffer);

  replacePlaceholdersInXml(zip, data);

  const camposPreenchidos: string[] = [];
  const camposNaoEncontrados: string[] = [];

  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined && value !== "") {
      camposPreenchidos.push(key);
    } else {
      camposNaoEncontrados.push(key);
    }
  }

  const output = zip.generate({
    type: "blob",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });

  const baseName = templateFileName.replace(/\.docx$/i, "");
  const sanitizedPolos = polosValue.replace(/[<>:"/\\|?*]/g, "_").trim();
  const nomeArquivo = sanitizedPolos
    ? `${baseName} - ${sanitizedPolos}.docx`
    : `${baseName}.docx`;

  return {
    arquivo: output,
    nomeArquivo,
    camposPreenchidos,
    camposNaoEncontrados,
    timestamp: new Date(),
  };
}
