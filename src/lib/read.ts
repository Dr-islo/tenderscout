import { extract } from "./data";
export async function pdfText(f: File) {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(await f.arrayBuffer()));
  const { text } = await extractText(pdf, { mergePages: true });
  return text as string;
}
export async function readTender(text: string) {
  await new Promise(r => setTimeout(r, 450));
  return { ...extract(text), by: "rules" as string, text };
}
