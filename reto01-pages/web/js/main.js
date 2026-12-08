// =============================================================
// Candor Motos · main.js
// Lógica pequeña de la web estática (no necesita servidor):
//  1. Menú desplegable en móvil
//  2. Indicador «Abierto ahora / Cerrado» calculado con la hora de España
//  3. Año actual en el pie
// =============================================================

// Horario del taller. Minutos desde las 00:00. 0 = domingo, 6 = sábado.
const HORARIO = {
  1: [[9 * 60, 14 * 60], [17 * 60, 20 * 60 + 30]],
  2: [[9 * 60, 14 * 60], [17 * 60, 20 * 60 + 30]],
  3: [[9 * 60, 14 * 60], [17 * 60, 20 * 60 + 30]],
  4: [[9 * 60, 14 * 60], [17 * 60, 20 * 60 + 30]],
  5: [[9 * 60, 14 * 60], [17 * 60, 20 * 60 + 30]],
  6: [[10 * 60, 13 * 60 + 30]],
  0: []
};

// Devuelve día de la semana y minutos actuales en la zona horaria de Rota
function ahoraEnEspana() {
  const partes = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Madrid",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).formatToParts(new Date());
  const valor = (tipo) => partes.find((p) => p.type === tipo).value;
  const dias = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    dia: dias[valor("weekday")],
    minutos: Number(valor("hour")) * 60 + Number(valor("minute"))
  };
}

function formatoHora(minutos) {
  const h = Math.floor(minutos / 60);
  const m = String(minutos % 60).padStart(2, "0");
  return `${h}:${m}`;
}

function pintarEstado() {
  const elemento = document.getElementById("estadoTaller");
  if (!elemento) return;
  const { dia, minutos } = ahoraEnEspana();
  const tramoActual = (HORARIO[dia] || []).find(([ini, fin]) => minutos >= ini && minutos < fin);

  if (tramoActual) {
    elemento.textContent = `Abierto ahora · cerramos a las ${formatoHora(tramoActual[1])}`;
    elemento.className = "estado-taller abierto";
  } else {
    elemento.textContent = "Cerrado ahora · consulta el horario";
    elemento.className = "estado-taller cerrado";
  }
}

function prepararMenu() {
  const boton = document.getElementById("menuBoton");
  const menu = document.getElementById("menu");
  if (!boton || !menu) return;
  boton.addEventListener("click", () => {
    const abierto = menu.classList.toggle("abierto");
    boton.setAttribute("aria-expanded", String(abierto));
  });
  menu.querySelectorAll("a").forEach((enlace) =>
    enlace.addEventListener("click", () => {
      menu.classList.remove("abierto");
      boton.setAttribute("aria-expanded", "false");
    })
  );
}

document.getElementById("anio").textContent = new Date().getFullYear();
prepararMenu();
pintarEstado();
setInterval(pintarEstado, 60 * 1000);
