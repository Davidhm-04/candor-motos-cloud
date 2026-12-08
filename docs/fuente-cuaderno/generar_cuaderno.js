const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, ShadingType,
  AlignmentType, HeadingLevel, BorderStyle, LevelFormat, PageBreak, Footer, Header, PageNumber, TabStopType
} = require("docx");
const { fichas } = require("./contenido.js");

const RAIZ = process.argv[2];
const DIAG = path.join(RAIZ, "docs", "diagramas");
const NOCHE = "0F1B2D", NARANJA = "D2550C", GRIS = "5B6675", CREMA = "F7F4EF";
const FUENTE = "Arial";
const ANCHO = 9638; // A4 con márgenes de 2 cm (11906 - 2*1134)

// ---------- Texto con marcado en línea ----------
function runs(texto, base = {}) {
  const partes = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\[\[[^\]]+\]\])/g;
  let ultimo = 0, m;
  while ((m = re.exec(texto))) {
    if (m.index > ultimo) partes.push(new TextRun({ text: texto.slice(ultimo, m.index), font: FUENTE, ...base }));
    const t = m[0];
    if (t.startsWith("**")) partes.push(new TextRun({ text: t.slice(2, -2), bold: true, font: FUENTE, ...base }));
    else if (t.startsWith("`")) partes.push(new TextRun({ text: t.slice(1, -1), font: "Courier New", size: (base.size || 21) - 2, color: "8A3A0A", ...base, bold: false }));
    else partes.push(new TextRun({ text: t.slice(2, -2), highlight: "yellow", font: FUENTE, ...base }));
    ultimo = m.index + t.length;
  }
  if (ultimo < texto.length) partes.push(new TextRun({ text: texto.slice(ultimo), font: FUENTE, ...base }));
  return partes;
}

const P = (texto, opc = {}) => new Paragraph({ children: runs(texto, opc.run || {}), spacing: { after: 80, ...(opc.spacing || {}) }, alignment: opc.alignment, keepNext: opc.keepNext });
const viñeta = (texto) => new Paragraph({ children: runs(texto), numbering: { reference: "vinetas", level: 0 }, spacing: { after: 40 } });
const H1 = (texto) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: texto })] });
const H2 = (texto) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: texto })] });

const bordeFino = { style: BorderStyle.SINGLE, size: 4, color: "D5DAE1" };
const bordes = { top: bordeFino, bottom: bordeFino, left: bordeFino, right: bordeFino };

function tabla(filas, anchos, opc = {}) {
  const total = anchos.reduce((a, b) => a + b, 0);
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: anchos,
    rows: filas.map((fila, i) => new TableRow({
      tableHeader: i === 0 && opc.cabecera !== false,
      cantSplit: true,
      children: fila.map((celda, j) => {
        const esCabecera = i === 0 && opc.cabecera !== false;
        const esPrimeraCol = opc.primeraColumna && j === 0 && !esCabecera;
        return new TableCell({
          width: { size: anchos[j], type: WidthType.DXA },
          borders: bordes,
          shading: esCabecera ? { fill: NOCHE, type: ShadingType.CLEAR, color: "auto" } : esPrimeraCol ? { fill: CREMA, type: ShadingType.CLEAR, color: "auto" } : undefined,
          margins: { top: 60, bottom: 60, left: 100, right: 100 },
          children: [new Paragraph({ children: runs(celda, { size: 18, color: esCabecera ? "FFFFFF" : undefined, bold: esCabecera || esPrimeraCol }) })]
        });
      })
    }))
  });
}

function imagen(archivo, anchoPx) {
  const ruta = path.join(DIAG, archivo);
  const buf = fs.readFileSync(ruta);
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  return new Paragraph({
    alignment: AlignmentType.CENTER, spacing: { after: 60 },
    children: [new ImageRun({ type: "png", data: buf, transformation: { width: anchoPx, height: Math.round(anchoPx * h / w) }, altText: { title: archivo, description: "Esquema de arquitectura", name: archivo } })]
  });
}

