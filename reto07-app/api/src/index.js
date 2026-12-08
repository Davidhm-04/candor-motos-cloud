// =============================================================
// Reto 07 · API de la aplicación «Citas Candor Motos»
// Cloudflare Worker + base de datos D1
//
// PÚBLICO (clientes, desde la web)
//   GET   /api/salud                          estado del servicio
//   GET   /api/servicios                      catálogo (desde D1)
//   GET   /api/disponibilidad?fecha=AAAA-MM-DD franjas libres de un día
//   POST  /api/citas                          crear cita -> devuelve localizador
//   GET   /api/citas/consulta?codigo=&matricula=   ver estado de MI cita
//
// TALLER (requiere cabecera  Authorization: Bearer <ADMIN_TOKEN>)
//   GET   /api/admin/citas?fecha=&estado=&q=  listado completo
//   PATCH /api/admin/citas/:id                cambiar estado / notas
//   GET   /api/admin/resumen                  totales por estado
//
// Variables del Worker (env):
//   DB          base de datos D1 (binding en wrangler.toml)
//   ADMIN_TOKEN secreto del panel del taller (wrangler secret put ADMIN_TOKEN)
// =============================================================

export const ESTADOS = ["pendiente", "confirmada", "en_taller", "lista", "entregada", "cancelada"];
export const CAPACIDAD_POR_FRANJA = 2;           // dos mecánicos -> dos motos por franja
export const DIAS_MAXIMOS_ANTELACION = 60;

// Franjas en las que se puede dejar la moto. 0 = domingo ... 6 = sábado
export const FRANJAS = {
  1: ["09:00", "10:00", "11:00", "12:00", "13:00", "17:00", "18:00", "19:00"],
  2: ["09:00", "10:00", "11:00", "12:00", "13:00", "17:00", "18:00", "19:00"],
  3: ["09:00", "10:00", "11:00", "12:00", "13:00", "17:00", "18:00", "19:00"],
  4: ["09:00", "10:00", "11:00", "12:00", "13:00", "17:00", "18:00", "19:00"],
  5: ["09:00", "10:00", "11:00", "12:00", "13:00", "17:00", "18:00", "19:00"],
  6: ["10:00", "11:00", "12:00"],
  0: []
};

const COLUMNAS_PUBLICAS = "c.codigo, c.matricula, c.modelo, c.fecha, c.hora, c.estado, c.servicio, s.nombre AS servicio_nombre";
const COLUMNAS_TALLER = `c.id, c.codigo, c.cliente, c.telefono, c.email, c.matricula, c.modelo, c.servicio,
  s.nombre AS servicio_nombre, c.fecha, c.hora, c.descripcion, c.estado, c.notas_taller, c.creada_en, c.actualizada_en`;

// ---------------------------------------------------------------
// Utilidades HTTP
// ---------------------------------------------------------------
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400"
};

function json(datos, estado = 200) {
  return new Response(JSON.stringify(datos), {
    status: estado,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...CORS }
  });
}

class ErrorHttp extends Error {
  constructor(estado, mensaje, detalles) {
    super(mensaje);
    this.estado = estado;
    this.detalles = detalles;
  }
}

async function leerJson(request) {
  try {
    const datos = await request.json();
    if (!datos || typeof datos !== "object" || Array.isArray(datos)) throw new Error();
    return datos;
  } catch {
    throw new ErrorHttp(400, "El cuerpo debe ser un objeto JSON válido");
  }
}

// ---------------------------------------------------------------
// Fechas (siempre en hora de España, no en la del servidor)
// ---------------------------------------------------------------
export function hoyEnEspana(ahora = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(ahora); // AAAA-MM-DD
}

function diaSemana(fechaIso) {
  return new Date(`${fechaIso}T12:00:00Z`).getUTCDay();
}

function diasEntre(desdeIso, hastaIso) {
  return Math.round((Date.parse(`${hastaIso}T00:00:00Z`) - Date.parse(`${desdeIso}T00:00:00Z`)) / 86400000);
}

