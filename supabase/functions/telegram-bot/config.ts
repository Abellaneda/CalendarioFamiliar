// Configuración leída exclusivamente desde los Secrets / variables de entorno de Supabase.
// No escribir nunca claves reales ni respaldos en este archivo.
const env = (name: string): string => {
  const val = Deno.env.get(name);
  if (!val) return "";
  return val.trim().replace(/^["']|["']$/g, "").trim();
};

export const config = {
  get telegramToken(): string {
    return env("TELEGRAM_BOT_TOKEN");
  },
  get geminiApiKey(): string {
    return env("GEMINI_API_KEY");
  },
  get googleCalendarId(): string {
    return env("GOOGLE_CALENDAR_ID");
  },
  get googleClientEmail(): string {
    return env("GOOGLE_CLIENT_EMAIL");
  },
  get googlePrivateKey(): string {
    return env("GOOGLE_PRIVATE_KEY").replace(/\\n/g, "\n");
  },
  get supabaseUrl(): string {
    return env("SUPABASE_URL");
  },
  // Clave privada de servicio: Supabase la inyecta automáticamente en las Edge Functions.
  get supabaseServiceKey(): string {
    return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  },
  timezone: "Europe/Madrid",
  get webhookSecret(): string {
    return env("WEBHOOK_SECRET");
  }
};
