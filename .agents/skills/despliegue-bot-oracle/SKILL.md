---
name: despliegue-bot-oracle
description: >-
  Runs Deno tests and safely deploys the @AbeMarBot telegram-bot Edge Function
  and SQL migrations to Oracle Cloud supabase-personal (never Supabase Cloud),
  verifying deno.jsonc, Europe/Madrid timezone, transparency, and pg_cron jobs.
  Use when changing or deploying CalendarioFamiliar.
---

# Despliegue de `@AbeMarBot` en Oracle (`supabase-personal`)

## Reglas duras
- **Prohibido** usar `supabase functions deploy` hacia Supabase Cloud (`ebayoaceppcwfjqhejqp`) o reactivar sus 3 `pg_cron` desactivados.
- **Secretos:** nunca subir `.env`, `.env.config-backup.ts` ni `service-account.json`. En Oracle viven en `/opt/stacks/supabase-personal/.env` y `.env.telegram-bot` (`0600`).
- **Calendario:** zona horaria estricta `Europe/Madrid` y `transparency: "transparent"` en todo alta/edición de eventos.

## Pasos obligatorios
1. Ejecutar pruebas unitarias en `supabase/functions/telegram-bot/`:
   `deno test --allow-env core_test.ts gemini_test.ts`
2. Etiquetar código (`git tag backup-...`) y, antes de tocar BD o función en Oracle, lanzar backup cifrado:
   `ssh oracle-principal "sudo systemctl start oracle-backup.service"`
3. Copiar los cambios a `/opt/stacks/supabase-personal/volumes/functions/telegram-bot/` respetando el import map compartido `volumes/functions/deno.jsonc` y `FUNCTIONS_VERIFY_JWT=false`. Reiniciar el servicio de Edge Functions si procede.
4. Si hay cambios de esquema/RLS, aplicarlos en `supa-personal-db` (sin tocar el esquema aislado `finanzas` de `Extractobancario`).

## Verificación final
- Comprobar webhook activo (`https://api-personal.abellaneda.org/functions/v1/telegram-bot`), los 5 trabajos `pg_cron` en `supa-personal-db` y el monitor `Bot Telegram (CalendarioFamiliar)` en Uptime Kuma.
- Revisar `git status` limpio (cero secretos).
