import { assertEquals, assertNotEquals } from "jsr:@std/assert@1";
import { addDays, buildRRule, escapeHtml, isoToLocal, localToIso, proximoCumple } from "./time.ts";
import { buildGoogleBody, insertGoogleEvent, updateGoogleEvent } from "./google.ts";
import { normalizar, titulosParecidos, trocear } from "./format.ts";

Deno.test("hora de invierno: 17:00 Madrid = 16:00 UTC", () => {
  assertEquals(localToIso("2026-12-15T17:00:00"), "2026-12-15T16:00:00.000Z");
});

Deno.test("hora de verano: 17:00 Madrid = 15:00 UTC", () => {
  assertEquals(localToIso("2026-07-15T17:00:00"), "2026-07-15T15:00:00.000Z");
});

Deno.test("28 oct 2026 (ya en horario de invierno): 17:00 -> 16:00 UTC", () => {
  assertEquals(localToIso("2026-10-28T17:00:00"), "2026-10-28T16:00:00.000Z");
});

Deno.test("ida y vuelta local <-> ISO", () => {
  for (const l of ["2026-03-29T01:30:00", "2026-03-29T12:00:00", "2026-10-25T01:30:00", "2026-10-25T12:00:00", "2026-01-01T00:00:00"]) {
    assertEquals(isoToLocal(localToIso(l)!), l);
  }
});

Deno.test("fechas inválidas devuelven null", () => {
  assertEquals(localToIso("mañana"), null);
  assertEquals(localToIso(""), null);
});

Deno.test("addDays cruza meses y años", () => {
  assertEquals(addDays("2026-12-31", 1), "2027-01-01");
  assertEquals(addDays("2026-03-01", -1), "2026-02-28");
});

Deno.test("próximo cumpleaños y edad", () => {
  const hoy = new Date("2026-10-26T12:00:00Z");
  assertEquals(proximoCumple("2021-05-20", hoy), { fecha: "2027-05-20", edad: 6, dias: 206 });
  assertEquals(proximoCumple("1986-10-26", hoy).dias, 0);
  assertEquals(proximoCumple("1986-10-26", hoy).edad, 40);
});

Deno.test("RRULE semanal con fin", () => {
  assertEquals(
    buildRRule({ frecuencia: "WEEKLY", diasSemana: ["TU"], hasta: "2027-06-30" }),
    "RRULE:FREQ=WEEKLY;BYDAY=TU;UNTIL=20270630T215959Z"
  );
  assertEquals(buildRRule({ frecuencia: "DAILY", veces: 5 }), "RRULE:FREQ=DAILY;COUNT=5");
  assertEquals(buildRRule(null), null);
});

Deno.test("escapeHtml", () => {
  assertEquals(escapeHtml("a<b>&c"), "a&lt;b&gt;&amp;c");
});

Deno.test("Google: evento con hora usa hora local de Madrid y limpia date", () => {
  const body = buildGoogleBody({
    titulo: "t", descripcion: "", ubicacion: null, todoElDia: false, recurrencia: null,
    fechaInicio: "2026-10-28T16:00:00.000Z", fechaFin: "2026-10-28T19:30:00.000Z"
  }) as { start: { dateTime: string; date: unknown }; end: { dateTime: string; date: unknown }; transparency: string };
  assertEquals(body.start.dateTime, "2026-10-28T17:00:00");
  assertEquals(body.start.date, null);
  assertEquals(body.end.dateTime, "2026-10-28T20:30:00");
  assertEquals(body.end.date, null);
  assertEquals(body.transparency, "transparent");
});

Deno.test("Google: día completo tiene fin exclusivo (+1 día) y limpia dateTime", () => {
  const body = buildGoogleBody({
    titulo: "t", descripcion: "", ubicacion: null, todoElDia: true, recurrencia: null,
    fechaInicio: localToIso("2026-10-28T00:00:00")!, fechaFin: localToIso("2026-10-28T23:59:59")!
  }) as { start: { date: string; dateTime: unknown }; end: { date: string; dateTime: unknown }; transparency: string };
  assertEquals(body.start.date, "2026-10-28");
  assertEquals(body.start.dateTime, null);
  assertEquals(body.end.date, "2026-10-29");
  assertEquals(body.end.dateTime, null);
  assertEquals(body.transparency, "transparent");
});

Deno.test("Google: buildGoogleBody con recurrencia y colorId incluye transparency transparent", () => {
  const body = buildGoogleBody({
    titulo: "Natación", descripcion: "Piscina", ubicacion: "Polideportivo", todoElDia: false,
    recurrencia: "RRULE:FREQ=WEEKLY;BYDAY=TU", colorId: "5",
    fechaInicio: "2026-10-28T16:00:00.000Z", fechaFin: "2026-10-28T17:00:00.000Z"
  }) as { transparency: string; recurrence?: string[]; colorId?: string };
  assertEquals(body.transparency, "transparent");
  assertEquals(body.recurrence, ["RRULE:FREQ=WEEKLY;BYDAY=TU"]);
  assertEquals(body.colorId, "5");
});