function fechaValida(fechaIso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaIso || "")) return false;
  const d = new Date(`${fechaIso}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === fechaIso;
}

// ---------------------------------------------------------------
// Validación y normalización
// ---------------------------------------------------------------
export const normalizarMatricula = (m) => String(m || "").toUpperCase().replace(/[\s-]/g, "");
const normalizarTelefono = (t) => String(t || "").replace(/[\s.-]/g, "").replace(/^\+34/, "");
const limpiar = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function validarNuevaCita(c, hoy) {
  const errores = [];
  if (limpiar(c.cliente, 80).length < 2) errores.push("cliente: escribe tu nombre");
  if (!/^[6-9]\d{8}$/.test(normalizarTelefono(c.telefono))) errores.push("telefono: 9 cifras");
  if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) errores.push("email: formato no válido");
  if (!/^([0-9]{4}[A-Z]{3}|C[0-9]{4}[A-Z]{3}|[A-Z]{1,2}[0-9]{4}[A-Z]{0,2})$/.test(normalizarMatricula(c.matricula)))
    errores.push("matricula: formato no válido (ej. 1234ABC)");
  if (limpiar(c.modelo, 60).length < 2) errores.push("modelo: indica marca y modelo");
  if (typeof c.servicio !== "string" || !/^[A-Z0-9]{3}$/.test(c.servicio)) errores.push("servicio: no válido");
  if (!fechaValida(c.fecha)) {
    errores.push("fecha: formato AAAA-MM-DD");
  } else {
    const dias = diasEntre(hoy, c.fecha);
    if (dias < 1) errores.push("fecha: las citas se piden como pronto para mañana");
    else if (dias > DIAS_MAXIMOS_ANTELACION) errores.push(`fecha: máximo ${DIAS_MAXIMOS_ANTELACION} días de antelación`);
    else if (!FRANJAS[diaSemana(c.fecha)].includes(c.hora)) errores.push("hora: no es una franja disponible ese día");
  }
  if (c.descripcion && typeof c.descripcion !== "string") errores.push("descripcion: debe ser texto");
  return errores;
}

const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin O/0 ni I/1 para no confundir
export function generarCodigo() {
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return "CM-" + Array.from(bytes, (b) => ALFABETO[b % ALFABETO.length]).join("");
}

// Comparación en tiempo constante para no filtrar el token por tiempos de respuesta
function iguales(a, b) {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  let diferencia = ea.length ^ eb.length;
  for (let i = 0; i < Math.max(ea.length, eb.length); i++) diferencia |= (ea[i] || 0) ^ (eb[i] || 0);
  return diferencia === 0;
}

function exigirTaller(request, env) {
  if (!env.ADMIN_TOKEN) throw new ErrorHttp(503, "Panel desactivado: falta configurar ADMIN_TOKEN en el Worker");
  const cabecera = request.headers.get("Authorization") || "";
  const token = cabecera.startsWith("Bearer ") ? cabecera.slice(7) : "";
  if (!token || !iguales(token, env.ADMIN_TOKEN)) throw new ErrorHttp(401, "No autorizado");
}

// ---------------------------------------------------------------
// Casos de uso
// ---------------------------------------------------------------
async function ocupacionDelDia(db, fecha) {
  const { results } = await db
    .prepare("SELECT hora, COUNT(*) AS ocupadas FROM citas WHERE fecha = ? AND estado <> 'cancelada' GROUP BY hora")
    .bind(fecha)
    .all();
  return Object.fromEntries(results.map((f) => [f.hora, f.ocupadas]));
}

async function disponibilidad(db, fecha, hoy) {
  if (!fechaValida(fecha)) throw new ErrorHttp(400, "fecha: formato AAAA-MM-DD");
  const dias = diasEntre(hoy, fecha);
  const franjas = FRANJAS[diaSemana(fecha)];
  if (dias < 1 || dias > DIAS_MAXIMOS_ANTELACION || franjas.length === 0) {
    return { fecha, abierto: franjas.length > 0, franjas: [], motivo: franjas.length ? "Fecha fuera de plazo" : "Cerrado ese día" };
  }
  const ocupacion = await ocupacionDelDia(db, fecha);
  return {
    fecha,
    abierto: true,
    franjas: franjas.map((hora) => {
      const libres = Math.max(0, CAPACIDAD_POR_FRANJA - (ocupacion[hora] || 0));
      return { hora, libres, disponible: libres > 0 };
    })
  };
}

async function crearCita(db, datos, hoy) {
  const errores = validarNuevaCita(datos, hoy);
  if (errores.length) throw new ErrorHttp(400, "Revisa los datos de la cita", errores);

  const servicio = await db.prepare("SELECT codigo FROM servicios WHERE codigo = ? AND activo = 1").bind(datos.servicio).first();
  if (!servicio) throw new ErrorHttp(400, "Revisa los datos de la cita", ["servicio: no existe"]);

  const ocupacion = await ocupacionDelDia(db, datos.fecha);
  if ((ocupacion[datos.hora] || 0) >= CAPACIDAD_POR_FRANJA) throw new ErrorHttp(409, "Esa franja se acaba de llenar. Elige otra hora.");

  for (let intento = 0; intento < 3; intento++) {
    const codigo = generarCodigo();
    try {
      await db.prepare(
        `INSERT INTO citas (codigo, cliente, telefono, email, matricula, modelo, servicio, fecha, hora, descripcion)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        codigo,
        limpiar(datos.cliente, 80),
        normalizarTelefono(datos.telefono),
        limpiar(datos.email, 120) || null,
        normalizarMatricula(datos.matricula),
        limpiar(datos.modelo, 60),
        datos.servicio,
        datos.fecha,
        datos.hora,
        limpiar(datos.descripcion, 500) || null
      ).run();
      return consultarCita(db, codigo, datos.matricula);
    } catch (err) {
      if (!String(err.message).includes("UNIQUE")) throw err; // otro error: se propaga
    }
  }
  throw new ErrorHttp(500, "No se pudo generar el localizador");
}