// ---------- Portada ----------
const portada = [
  new Paragraph({ spacing: { before: 2200, after: 120 }, children: [new TextRun({ text: "DIGITALIZACIÓN · 1.º DAM", font: FUENTE, size: 20, bold: true, color: NARANJA, characterSpacing: 40 })] }),
  new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: "Cuaderno de aprendizaje", font: FUENTE, size: 60, bold: true, color: NOCHE })] }),
  new Paragraph({ spacing: { after: 600 }, children: [new TextRun({ text: "7 retos cloud · Candor Motos, taller de motos (empresa ficticia)", font: FUENTE, size: 28, color: GRIS })] }),
  tabla([
    ["Dato", ""],
    ["Alumno", "David Hernández"],
    ["Curso", "1.º Desarrollo de Aplicaciones Multiplataforma"],
    ["Empresa ficticia", "Candor Motos · taller de motos y ciclomotores en Rota (Cádiz)"],
    ["Proceso digitalizado", "Gestión de citas del taller: reserva online, seguimiento del estado de la moto y agenda del taller"],
    ["Repositorio", "[[https://github.com/________/candor-motos-cloud]]"],
    ["Fecha de entrega", "[[__/__/2026]]"]
  ], [2600, 7038], { primeraColumna: true }),
  new Paragraph({ spacing: { before: 400, after: 80 }, children: runs("**Cómo leer este cuaderno.** Hay una ficha por reto (máximo 2 páginas) con los 8 apartados de la guía. Los textos [[resaltados en amarillo]] se completan o confirman tras desplegar (URL, resultados observados e incidencias propias). Quita el resaltado cuando estén revisados.", { size: 20 }) }),
  new Paragraph({ children: [new PageBreak()] })
];

// ---------- Resumen de enlaces ----------
const resumen = [
  H1("Resumen de entregables"),
  P("Todas las piezas usan planes gratuitos sin tarjeta. Ningún enlace ni captura contiene contraseñas, tokens ni cadenas de conexión."),
  tabla([
    ["Reto", "Servicio", "Evidencia principal (enlace)"],
    ["01 · Web", "Cloudflare Pages", "[[https://________.pages.dev]]"],
    ["02 · Entorno remoto", "GitHub Codespaces", "Capturas r02-* (el entorno se detiene al terminar)"],
    ["03 · API", "Cloudflare Workers", "[[https://candor-motos-api.________.workers.dev/api/servicios]]"],
    ["04 · Datos", "Cloudflare D1", "[[https://candor-motos-citas.________.workers.dev/api/citas]]"],
    ["05 · SQL relacional", "Neon (PostgreSQL)", "Capturas r05-* (consola privada)"],
    ["06 · Python", "Render (Flask)", "[[https://candor-motos-python.onrender.com/api/salud]]"],
    ["07 · Aplicación", "Pages + Workers + D1 (+ Render)", "[[https://________.pages.dev]] · panel: /panel.html"]
  ], [2300, 2800, 4538]),
  P(""),
  P("**Calidad del código.** Antes de desplegar, el código pasa 37 pruebas automáticas (Node `node --test` y Python `unittest`) y 9 comprobaciones de extremo a extremo con un navegador real. Las instrucciones están en el README del repositorio."),
  new Paragraph({ children: [new PageBreak()] })
];

// ---------- Fichas ----------
function ficha(f, ultima) {
  const d = f.decisiones;
  const bloques = [
    new Paragraph({ spacing: { after: 0 }, children: [new TextRun({ text: `RETO ${f.num} · ${f.servicio.toUpperCase()}`, font: FUENTE, size: 18, bold: true, color: NARANJA })] }),
    H1(f.titulo),
    H2("01 · Mi objetivo"), ...f.objetivo.map((t) => P(t)),
    H2("02 · Mi arquitectura"), imagen(f.diagrama, 520), ...f.arquitectura.map(viñeta),
    H2("03 · Mis decisiones"),
    tabla([
      ["Elegí", d.eleccion], ["Descarté", d.descarte], ["Ventaja", d.ventaja], ["Límite", d.limite]
    ], [1500, 8138], { cabecera: false, primeraColumna: true }),
    H2("04 · Lo que hice"), ...f.hice.map(viñeta)
  ];
  if (f.backend) bloques.push(P(f.backend, { spacing: { before: 60 } }));
  bloques.push(
    H2("05 · Lo que probé"),
    tabla([["Acción", "Resultado esperado", "Resultado observado", "Evidencia"], ...f.pruebas], [2900, 2500, 2238, 2000])
  );
  if (f.diferencias) bloques.push(P(f.diferencias, { spacing: { before: 80 } }));
  if (f.comparacion) {
    bloques.push(P("**Comparación Neon frente a D1**", { spacing: { before: 100 }, keepNext: true }));
    bloques.push(tabla(f.comparacion.slice(0, -1), [2000, 3819, 3819]));
    bloques.push(P("**En común:** las dos son bases de datos SQL gestionadas (sin administrar servidor), con plan gratuito sin tarjeta y con copias de seguridad. **En qué se diferencian:** D1 está pensada para usarse dentro de Workers; Neon es un PostgreSQL completo para cualquier backend (como el de Render en el reto 06).", { spacing: { before: 80 } }));
  }
  bloques.push(
    H2("06 · Mi incidencia"),
    P(`**Problema:** ${f.incidencia.problema}`),
    P(`**Cómo lo detecté:** ${f.incidencia.deteccion}`),
    P(`**Solución:** ${f.incidencia.solucion}`),
    H2("07 · IA y aprendizaje"),
    P(`**IA usada:** Claude (Anthropic) para generar el código y el borrador de la documentación. Desplegar, probar y hacer las capturas lo hice yo.`),
    P(`**Prompt relevante:** ${f.ia.prompt}`),
    P(`**Lo que verifiqué yo:** ${f.ia.verifique}`),
    P("**2 ideas aprendidas:**", { keepNext: true }),
    ...f.ia.aprendi.map(viñeta),
    H2("08 · Próximo paso"),
    P(f.proximo)
  );
  if (!ultima) bloques.push(new Paragraph({ children: [new PageBreak()] }));
  return bloques;
}

