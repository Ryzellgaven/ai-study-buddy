export async function extractDocument(buffer: Buffer, mime: string, name: string) {
  const lower = name.toLowerCase();
  if (mime === "application/pdf" || lower.endsWith(".pdf")) {
    await import("pdf-parse/worker");
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
      const result = await parser.getText();
      return { text: result.text.trim(), warning: result.text.trim() ? "" : "No selectable text was found. This PDF may require OCR." };
    } finally {
      await parser.destroy();
    }
  }
  if (lower.endsWith(".docx") || mime.includes("wordprocessingml")) {
    const mammoth = (await import("mammoth")).default;
    const result = await mammoth.extractRawText({ buffer });
    return { text: result.value.trim(), warning: result.messages.map((m) => m.message).join("; ") };
  }
  if (lower.endsWith(".pptx") || mime.includes("presentation")) {
    const { default: JSZip } = await import("jszip");
    const zip = await JSZip.loadAsync(buffer);
    const slides = Object.keys(zip.files).filter((p) => /^ppt\/slides\/slide\d+\.xml$/.test(p)).sort((a,b) => Number(a.match(/(\d+)/)?.[1]) - Number(b.match(/(\d+)/)?.[1]));
    const parts: string[] = [];
    for (const slide of slides) {
      const xml = await zip.files[slide].async("text");
      const texts = [...xml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)].map((m) => m[1].replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">"));
      parts.push(`Slide ${parts.length + 1}\n${texts.join(" ")}`);
    }
    return { text: parts.join("\n\n").trim(), warning: parts.length ? "" : "No slide text could be extracted." };
  }
  if (lower.endsWith(".txt") || mime.startsWith("text/")) {
    return { text: buffer.toString("utf8").trim(), warning: "" };
  }
  throw new Error("Unsupported file format.");
}
