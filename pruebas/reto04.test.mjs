// Pruebas automáticas del Worker + D1 del reto 04 (con D1 simulado)
import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../reto04-d1/src/index.js";
import { crearD1 } from "./d1-simulado.mjs";

const SQL = new URL("../reto04-d1/sql/", import.meta.url).pathname;
const env = { DB: crearD1(SQL + "schema.sql", SQL + "seed.sql") };
const pedir = (ruta, opciones) => worker.fetch(new Request(`https://api.test${ruta}`, opciones), env);
const postJson = (ruta, cuerpo) =>
  pedir(ruta, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });

test("Lista las 5 citas de ejemplo sin exponer teléfonos", async () => {
  const datos = await (await pedir("/api/citas")).json();
  assert.equal(datos.total, 5);
  assert.equal(datos.citas[0].telefono, undefined);
});

test("Filtra por estado y rechaza estados inventados", async () => {
  const datos = await (await pedir("/api/citas?estado=pendiente")).json();
  assert.ok(datos.citas.every((c) => c.estado === "pendiente"));
  assert.equal((await pedir("/api/citas?estado=volando")).status, 400);
});

test("Crea una cita y luego se puede leer (persistencia)", async () => {
  const r = await postJson("/api/citas", {
    cliente: "Prueba Persistencia", telefono: "600 000 001", matricula: "0000-tst",
    modelo: "Moto de prueba", servicio: "ITV", fecha: "2026-12-15", hora: "11:00"
  });
  assert.equal(r.status, 201);
  const { cita } = await r.json();
  assert.equal(cita.matricula, "0000TST");
  assert.equal(cita.estado, "pendiente");
  const leida = await (await pedir(`/api/citas/${cita.id}`)).json();
  assert.equal(leida.cliente, "Prueba Persistencia");
});

test("Rechaza una cita con datos incorrectos", async () => {
  const r = await postJson("/api/citas", { cliente: "", telefono: "123", matricula: "??", servicio: "XXX", fecha: "mañana", hora: "25:00" });
  assert.equal(r.status, 400);
  const datos = await r.json();
  assert.equal(datos.detalles.length, 6);
});

test("Rechaza JSON mal formado", async () => {
  const r = await pedir("/api/citas", { method: "POST", body: "{esto no es json" });
  assert.equal(r.status, 400);
});

test("Resumen agrupa por estado", async () => {
  const { resumen } = await (await pedir("/api/resumen")).json();
  const total = resumen.reduce((s, f) => s + f.total, 0);
  assert.equal(total, 6); // 5 de ejemplo + 1 creada
});

test("Cita inexistente da 404", async () => {
  assert.equal((await pedir("/api/citas/9999")).status, 404);
});
