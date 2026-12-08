// Pruebas automáticas de la API del reto 07 (Worker + D1 simulado)
import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { hoyEnEspana, generarCodigo, CAPACIDAD_POR_FRANJA } from "../reto07-app/api/src/index.js";
import { crearD1 } from "./d1-simulado.mjs";

const SQL = new URL("../reto07-app/api/sql/", import.meta.url).pathname;
const TOKEN = "token-de-pruebas-123";
const env = { DB: crearD1(SQL + "schema.sql", SQL + "seed.sql"), ADMIN_TOKEN: TOKEN };

const pedir = (ruta, opciones = {}) => worker.fetch(new Request(`https://api.test${ruta}`, opciones), env);
const enviar = (ruta, metodo, cuerpo, cabeceras = {}) =>
  pedir(ruta, { method: metodo, headers: { "Content-Type": "application/json", ...cabeceras }, body: JSON.stringify(cuerpo) });
const comoTaller = { Authorization: `Bearer ${TOKEN}` };

// Próximo martes a partir de mañana (siempre laborable y dentro de plazo)
function proximoMartes() {
  const d = new Date(`${hoyEnEspana()}T12:00:00Z`);
  do d.setUTCDate(d.getUTCDate() + 1); while (d.getUTCDay() !== 2);
  return d.toISOString().slice(0, 10);
}
function proximoDomingo() {
  const d = new Date(`${hoyEnEspana()}T12:00:00Z`);
  do d.setUTCDate(d.getUTCDate() + 1); while (d.getUTCDay() !== 0);
  return d.toISOString().slice(0, 10);
}
const FECHA = proximoMartes();
const citaValida = (extra = {}) => ({
  cliente: "David Prueba", telefono: "600 123 456", email: "david@correo.example",
  matricula: "1111-bbb", modelo: "Rieju RR 50", servicio: "C49", fecha: FECHA, hora: "10:00",
  descripcion: "No arranca en frío", ...extra
});

test("Salud y catálogo de servicios desde D1", async () => {
  assert.equal((await (await pedir("/api/salud")).json()).base_de_datos, "conectada");
  const { servicios } = await (await pedir("/api/servicios")).json();
  assert.equal(servicios.length, 7);
  assert.equal(servicios[0].codigo, "ITV"); // ordenado por precio
});

test("Localizador con formato CM-XXXXX sin caracteres ambiguos", () => {
  for (let i = 0; i < 200; i++) assert.match(generarCodigo(), /^CM-[A-HJ-NP-Z2-9]{5}$/);
});

test("Disponibilidad: martes tiene 8 franjas, domingo cerrado", async () => {
  const martes = await (await pedir(`/api/disponibilidad?fecha=${FECHA}`)).json();
  assert.equal(martes.franjas.length, 8);
  const domingo = await (await pedir(`/api/disponibilidad?fecha=${proximoDomingo()}`)).json();
  assert.equal(domingo.abierto, false);
  assert.equal((await pedir("/api/disponibilidad?fecha=2026-02-30")).status, 400);
});

let creada;
test("Crear cita devuelve localizador y NO devuelve el teléfono", async () => {
  const r = await enviar("/api/citas", "POST", citaValida());
  assert.equal(r.status, 201);
  creada = (await r.json()).cita;
  assert.match(creada.codigo, /^CM-/);
  assert.equal(creada.matricula, "1111BBB");
  assert.equal(creada.estado, "pendiente");
  assert.equal(creada.telefono, undefined);
});

test("Consultar mi cita exige localizador + matrícula correctos", async () => {
  const ok = await pedir(`/api/citas/consulta?codigo=${creada.codigo.toLowerCase()}&matricula=1111 BBB`);
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).cita.servicio_nombre, "Ciclomotores 49 cc");
  assert.equal((await pedir(`/api/citas/consulta?codigo=${creada.codigo}&matricula=9999ZZZ`)).status, 404);
  assert.equal((await pedir("/api/citas/consulta")).status, 400);
});

