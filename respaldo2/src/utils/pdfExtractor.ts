/* eslint-disable @typescript-eslint/no-explicit-any */
import * as pdfjsLib from "pdfjs-dist";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

export async function extractTextFromPDF(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  let fullText = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();

    let lastY: number | null = null;
    let line = "";
    const pageLines: string[] = [];

    for (const item of content.items as any[]) {
      const str = item.str ?? "";
      const y = item.transform?.[5];

      if (lastY !== null && y !== undefined && Math.abs(y - lastY) > 2) {
        pageLines.push(line.trim());
        line = "";
      }
      line += str + " ";
      lastY = y ?? lastY;
    }
    if (line.trim()) pageLines.push(line.trim());

    fullText += pageLines.join("\n") + "\n\n";
  }

  return fullText;
}
