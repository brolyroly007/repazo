import { connection } from "next/server";
import { MODELO } from "@/lib/servidor/claude";

/** Qué servicios tiene configurados el servidor (sin mostrar ninguna llave). */
export async function GET() {
  await connection();
  return Response.json({
    claude: Boolean(process.env.ANTHROPIC_API_KEY),
    transcripcion: Boolean(process.env.DEEPGRAM_API_KEY),
    voz: Boolean(process.env.DEEPGRAM_API_KEY),
    archivos: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    vivo: Boolean(process.env.GEMINI_API_KEY),
    modelo: MODELO,
  });
}