test("La franja se llena: con capacidad 2 la tercera cita da 409", async () => {
  for (let i = 1; i < CAPACIDAD_POR_FRANJA; i++) assert.equal((await enviar("/api/citas", "POST", citaValida())).status, 201);
  assert.equal((await enviar("/api/citas", "POST", citaValida())).status, 409);
  const disp = await (await pedir(`/api/disponibilidad?fecha=${FECHA}`)).json();
  assert.equal(disp.franjas.find((f) => f.hora === "10:00").disponible, false);
});

test("Validaciones: hoy, domingo, hora fuera de franja, servicio inexistente", async () => {
  const casos = [
    { fecha: hoyEnEspana() },
    { fecha: proximoDomingo() },
    { hora: "15:00" },
    { telefono: "12345" },
    { matricula: "HOLA" }
  ];
  for (const extra of casos) assert.equal((await enviar("/api/citas", "POST", citaValida(extra))).status, 400, JSON.stringify(extra));
  const r = await enviar("/api/citas", "POST", citaValida({ servicio: "ZZZ", hora: "11:00" }));
  assert.equal(r.status, 400);
  assert.deepEqual((await r.json()).detalles, ["servicio: no existe"]);
});

test("Panel: sin token 401, token falso 401", async () => {
  assert.equal((await pedir("/api/admin/citas")).status, 401);
  assert.equal((await pedir("/api/admin/citas", { headers: { Authorization: "Bearer otro" } })).status, 401);
});

test("Panel: sin ADMIN_TOKEN configurado responde 503", async () => {
  const r = await worker.fetch(new Request("https://api.test/api/admin/resumen"), { DB: env.DB });
  assert.equal(r.status, 503);
});

test("Panel: listar, filtrar y buscar citas", async () => {
  const todas = await (await pedir("/api/admin/citas", { headers: comoTaller })).json();
  assert.equal(todas.total, 5 + CAPACIDAD_POR_FRANJA);
  assert.ok(todas.citas[0].telefono, "el taller sí ve el teléfono");
  const pendientes = await (await pedir("/api/admin/citas?estado=pendiente", { headers: comoTaller })).json();
  assert.ok(pendientes.citas.every((c) => c.estado === "pendiente"));
  const busqueda = await (await pedir("/api/admin/citas?q=5678", { headers: comoTaller })).json();
  assert.equal(busqueda.citas[0].cliente, "Marta Gil");
});

test("Panel: cambiar estado y notas; el cliente ve el nuevo estado", async () => {
  const lista = await (await pedir(`/api/admin/citas?q=${creada.codigo}`, { headers: comoTaller })).json();
  const id = lista.citas[0].id;
  const r = await enviar(`/api/admin/citas/${id}`, "PATCH", { estado: "confirmada", notas_taller: "Traer llave de repuesto" }, comoTaller);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).cita.notas_taller, "Traer llave de repuesto");
  const vista = await (await pedir(`/api/citas/consulta?codigo=${creada.codigo}&matricula=1111BBB`)).json();
  assert.equal(vista.cita.estado, "confirmada");
  assert.equal(vista.cita.notas_taller, undefined, "las notas internas no se ven en público");
  assert.equal((await enviar(`/api/admin/citas/${id}`, "PATCH", { estado: "volando" }, comoTaller)).status, 400);
  assert.equal((await enviar("/api/admin/citas/99999", "PATCH", { estado: "lista" }, comoTaller)).status, 404);
});

test("Panel: resumen por estado", async () => {
  const resumen = await (await pedir("/api/admin/resumen", { headers: comoTaller })).json();
  assert.equal(resumen.total, 5 + CAPACIDAD_POR_FRANJA);
  assert.equal(resumen.por_estado.en_taller, 1);
});

test("CORS: preflight 204 con Authorization permitido", async () => {
  const r = await pedir("/api/admin/citas", { method: "OPTIONS" });
  assert.equal(r.status, 204);
  assert.match(r.headers.get("access-control-allow-headers"), /Authorization/);
});
