import JSZip from "jszip";

/* Lectura directa (sin IA) de diapositivas .pptx y documentos .docx: son archivos zip con XML. */

function decodificar(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&");
}

function parrafos(xml: string, parrafo: string, texto: string): string[] {
  const salida: string[] = [];
  const patronTexto = new RegExp(`<${texto}(?:\\s[^>]*)?>([^<]*)</${texto}>`, "g");
  for (const trozo of xml.split(`</${parrafo}>`)) {
    const linea = [...trozo.matchAll(patronTexto)]
      .map((m) => decodificar(m[1]))
      .join("")
      .trim();
    if (linea) salida.push(linea);
  }
  return salida;
}

const numero = (nombre: string) => Number(nombre.match(/(\d+)\.xml$/)?.[1] ?? 0);

export async function textoDePptx(datos: ArrayBuffer): Promise<{ texto: string; partes: number }> {
  const zip = await JSZip.loadAsync(datos);
  const diapositivas = Object.keys(zip.files)
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => numero(a) - numero(b));

  const bloques: string[] = [];
  for (const [i, nombre] of diapositivas.entries()) {
    const lineas = parrafos(await zip.file(nombre)!.async("string"), "a:p", "a:t");
    const archivoNotas = zip.file(`ppt/notesSlides/notesSlide${numero(nombre)}.xml`);
    const notas = archivoNotas
      ? parrafos(await archivoNotas.async("string"), "a:p", "a:t").filter((l) => !/^\d+$/.test(l))
      : [];
    if (!lineas.length && !notas.length) continue;
    bloques.push(
      `# Diapositiva ${i + 1}\n${lineas.map((l) => `- ${l}`).join("\n")}${
        notas.length ? `\nNotas del expositor: ${notas.join(" ")}` : ""
      }`,
    );
  }
  return { texto: bloques.join("\n\n"), partes: diapositivas.length };
}

export async function textoDeDocx(datos: ArrayBuffer): Promise<{ texto: string; partes: number }> {
  const zip = await JSZip.loadAsync(datos);
  const documento = zip.file("word/document.xml");
  if (!documento) return { texto: "", partes: 0 };
  const lineas = parrafos(await documento.async("string"), "w:p", "w:t");
  return { texto: lineas.join("\n"), partes: lineas.length };
}