async function consultarCita(db, codigo, matricula) {
  if (!codigo || !matricula) throw new ErrorHttp(400, "Indica localizador y matrícula");
  return db
    .prepare(`SELECT ${COLUMNAS_PUBLICAS} FROM citas c JOIN servicios s ON s.codigo = c.servicio WHERE c.codigo = ? AND c.matricula = ?`)
    .bind(String(codigo).trim().toUpperCase(), normalizarMatricula(matricula))
    .first();
}

async function listarCitasTaller(db, params) {
  const condiciones = [];
  const valores = [];
  const fecha = params.get("fecha");
  const estado = params.get("estado");
  const q = params.get("q");
  if (fecha) {
    if (!fechaValida(fecha)) throw new ErrorHttp(400, "fecha: formato AAAA-MM-DD");
    condiciones.push("c.fecha = ?");
    valores.push(fecha);
  }
  if (estado) {
    if (!ESTADOS.includes(estado)) throw new ErrorHttp(400, "estado no válido");
    condiciones.push("c.estado = ?");
    valores.push(estado);
  }
  if (q) {
    condiciones.push("(c.cliente LIKE ? OR c.matricula LIKE ? OR c.codigo LIKE ? OR c.telefono LIKE ?)");
    const patron = `%${q.trim().slice(0, 40)}%`;
    valores.push(patron, normalizarMatricula(patron), patron.toUpperCase(), patron);
  }
  const where = condiciones.length ? `WHERE ${condiciones.join(" AND ")}` : "";
  const { results } = await db
    .prepare(`SELECT ${COLUMNAS_TALLER} FROM citas c JOIN servicios s ON s.codigo = c.servicio ${where} ORDER BY c.fecha, c.hora LIMIT 200`)
    .bind(...valores)
    .all();
  return results;
}

