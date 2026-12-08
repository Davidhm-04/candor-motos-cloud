// =============================================================
// Reto 03 · API serverless de Candor Motos (Cloudflare Workers)
//
// Un Worker es una función que Cloudflare ejecuta cada vez que llega
// una petición HTTP. No hay servidor que encender ni mantener.
//
// Rutas:
//   GET /                 -> índice de la API
//   GET /api/taller       -> datos de la empresa
//   GET /api/servicios    -> catálogo de servicios con precios
//   GET /api/servicios/:codigo -> un servicio concreto
//   GET /api/abierto      -> ¿está abierto ahora? (lo calcula el backend)
// =============================================================

const VERSION = "1.1.0"; // <- súbela (1.1.0) cuando modifiques la respuesta

const TALLER = {
  nombre: "Candor Motos",
  actividad: "Taller de motos y ciclomotores",
  ciudad: "Rota (Cádiz)",
  telefono: "600 000 000",
  email: "citas@candormotos.example",
  whatsapp: "600 000 000",
  ficticia: true
};

const SERVICIOS = [
  { codigo: "REV", nombre: "Revisión y mantenimiento", precio_desde: 45, minutos: 90 },
  { codigo: "ACE", nombre: "Cambio de aceite y filtros", precio_desde: 30, minutos: 45 },
  { codigo: "FRE", nombre: "Frenos", precio_desde: 35, minutos: 60 },
  { codigo: "NEU", nombre: "Neumáticos", precio_desde: 25, minutos: 45 },
  { codigo: "ITV", nombre: "Pre-ITV", precio_desde: 20, minutos: 30 },
  { codigo: "C49", nombre: "Ciclomotores 49 cc", precio_desde: 40, minutos: 60 }
];

// Horario en minutos desde medianoche. 0 = domingo ... 6 = sábado
const HORARIO = {
  1: [[540, 840], [1020, 1230]],
  2: [[540, 840], [1020, 1230]],
  3: [[540, 840], [1020, 1230]],
  4: [[540, 840], [1020, 1230]],
  5: [[540, 840], [1020, 1230]],
  6: [[600, 810]],
  0: []
};

// Respuesta JSON con cabeceras CORS para que cualquier web pueda leerla
function json(datos, estado = 200) {
  return new Response(JSON.stringify(datos, null, 2), {
    status: estado,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store"
    }
  });
}

function horaEspana(fecha = new Date()) {
  const partes = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Madrid", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false
  }).formatToParts(fecha);
  const v = (t) => partes.find((p) => p.type === t).value;
  const dias = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const hora = Number(v("hour")) % 24;
  return { dia: dias[v("weekday")], minutos: hora * 60 + Number(v("minute")), texto: `${String(hora).padStart(2, "0")}:${v("minute")}` };
}

export function estadoTaller(fecha = new Date()) {
  const { dia, minutos, texto } = horaEspana(fecha);
  const tramo = (HORARIO[dia] || []).find(([ini, fin]) => minutos >= ini && minutos < fin);
  const aHora = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
  return {
    abierto: Boolean(tramo),
    hora_local: texto,
    zona_horaria: "Europe/Madrid",
    mensaje: tramo ? `Abierto. Cerramos a las ${aHora(tramo[1])}.` : "Cerrado en este momento."
  };
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const ruta = url.pathname.replace(/\/+$/, "") || "/";

    // Pre-vuelo CORS del navegador. Un 204 no puede llevar cuerpo.
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS" }
      });
    }
    if (request.method !== "GET") return json({ error: "Método no permitido" }, 405);

    if (ruta === "/") {
      return json({
        api: "Candor Motos API",
        version: VERSION,
        rutas: ["/api/taller", "/api/servicios", "/api/servicios/:codigo", "/api/abierto"]
      });
    }
    if (ruta === "/api/taller") return json({ ...TALLER, version: VERSION });
    if (ruta === "/api/servicios") return json({ total: SERVICIOS.length, servicios: SERVICIOS });

    if (ruta.startsWith("/api/servicios/")) {
      const codigo = ruta.split("/").pop().toUpperCase();
      const servicio = SERVICIOS.find((s) => s.codigo === codigo);
      return servicio ? json(servicio) : json({ error: `No existe el servicio ${codigo}` }, 404);
    }

    if (ruta === "/api/abierto") return json(estadoTaller());

    return json({ error: "Ruta no encontrada", ruta }, 404);
  }
};