Deno.test("Google: insertGoogleEvent (POST) y updateGoogleEvent (PATCH) serializan transparency transparent", async () => {
  const originalFetch = globalThis.fetch;
  const captured: Array<{ url: string; method: string; body: string }> = [];
  const prevPrivateKey = Deno.env.get("GOOGLE_PRIVATE_KEY");
  const prevClientEmail = Deno.env.get("GOOGLE_CLIENT_EMAIL");
  const prevCalendarId = Deno.env.get("GOOGLE_CALENDAR_ID");

  const keyPair = await crypto.subtle.generateKey(
    {
      name: "RSASSA-PKCS1-v1_5",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256"
    },
    true,
    ["sign", "verify"]
  );
  const pkcs8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", keyPair.privateKey));
  let binary = "";
  for (let i = 0; i < pkcs8.length; i++) binary += String.fromCharCode(pkcs8[i]);
  const testPem = `-----BEGIN PRIVATE KEY-----\n${btoa(binary)}\n-----END PRIVATE KEY-----`;

  Deno.env.set("GOOGLE_PRIVATE_KEY", testPem);
  Deno.env.set("GOOGLE_CLIENT_EMAIL", "test@example.iam.gserviceaccount.com");
  Deno.env.set("GOOGLE_CALENDAR_ID", "test@group.calendar.google.com");

  globalThis.fetch = (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    if (url === "https://oauth2.googleapis.com/token") {
      return Promise.resolve(
        new Response(JSON.stringify({ access_token: "stub-token" }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        })
      );
    }
    captured.push({
      url,
      method: init?.method ?? "GET",
      body: typeof init?.body === "string" ? init.body : ""
    });
    return Promise.resolve(
      new Response(
        JSON.stringify({
          id: "evt-123",
          summary: "t",
          transparency: "transparent",
          start: { dateTime: "2026-10-28T17:00:00" },
          end: { dateTime: "2026-10-28T18:00:00" }
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
  };

  try {
    const inserted = await insertGoogleEvent({
      titulo: "Nuevo",
      descripcion: "Desc",
      ubicacion: null,
      todoElDia: false,
      recurrencia: null,
      fechaInicio: "2026-10-28T16:00:00.000Z",
      fechaFin: "2026-10-28T17:00:00.000Z"
    });
    assertEquals(inserted.transparency, "transparent");

    const updated = await updateGoogleEvent("evt-123", {
      titulo: "Editado",
      descripcion: "Desc",
      ubicacion: "Casa",
      todoElDia: false,
      recurrencia: null,
      colorId: "3",
      fechaInicio: "2026-10-28T16:00:00.000Z",
      fechaFin: "2026-10-28T17:00:00.000Z"
    });
    assertEquals(updated.transparency, "transparent");

    assertEquals(captured.length, 2);
    assertEquals(captured[0].method, "POST");
    assertEquals(captured[0].body.includes('"transparency":"transparent"'), true);
    assertEquals((JSON.parse(captured[0].body) as { transparency: string }).transparency, "transparent");

    assertEquals(captured[1].method, "PATCH");
    assertEquals(captured[1].url.endsWith("/events/evt-123"), true);
    assertEquals(captured[1].body.includes('"transparency":"transparent"'), true);
    const patchPayload = JSON.parse(captured[1].body) as { transparency: string; recurrence: unknown; colorId: string };
    assertEquals(patchPayload.transparency, "transparent");
    assertEquals(patchPayload.recurrence, null);
    assertEquals(patchPayload.colorId, "3");
  } finally {
    globalThis.fetch = originalFetch;
    if (prevPrivateKey === undefined) Deno.env.delete("GOOGLE_PRIVATE_KEY");
    else Deno.env.set("GOOGLE_PRIVATE_KEY", prevPrivateKey);
    if (prevClientEmail === undefined) Deno.env.delete("GOOGLE_CLIENT_EMAIL");
    else Deno.env.set("GOOGLE_CLIENT_EMAIL", prevClientEmail);
    if (prevCalendarId === undefined) Deno.env.delete("GOOGLE_CALENDAR_ID");
    else Deno.env.set("GOOGLE_CALENDAR_ID", prevCalendarId);
  }
});

Deno.test("duplicados: títulos parecidos", () => {
  assertEquals(titulosParecidos("[NombreHija2] 🎂 Cumple de Amigo", "[NombreHija2] Cumpleaños de Amigo 🎂"), true);
  assertEquals(titulosParecidos("🎂 Cumple de Amigo", "🩺 Pediatra de NombreHijo1"), false);
  assertNotEquals(normalizar("Cumpleaños"), "");
});

Deno.test("trocear respeta el límite", () => {
  const largo = Array.from({ length: 200 }, (_, i) => `bloque ${i} ${"x".repeat(50)}`).join("\n\n");
  for (const t of trocear(largo, 1000)) assertEquals(t.length <= 1000, true);
});
