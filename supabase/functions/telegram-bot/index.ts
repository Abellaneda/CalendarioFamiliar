// Punto de entrada de la Edge Function de Supabase (webhook de Telegram + tareas pg_cron).
import { webhookCallback } from "grammy";
import {
  bot,
  COMANDOS,
  enviarRecordatorios,
  enviarResumenDiario,
  enviarResumenSemanal
} from "./bot.ts";
import { config } from "./config.ts";
import { getGoogleAccessToken } from "./google.ts";
import { getMembers } from "./repo.ts";
import { madridParts } from "./time.ts";

const handleUpdate = webhookCallback(bot, "std/http", { timeoutMilliseconds: 50_000 });

bot.api.setMyCommands(COMANDOS).catch((e) => console.warn("setMyCommands:", e));

function limpiarSecreto(s: string | null | undefined): string {
  if (!s) return "";
  return s.trim().replace(/^["']|["']$/g, "").trim();
}

function coincidenEnTiempoConstante(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < b.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function secretoValido(recibido: string | null): boolean {
  const limpio = limpiarSecreto(recibido);
  const esperadoConfig = limpiarSecreto(config.webhookSecret);
  const esperadoEnv = limpiarSecreto(Deno.env.get("WEBHOOK_SECRET"));
  return coincidenEnTiempoConstante(limpio, esperadoConfig) ||
    (esperadoEnv !== "" && coincidenEnTiempoConstante(limpio, esperadoEnv));
}

const json = (cuerpo: unknown, status = 200): Response =>
  new Response(JSON.stringify(cuerpo), {
    status,
    headers: { "Content-Type": "application/json" }
  });

function esHoraMadrid(hora: number, diaSemana?: number): boolean {
  const p = madridParts(new Date());
  if (p.hour !== hora) return false;
  if (diaSemana === undefined) return true;
  return new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay() === diaSemana;
}

Deno.serve(async (req: Request): Promise<Response> => {
  const url = new URL(req.url);

  if (req.method === "GET" && !url.pathname.endsWith("/diagnostico")) {
    return new Response("Bot Calendario Familiar OK", { status: 200 });
  }

  if (!secretoValido(req.headers.get("x-telegram-bot-api-secret-token"))) {
    return new Response("Unauthorized", { status: 401 });
  }

  const forzar = url.searchParams.get("force") === "1";

  try {
    if (url.pathname.endsWith("/diagnostico")) {
      const estado = {
        google: false,
        baseDeDatos: false,
        claveServicio: !!config.supabaseServiceKey
      };
      try {
        await getGoogleAccessToken();
        estado.google = true;
      } catch (e) {
        console.error("diagnóstico google:", e);
      }
      try {
        estado.baseDeDatos = (await getMembers()).length > 0;
      } catch (e) {
        console.error("diagnóstico bd:", e);
      }
      return json(estado);
    }

    if (url.pathname.endsWith("/resumen-cron")) {
      if (!forzar && !esHoraMadrid(20, 0)) {
        return json({ ok: true, omitido: "no es domingo 20:00 en Madrid" });
      }
      return json({ ok: true, chats: await enviarResumenSemanal() });
    }

    if (url.pathname.endsWith("/diario-cron")) {
      if (!forzar && !esHoraMadrid(8)) {
        return json({ ok: true, omitido: "no son las 8:00 en Madrid" });
      }
      return json({ ok: true, chats: await enviarResumenDiario() });
    }

    if (url.pathname.endsWith("/recordatorios-cron")) {
      return json({ ok: true, avisos: await enviarRecordatorios() });
    }

    return await handleUpdate(req);
  } catch (err) {
    console.error("Error procesando petición:", err);
    return new Response("Internal Server Error", { status: 500 });
  }
});
