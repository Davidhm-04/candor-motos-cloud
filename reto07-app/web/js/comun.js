// =============================================================
// Funciones compartidas por la web pública y el panel del taller
// =============================================================

const ESTADOS_TEXTO = {
  pendiente: "Pendiente de confirmar",
  confirmada: "Confirmada",
  en_taller: "En el taller",
  lista: "Lista para recoger",
  entregada: "Entregada",
  cancelada: "Cancelada"
};

// Llama a una API y devuelve el JSON. Lanza un Error con mensaje legible si falla.
async function llamarApi(base, ruta, opciones = {}) {
  if (!base || base.includes("TU-SUBDOMINIO")) {
    throw new Error("La web aún no está conectada a la API: revisa js/config.js");
  }
  let respuesta;
  try {
    respuesta = await fetch(base.replace(/\/+$/, "") + ruta, {
      ...opciones,
      headers: { "Content-Type": "application/json", ...(opciones.headers || {}) }
    });
  } catch {
    throw new Error("No se puede contactar con el servidor. Comprueba tu conexión e inténtalo de nuevo.");
  }
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    const error = new Error(datos.error || `Error ${respuesta.status}`);
    error.estado = respuesta.status;
    error.detalles = datos.detalles || [];
    throw error;
  }
  return datos;
}

// Crea elementos del DOM sin usar innerHTML (evita inyección de código con datos de usuarios)
function el(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) {
    if (valor === undefined || valor === null || valor === false) continue;
    if (clave === "clase") nodo.className = valor;
    else if (clave.startsWith("on")) nodo.addEventListener(clave.slice(2), valor);
    else nodo.setAttribute(clave, valor === true ? "" : valor);
  }
  for (const hijo of hijos.flat()) {
    if (hijo === null || hijo === undefined || hijo === false) continue;
    nodo.append(hijo instanceof Node ? hijo : document.createTextNode(String(hijo)));
  }
  return nodo;
}

function fechaLarga(iso) {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d, 12)).toLocaleDateString("es-ES", {
    weekday: "long", day: "numeric", month: "long", timeZone: "UTC"
  });
}

// "2026-12-09" -> "mié 09/12"
function fechaCorta(iso) {
  const [a, m, d] = iso.split("-").map(Number);
  const dia = new Date(Date.UTC(a, m - 1, d, 12)).toLocaleDateString("es-ES", { weekday: "short", timeZone: "UTC" });
  return `${dia} ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
}

function hoyIso() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
}

function sumarDias(iso, dias) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

function mostrarMensaje(contenedor, tipo, texto, lista = []) {
  contenedor.replaceChildren(
    el("div", { clase: `alerta alerta--${tipo}`, role: tipo === "error" ? "alert" : "status" },
      el("p", {}, texto),
      lista.length ? el("ul", {}, lista.map((x) => el("li", {}, x))) : null)
  );
}
