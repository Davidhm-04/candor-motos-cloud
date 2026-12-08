// Pruebas automáticas del Worker del reto 03.  Ejecutar: node --test pruebas/
import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { estadoTaller } from "../reto03-workers/src/index.js";

const pedir = (ruta, opciones) => worker.fetch(new Request(`https://api.test${ruta}`, opciones));

test("GET / devuelve el índice con versión", async () => {
  const r = await pedir("/");
  assert.equal(r.status, 200);
  const datos = await r.json();
  assert.equal(datos.api, "Candor Motos API");
  assert.match(datos.version, /^\d+\.\d+\.\d+$/);
});

test("GET /api/servicios devuelve 6 servicios y cabecera CORS", async () => {
  const r = await pedir("/api/servicios");
  assert.equal(r.headers.get("access-control-allow-origin"), "*");
  const datos = await r.json();
  assert.equal(datos.total, 6);
});

test("GET /api/servicios/itv no distingue mayúsculas", async () => {
  const datos = await (await pedir("/api/servicios/itv")).json();
  assert.equal(datos.nombre, "Pre-ITV");
});

test("Servicio inexistente da 404", async () => {
  assert.equal((await pedir("/api/servicios/XYZ")).status, 404);
});

test("POST no permitido da 405 y OPTIONS da 204", async () => {
  assert.equal((await pedir("/api/taller", { method: "POST" })).status, 405);
  assert.equal((await pedir("/api/taller", { method: "OPTIONS" })).status, 204);
});

test("estadoTaller calcula el horario en hora de España", () => {
  // Viernes 4/12/2026 10:00 en Madrid (09:00 UTC) -> abierto
  assert.equal(estadoTaller(new Date("2026-12-04T09:00:00Z")).abierto, true);
  // Viernes 15:00 en Madrid -> cerrado (descanso de mediodía)
  assert.equal(estadoTaller(new Date("2026-12-04T14:00:00Z")).abierto, false);
  // Domingo -> cerrado
  assert.equal(estadoTaller(new Date("2026-12-06T10:00:00Z")).abierto, false);
  // Sábado 11:00 Madrid -> abierto
  assert.equal(estadoTaller(new Date("2026-12-05T10:00:00Z")).abierto, true);
});
