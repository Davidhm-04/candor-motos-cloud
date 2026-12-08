// =============================================================
// Web pública: catálogo, pedir cita, consultar cita y presupuesto
// =============================================================
const { API_CITAS, API_PRESUPUESTOS } = window.CONFIG;
let horaElegida = null;

// ---------- Catálogo de servicios (lee de la API -> D1) ----------
async function cargarServicios() {
  const lista = document.getElementById("listaServicios");
  const selector = document.getElementById("servicio");
  try {
    const { servicios } = await llamarApi(API_CITAS, "/api/servicios");
    lista.replaceChildren(
      ...servicios.map((s) =>
        el("article", { clase: "tarjeta" },
          el("h3", {}, s.nombre),
          el("p", {}, s.descripcion),
          el("p", { clase: "precio" }, `desde ${s.precio_desde} €`)))
    );
    selector.replaceChildren(
      el("option", { value: "" }, "Elige un servicio…"),
      ...servicios.map((s) => el("option", { value: s.codigo }, `${s.nombre} (desde ${s.precio_desde} €)`))
    );
  } catch (error) {
    mostrarMensaje(lista, "error", error.message);
  }
}

// ---------- Franjas libres de un día ----------
async function cargarFranjas() {
  const fecha = document.getElementById("fecha").value;
  const contenedor = document.getElementById("franjas");
  horaElegida = null;
  if (!fecha) return contenedor.replaceChildren();
  contenedor.replaceChildren(el("p", { clase: "cargando" }, "Buscando huecos…"));
  try {
    const datos = await llamarApi(API_CITAS, `/api/disponibilidad?fecha=${fecha}`);
    if (!datos.franjas.length) {
      return mostrarMensaje(contenedor, "aviso", datos.motivo === "Cerrado ese día" ? "Ese día el taller está cerrado. Elige otro." : "Fecha fuera de plazo: pide cita entre mañana y los próximos 60 días.");
    }
    contenedor.replaceChildren(
      ...datos.franjas.map((f) =>
        el("button", {
          type: "button",
          clase: "franja",
          disabled: !f.disponible,
          "aria-pressed": "false",
          title: f.disponible ? `${f.libres} hueco(s) libre(s)` : "Completo",
          onclick: (e) => {
            contenedor.querySelectorAll(".franja").forEach((b) => b.setAttribute("aria-pressed", "false"));
            e.currentTarget.setAttribute("aria-pressed", "true");
            horaElegida = f.hora;
          }
        }, f.hora, el("small", {}, f.disponible ? `${f.libres} libre${f.libres > 1 ? "s" : ""}` : "completo")))
    );
  } catch (error) {
    mostrarMensaje(contenedor, "error", error.message);
  }
}

// ---------- Enviar el formulario de cita ----------
async function enviarCita(evento) {
  evento.preventDefault();
  const formulario = evento.currentTarget;
  const resultado = document.getElementById("resultadoCita");
  const boton = formulario.querySelector("button[type=submit]");

  if (!horaElegida) return mostrarMensaje(resultado, "error", "Elige una hora para tu cita.");

  const datos = Object.fromEntries(new FormData(formulario));
  datos.hora = horaElegida;
  boton.disabled = true;
  boton.textContent = "Enviando…";
  try {
    const { cita } = await llamarApi(API_CITAS, "/api/citas", { method: "POST", body: JSON.stringify(datos) });
    resultado.replaceChildren(
      el("div", { clase: "confirmacion", role: "status" },
        el("p", { clase: "etiqueta" }, "Cita registrada"),
        el("p", { clase: "confirmacion__codigo" }, cita.codigo),
        el("p", {}, `${cita.servicio_nombre} · ${fechaLarga(cita.fecha)} a las ${cita.hora}`),
        el("p", { clase: "nota" }, "Guarda este localizador: con él y tu matrícula puedes consultar el estado de tu moto. Te llamaremos para confirmar la cita."))
    );
    formulario.reset();
    document.getElementById("franjas").replaceChildren();
    horaElegida = null;
  } catch (error) {
    mostrarMensaje(resultado, "error", error.message, error.detalles);
    if (error.estado === 409) cargarFranjas();
  } finally {
    boton.disabled = false;
    boton.textContent = "Reservar cita";
  }
}

// ---------- Consultar el estado de una cita ----------
async function consultarCita(evento) {
  evento.preventDefault();
  const resultado = document.getElementById("resultadoConsulta");
  const { codigo, matricula } = Object.fromEntries(new FormData(evento.currentTarget));
  try {
    const params = new URLSearchParams({ codigo, matricula });
    const { cita } = await llamarApi(API_CITAS, `/api/citas/consulta?${params}`);
    const pasos = ["pendiente", "confirmada", "en_taller", "lista", "entregada"];
    const actual = pasos.indexOf(cita.estado);
    resultado.replaceChildren(
      el("div", { clase: "consulta" },
        el("p", {}, el("strong", {}, `${cita.modelo} · ${cita.matricula}`)),
        el("p", {}, `${cita.servicio_nombre} · ${fechaLarga(cita.fecha)} a las ${cita.hora}`),
        cita.estado === "cancelada"
          ? el("p", { clase: "insignia insignia--cancelada" }, "Cita cancelada")
          : el("ol", { clase: "progreso" },
              pasos.map((p, i) => el("li", { clase: i < actual ? "hecho" : i === actual ? "actual" : "" }, ESTADOS_TEXTO[p]))))
    );
  } catch (error) {
    mostrarMensaje(resultado, "error", error.message);
  }
}

// ---------- Calculadora de presupuesto (API Python en Render) ----------
async function calcularPresupuesto(evento) {
  evento.preventDefault();
  const resultado = document.getElementById("resultadoPresupuesto");
  const datos = Object.fromEntries(new FormData(evento.currentTarget));
  datos.cilindrada = Number(datos.cilindrada);
  datos.urgente = datos.urgente === "on";
  mostrarMensaje(resultado, "aviso", "Calculando… (si el servidor estaba dormido puede tardar hasta un minuto)");
  try {
    const p = await llamarApi(API_PRESUPUESTOS, "/api/presupuesto", { method: "POST", body: JSON.stringify(datos) });
    resultado.replaceChildren(
      el("div", { clase: "confirmacion" },
        el("p", { clase: "etiqueta" }, p.nombre),
        el("p", { clase: "confirmacion__codigo" }, `${p.total_estimado.toFixed(2)} €`),
        el("p", { clase: "nota" }, `${p.nota} IVA ${p.iva}.`))
    );
  } catch (error) {
    mostrarMensaje(resultado, "error", error.message, error.detalles);
  }
}

// ---------- Arranque ----------
function iniciar() {
  const fecha = document.getElementById("fecha");
  fecha.min = sumarDias(hoyIso(), 1);
  fecha.max = sumarDias(hoyIso(), 60);
  fecha.addEventListener("change", cargarFranjas);
  document.getElementById("formCita").addEventListener("submit", enviarCita);
  document.getElementById("formConsulta").addEventListener("submit", consultarCita);

  if (API_PRESUPUESTOS) {
    document.getElementById("presupuesto").hidden = false;
    document.getElementById("formPresupuesto").addEventListener("submit", calcularPresupuesto);
  }

  const boton = document.getElementById("menuBoton");
  const menu = document.getElementById("menu");
  boton.addEventListener("click", () => boton.setAttribute("aria-expanded", String(menu.classList.toggle("abierto"))));
  menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => menu.classList.remove("abierto")));
  document.getElementById("anio").textContent = new Date().getFullYear();

  cargarServicios();
}

iniciar();
