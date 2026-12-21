# Reglas del Proyecto — CalendarioFamiliar

1. **Backend en Oracle Cloud (`supabase-personal`):**
   - Prohibición absoluta de usar `supabase functions deploy` hacia Supabase Cloud.
   - Desplegar actualizando `/opt/stacks/supabase-personal/volumes/functions/telegram-bot/` en Oracle.
2. **Cero secretos en Git:**
   - Prohibición estricta de subir `.env`, `.env.config-backup.ts`, `service-account.json` o credenciales reales.
3. **Zona horaria y Google Calendar:**
   - Zona horaria estricta `Europe/Madrid` (cambios de invierno/verano).
   - Crear o editar eventos siempre con `transparency: "transparent"` (`free`, no ocupan disponibilidad).
4. **Aprobación y pruebas antes de desplegar:**
   - Explicar en español sencillo (con riesgos y alternativas) y esperar aprobación antes de tocar infraestructura o desplegar.
   - Ejecutar `deno test --allow-env core_test.ts gemini_test.ts` en `supabase/functions/telegram-bot/` antes de cada despliegue.
5. **Licencia por defecto:** `CC BY-NC-SA 4.0` (atribución a Luis Abellaneda, uso no comercial, compartir igual).
