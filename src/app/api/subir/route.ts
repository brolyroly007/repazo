import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";

/*
 * Entrega un permiso de subida para que el navegador envíe el archivo directo al
 * almacén (así un video de 1 GB no pasa por el servidor). El archivo caduca en un día
 * y además se borra apenas el agente lo procesa.
 */

const TIPOS_PERMITIDOS = [
  "audio/*",
  "video/*",
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
];

export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return Response.json(
      { error: "El almacén de archivos no está configurado en el servidor." },
      { status: 503 },
    );
  }
  let cuerpo: HandleUploadBody;
  try {
    cuerpo = (await request.json()) as HandleUploadBody;
  } catch {
    return Response.json({ error: "Petición inválida." }, { status: 400 });
  }

  try {
    const respuesta = await handleUpload({
      body: cuerpo,
      request,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: TIPOS_PERMITIDOS,
        maximumSizeInBytes: 800 * 1024 * 1024,
        addRandomSuffix: true,
        ttlDays: 1,
      }),
    });
    return Response.json(respuesta);
  } catch (err) {
    console.error("[repazo] subida rechazada:", err);
    return Response.json({ error: "No se pudo preparar la subida del archivo." }, { status: 400 });
  }
}
