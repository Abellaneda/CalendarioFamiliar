# GEMINI.md — Reglas Permanentes de `CalendarioFamiliar` (`@AbeMarBot`)

Bot de Telegram `@AbeMarBot` + Google Calendar privado (`AbeMarBot`), alojado en Oracle Cloud dentro de **`supabase-personal`** (`https://api-personal.abellaneda.org`, Postgres 17 `supa-personal-db`, Studio solo Tailscale `http://100.65.177.51:8010`).

---

## 1. Mapa de carpetas y skill bajo demanda (`.agents/skills/`)

- `src/` (código auxiliar) · `supabase/functions/telegram-bot/` (Edge Function + tests Deno) · `supabase/migrations/` (esquema y RLS).
- Skill en **`.agents/skills/`**:
  - `despliegue-bot-oracle` — Tests Deno, backup previo, despliegue en `/opt/stacks/supabase-personal/volumes/functions/telegram-bot/`, migraciones y revisión de los 5 `pg_cron`.

---

## 2. Verificación obligatoria y enrutado de modelos

- **Pruebas previas a cada despliegue (en `supabase/functions/telegram-bot/`):**
  `deno test --allow-env core_test.ts gemini_test.ts`
- **Modelos:** `Neon (Medium)` o `Helium (Medium)` para código y ajustes · `Neon (High)` solo cambios complejos de lógica o prompts.

---

## 3. Reglas de seguridad innegociables

1. **Backend en Oracle Cloud (`supabase-personal`):** prohibición absoluta de usar `supabase functions deploy` hacia Supabase Cloud (`ebayoaceppcwfjqhejqp`). Desplegar únicamente en `/opt/stacks/supabase-personal/volumes/functions/telegram-bot/` en Oracle.
2. **Cero secretos en Git:** prohibido subir `.env`, `.env.config-backup.ts`, `service-account.json` o credenciales reales.
3. **Zona horaria y Google Calendar:** zona horaria estricta `Europe/Madrid` (cambios de invierno/verano) y crear/editar eventos siempre con `transparency: "transparent"` (`free`, no ocupan disponibilidad).
4. **Aprobación y pruebas antes de desplegar:** explicar en español sencillo (con riesgos y alternativas) y esperar aprobación antes de tocar infraestructura o desplegar; no reactivar los 3 crons desactivados de Supabase Cloud.
5. **Licencia por defecto:** `CC BY-NC-SA 4.0` (atribución a Luis Abellaneda, uso no comercial, compartir igual).
