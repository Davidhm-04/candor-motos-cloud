// =============================================================
// Panel del taller: login con token, listado, filtros y cambio de estado
// El token se guarda solo en esta pestaña (sessionStorage) y se borra al cerrarla.
// =============================================================
const { API_CITAS } = window.CONFIG;
const CLAVE_TOKEN = "candor_token_taller";

const token = () => sessionStorage.getItem(CLAVE_TOKEN);
const conToken = (opciones = {}) => ({ ...opciones, headers: { Authorization: `Bearer ${token()}` } });

async function apiTaller(ruta, opciones) {
  try {
    return await llamarApi(API_CITAS, ruta, conToken(opciones));
  } catch (error) {
    if (error.estado === 401) {
      cerrarSesion();
      throw new Error("Sesión no válida. Vuelve a introducir el token.");
    }
    throw error;
  }
}

// ---------- Sesión ----------
async function entrar(evento) {
  evento.preventDefault();
  const aviso = document.getElementById("avisoLogin");
  // Se guarda el formulario ANTES del await: después, evento.currentTarget vale null
  const formulario = evento.currentTarget;
  const valor = new FormData(formulario).get("token").trim();
  sessionStorage.setItem(CLAVE_TOKEN, valor);
  try {
    await apiTaller("/api/admin/resumen");
    formulario.reset();
    aviso.replaceChildren();
    mostrarPanel();
  } catch (error) {
    sessionStorage.removeItem(CLAVE_TOKEN);
    mostrarMensaje(aviso, "error", error.message);
  }
}

function cerrarSesion() {
  sessionStorage.removeItem(CLAVE_TOKEN);
  document.getElementById("vistaPanel").hidden = true;
  document.getElementById("vistaLogin").hidden = false;
}

function mostrarPanel() {
  document.getElementById("vistaLogin").hidden = true;
  document.getElementById("vistaPanel").hidden = false;
  refrescar();
}

// ---------- Datos ----------
async function cargarResumen() {
  const r = await apiTaller("/api/admin/resumen");
  const tarjetas = [
    ["Citas hoy", r.citas_hoy],
    ["Pendientes", r.por_estado.pendiente],
    ["En taller", r.por_estado.en_taller],
    ["Listas para recoger", r.por_estado.lista],
    ["Total registradas", r.total]
  ];
  document.getElementById("resumen").replaceChildren(
    ...tarjetas.map(([texto, valor]) => el("div", { clase: "kpi" }, el("strong", {}, valor), el("span", {}, texto)))
  );
}

async function cargarCitas() {
  const filtros = Object.fromEntries(
    [...new FormData(document.getElementById("filtros"))].filter(([, v]) => v.trim() !== "")
  );
  const cuerpo = document.getElementById("cuerpoTabla");
  const { citas, total } = await apiTaller(`/api/admin/citas?${new URLSearchParams(filtros)}`);
  document.getElementById("totalCitas").textContent = `${total} cita${total === 1 ? "" : "s"}`;

  if (!citas.length) {
    return cuerpo.replaceChildren(el("tr", {}, el("td", { colspan: "7", clase: "vacio" }, "No hay citas con esos filtros.")));
  }
  cuerpo.replaceChildren(...citas.map(filaCita));
}

function filaCita(c) {
  const selector = el("select", { "aria-label": `Estado de la cita ${c.codigo}`, clase: `estado estado--${c.estado}` },
    Object.entries(ESTADOS_TEXTO).map(([valor, texto]) => {
      const opcion = el("option", { value: valor }, texto);
      opcion.selected = valor === c.estado;
      return opcion;
    }));
  selector.addEventListener("change", async () => {
    selector.disabled = true;
    try {
      await apiTaller(`/api/admin/citas/${c.id}`, { method: "PATCH", body: JSON.stringify({ estado: selector.value }) });
      selector.className = `estado estado--${selector.value}`;
      cargarResumen();
    } catch (error) {
      selector.value = c.estado;
      alertaPanel(error.message);
    } finally {
      selector.disabled = false;
    }
  });

  return el("tr", {},
    el("td", {}, el("strong", {}, c.hora), el("br"), el("small", {}, fechaCorta(c.fecha))),
    el("td", {}, c.cliente, el("br"), el("a", { href: `tel:${c.telefono}`, clase: "enlace-tel" }, c.telefono)),
    el("td", {}, el("strong", {}, c.matricula), el("br"), el("small", {}, c.modelo)),
    el("td", {}, c.servicio_nombre),
    el("td", { clase: "descripcion" }, c.descripcion || "—", c.notas_taller ? el("small", { clase: "nota-taller" }, `Nota: ${c.notas_taller}`) : null),
    el("td", {}, el("code", {}, c.codigo)),
    el("td", {}, selector)
  );
}

function alertaPanel(texto) {
  mostrarMensaje(document.getElementById("avisoPanel"), "error", texto);
}

async function refrescar() {
  document.getElementById("avisoPanel").replaceChildren();
  try {
    await Promise.all([cargarResumen(), cargarCitas()]);
  } catch (error) {
    alertaPanel(error.message);
  }
}

// ---------- Arranque ----------
document.getElementById("formLogin").addEventListener("submit", entrar);
document.getElementById("salir").addEventListener("click", cerrarSesion);
document.getElementById("filtros").addEventListener("submit", (e) => { e.preventDefault(); refrescar(); });
document.getElementById("hoy").addEventListener("click", () => {
  document.getElementById("filtroFecha").value = hoyIso();
  refrescar();
});
document.getElementById("limpiar").addEventListener("click", () => {
  document.getElementById("filtros").reset();
  refrescar();
});

if (token()) mostrarPanel();