// ---------- Anexo: reto extra ----------
const anexo = [
  new Paragraph({ children: [new PageBreak()] }),
  new Paragraph({ spacing: { after: 0 }, children: [new TextRun({ text: "ANEXO · RETO EXTRA OPCIONAL", font: FUENTE, size: 18, bold: true, color: NARANJA })] }),
  H1("Comparativa: costes, límites y seguridad"),
  P("Comparo los servicios de backend y datos que he usado para decidir cuál recomendaría a una pequeña empresa como Candor Motos. Datos de la documentación oficial consultada en diciembre de 2026; [[compruébalos antes de entregar]], porque los planes cambian."),
  tabla([
    ["", "Cloudflare Workers + D1", "Render (Free) + Neon (Free)"],
    ["Peticiones / cómputo", "100.000 peticiones al día; 10 ms de CPU por petición", "Render: 750 horas de instancia al mes. Neon: 100 CU-horas al mes por proyecto"],
    ["Almacenamiento", "D1: 5 GB en total (500 MB por base, 10 bases)", "Neon: 1 GB por proyecto (hasta 100 proyectos)"],
    ["Límite diario de datos", "D1: 5 millones de filas leídas y 100.000 escritas al día; al superarlo, las consultas fallan hasta las 00:00 UTC", "Sin límite diario; al agotar la cuota mensual de Neon se suspende el cómputo"],
    ["Inactividad", "No se duerme", "Render se duerme a los 15 min sin tráfico (hasta 1 min en despertar); Neon se suspende a los 5 min"],
    ["Persistencia", "D1 guarda los datos y permite recuperar un punto anterior (Time Travel, 7 días)", "El disco de Render es efímero: los datos tienen que ir en Neon"],
    ["Seguridad", "HTTPS automático; secretos cifrados (ADMIN_TOKEN); binding a D1 sin contraseña", "HTTPS automático; variables de entorno; conexión a Neon cifrada (sslmode=require)"],
    ["Coste al crecer", "Plan de pago desde 5 USD al mes", "Pago por uso (Neon) e instancias de pago (Render)"]
  ], [2100, 3769, 3769], { primeraColumna: true }),
  P(""),
  P("**Mi elección para Candor Motos:** Cloudflare Workers + D1. Un taller recibe decenas de reservas al día, muy lejos de las 100.000 peticiones gratuitas, y la web responde al instante a cualquier hora. Con Render el primer cliente de la mañana podría esperar un minuto. Si en el futuro el taller necesitara informes complejos o una aplicación Python más grande, añadiría Neon como base de datos analítica."),
  P("**Fuentes:** developers.cloudflare.com/workers/platform/limits · developers.cloudflare.com/d1/platform/limits · developers.cloudflare.com/d1/platform/pricing · neon.com/docs/introduction/plans · render.com/docs/free", { run: { size: 17, color: GRIS } })
];

// ---------- Documento ----------
const doc = new Document({
  creator: "David Hernández",
  title: "Cuaderno de aprendizaje · Retos Cloud · Candor Motos",
  styles: {
    default: { document: { run: { font: FUENTE, size: 21 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FUENTE, size: 36, bold: true, color: NOCHE }, paragraph: { spacing: { before: 40, after: 140 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FUENTE, size: 23, bold: true, color: NARANJA }, paragraph: { spacing: { before: 180, after: 70 }, keepNext: true, outlineLevel: 1, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "F2C9AE", space: 2 } } } }
    ]
  },
  numbering: { config: [{ reference: "vinetas", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } } } }] }] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Candor Motos · Cuaderno de aprendizaje · David Hernández", font: FUENTE, size: 16, color: GRIS })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], font: FUENTE, size: 16, color: GRIS })] })] }) },
    children: [...portada, ...resumen, ...fichas.flatMap((f, i) => ficha(f, i === fichas.length - 1)), ...anexo]
  }]
});

Packer.toBuffer(doc).then((buf) => {
  const salida = path.join(RAIZ, "docs", "Cuaderno_de_aprendizaje_Candor_Motos.docx");
  fs.writeFileSync(salida, buf);
  console.log("OK", salida);
});