async function actualizarCita(db, id, cambios) {
  const sets = [];
  const valores = [];
  if (cambios.estado !== undefined) {
    if (!ESTADOS.includes(cambios.estado)) throw new ErrorHttp(400, `estado: uno de ${ESTADOS.join(", ")}`);
    sets.push("estado = ?");
    valores.push(cambios.estado);
  }
  if (cambios.notas_taller !== undefined) {
    sets.push("notas_taller = ?");
    valores.push(limpiar(cambios.notas_taller, 500) || null);
  }
  if (!sets.length) throw new ErrorHttp(400, "Nada que actualizar (estado o notas_taller)");
  sets.push("actualizada_en = datetime('now')");

  const r = await db.prepare(`UPDATE citas SET ${sets.join(", ")} WHERE id = ?`).bind(...valores, id).run();
  if (!r.meta.changes) throw new ErrorHttp(404, "Cita no encontrada");
  return db.prepare(`SELECT ${COLUMNAS_TALLER} FROM citas c JOIN servicios s ON s.codigo = c.servicio WHERE c.id = ?`).bind(id).first();
}

async function resumenTaller(db, hoy) {
  const { results } = await db.prepare("SELECT estado, COUNT(*) AS total FROM citas GROUP BY estado").all();
  const porEstado = Object.fromEntries(ESTADOS.map((e) => [e, 0]));
  results.forEach((f) => (porEstado[f.estado] = f.total));
  const deHoy = await db.prepare("SELECT COUNT(*) AS total FROM citas WHERE fecha = ? AND estado <> 'cancelada'").bind(hoy).first("total");
  return { hoy, citas_hoy: deHoy, por_estado: porEstado, total: results.reduce((s, f) => s + f.total, 0) };
}

// ---------------------------------------------------------------
// Enrutador
// ---------------------------------------------------------------
export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });

    const url = new URL(request.url);
    const ruta = url.pathname.replace(/\/+$/, "") || "/";
    const metodo = request.method;
    const hoy = hoyEnEspana();
    const db = env.DB;

    try {
      if (ruta === "/" || ruta === "/api") {
        return json({ api: "Citas Candor Motos", version: "1.0.0", documentacion: "Ver README del reto 07" });
      }
      if (ruta === "/api/salud" && metodo === "GET") {
        const ok = await db.prepare("SELECT COUNT(*) AS n FROM servicios").first("n");
        return json({ estado: "ok", base_de_datos: ok >= 0 ? "conectada" : "error", hoy });
      }
      if (ruta === "/api/servicios" && metodo === "GET") {
        const { results } = await db
          .prepare("SELECT codigo, nombre, descripcion, precio_desde, minutos FROM servicios WHERE activo = 1 ORDER BY precio_desde")
          .all();
        return json({ servicios: results });
      }
      if (ruta === "/api/disponibilidad" && metodo === "GET") {
        return json(await disponibilidad(db, url.searchParams.get("fecha"), hoy));
      }
      if (ruta === "/api/citas" && metodo === "POST") {
        const cita = await crearCita(db, await leerJson(request), hoy);
        return json({ mensaje: "Cita registrada", cita }, 201);
      }
      if (ruta === "/api/citas/consulta" && metodo === "GET") {
        const cita = await consultarCita(db, url.searchParams.get("codigo"), url.searchParams.get("matricula"));
        return cita ? json({ cita }) : json({ error: "No hay ninguna cita con ese localizador y matrícula" }, 404);
      }

      // ---------- Rutas del taller ----------
      if (ruta.startsWith("/api/admin/")) {
        exigirTaller(request, env);
        if (ruta === "/api/admin/citas" && metodo === "GET") {
          const citas = await listarCitasTaller(db, url.searchParams);
          return json({ total: citas.length, citas });
        }
        const coincide = ruta.match(/^\/api\/admin\/citas\/(\d+)$/);
        if (coincide && metodo === "PATCH") {
          return json({ cita: await actualizarCita(db, Number(coincide[1]), await leerJson(request)) });
        }
        if (ruta === "/api/admin/resumen" && metodo === "GET") return json(await resumenTaller(db, hoy));
      }

      return json({ error: "Ruta no encontrada" }, 404);
    } catch (err) {
      if (err instanceof ErrorHttp) return json({ error: err.message, detalles: err.detalles }, err.estado);
      console.error("Error no controlado:", err);
      return json({ error: "Error interno del servidor" }, 500);
    }
  }
};
