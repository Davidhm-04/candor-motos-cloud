"""
Genera los esquemas de arquitectura (SVG + PNG) de cada reto.
Uso:  python3 docs/diagramas/generar_diagramas.py
Necesita rsvg-convert para el PNG (si no está, deja solo el SVG).
"""
import shutil
import subprocess
from pathlib import Path
from xml.sax.saxutils import escape

CARPETA = Path(__file__).resolve().parent

COLORES = {
    "usuario": ("#eef2f7", "#0f1b2d"),
    "cloudflare": ("#fff1e8", "#f26b1d"),
    "github": ("#eef0f3", "#24292f"),
    "datos": ("#e8f1fd", "#1c4f96"),
    "python": ("#e7f6ee", "#17703d"),
    "neutro": ("#ffffff", "#5b6675"),
}


def caja(x, y, w, h, titulo, subtitulo, tipo):
    fondo, borde = COLORES[tipo]
    lineas = subtitulo.split("\n") if subtitulo else []
    alto_texto = 22 + 18 * len(lineas)
    y0 = y + (h - alto_texto) / 2 + 16
    sub = "".join(
        f'<text x="{x + w / 2}" y="{y0 + 22 + 18 * i}" font-size="13" fill="#5b6675" text-anchor="middle">{escape(l)}</text>'
        for i, l in enumerate(lineas)
    )
    return (
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14" fill="{fondo}" stroke="{borde}" stroke-width="2.5"/>'
        f'<text x="{x + w / 2}" y="{y0}" font-size="16" font-weight="700" fill="#0f1b2d" text-anchor="middle">{escape(titulo)}</text>'
        + sub
    )


def flecha(x1, y1, x2, y2, texto="", doble=False, dy_texto=-10, dx_texto=0, ancla="middle"):
    marcador = ' marker-start="url(#punta-inicio)"' if doble else ""
    etiqueta = ""
    if texto:
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        etiqueta = (
            f'<text x="{mx + dx_texto}" y="{my + dy_texto}" font-size="12.5" font-weight="600" fill="#d2550c" text-anchor="{ancla}">{escape(texto)}</text>'
        )
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#0f1b2d" stroke-width="2.2" marker-end="url(#punta)"{marcador}/>' + etiqueta


def svg(ancho, alto, titulo, elementos):
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{ancho}" height="{alto}" viewBox="0 0 {ancho} {alto}" font-family="Helvetica, Arial, sans-serif">
<defs>
  <marker id="punta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#0f1b2d"/></marker>
  <marker id="punta-inicio" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M10,0 L0,5 L10,10 z" fill="#0f1b2d"/></marker>
</defs>
<rect width="100%" height="100%" fill="#ffffff"/>
<text x="24" y="34" font-size="18" font-weight="800" fill="#0f1b2d">{escape(titulo)}</text>
{''.join(elementos)}
</svg>"""


W, H = 200, 96  # tamaño estándar de caja

DIAGRAMAS = {
    "reto01": svg(900, 220, "Reto 01 · Web estática publicada", [
        caja(30, 80, W, H, "Mi equipo", "index.html · CSS · JS\nimágenes SVG", "usuario"),
        flecha(230, 128, 350, 128, "despliegue"),
        caja(350, 80, W, H, "Cloudflare Pages", "CDN global + HTTPS\n(o GitHub Pages)", "cloudflare"),
        flecha(550, 128, 670, 128, "HTTPS", doble=True),
        caja(670, 80, W, H, "Cliente", "navegador / móvil", "usuario"),
    ]),
    "reto02": svg(900, 220, "Reto 02 · Ordenador en la nube (Codespaces)", [
        caja(30, 80, W, H, "Mi navegador", "VS Code web\n(solo pantalla)", "usuario"),
        flecha(230, 128, 350, 128, "conexión remota", doble=True),
        caja(350, 80, W, H, "GitHub Codespaces", "Linux remoto\nPython · Node · terminal", "github"),
        flecha(550, 128, 670, 128, "puerto 8080", doble=True),
        caja(670, 80, W, H, "servidor.py", "sirve la web y\n/estado (JSON)", "python"),
    ]),
    "reto03": svg(900, 220, "Reto 03 · API serverless", [
        caja(30, 80, W, H, "Cliente", "navegador · curl\nweb de la empresa", "usuario"),
        flecha(230, 116, 350, 116, "GET /api/servicios"),
        flecha(350, 142, 230, 142, "JSON", dy_texto=20),
        caja(350, 80, W, H, "Cloudflare Worker", "src/index.js\nlógica + horario", "cloudflare"),
        caja(670, 80, W, H, "Red de Cloudflare", "se ejecuta en el\ncentro de datos más cercano", "neutro"),
        flecha(550, 128, 670, 128, "despliegue global"),
    ]),
    "reto04": svg(900, 220, "Reto 04 · API con datos persistentes", [
        caja(30, 80, W, H, "Cliente", "GET y POST\n/api/citas", "usuario"),
        flecha(230, 116, 350, 116, "petición HTTP"),
        flecha(350, 142, 230, 142, "JSON", dy_texto=20),
        caja(350, 80, W, H, "Worker", "valida datos\ny lanza SQL", "cloudflare"),
        flecha(550, 116, 670, 116, "SQL (binding DB)"),
        flecha(670, 142, 550, 142, "filas", dy_texto=20),
        caja(670, 80, W, H, "Cloudflare D1", "SQLite gestionado\ntabla citas", "datos"),
    ]),
    "reto05": svg(900, 240, "Reto 05 · PostgreSQL gestionado (Neon)", [
        caja(30, 90, W, H, "SQL Editor / psql", "scripts 01, 02, 03\n(consultas)", "usuario"),
        flecha(230, 138, 350, 138, "SQL sobre TLS", doble=True),
        caja(350, 70, 500, 140, "", "", "datos"),
        '<text x="600" y="96" font-size="16" font-weight="700" fill="#0f1b2d" text-anchor="middle">Neon · PostgreSQL 16+</text>',
        caja(390, 110, 170, 80, "clientes", "id · nombre · teléfono", "neutro"),
        flecha(560, 150, 650, 150, "1 ─< N"),
        caja(650, 110, 170, 80, "citas", "cliente_id (FK)\nservicio · importe", "neutro"),
    ]),
    "reto06": svg(900, 300, "Reto 06 · Backend Python en Render", [
        caja(30, 80, W, H, "Cliente", "POST /api/presupuesto\nGET /api/agenda", "usuario"),
        flecha(230, 116, 350, 116, "HTTPS"),
        flecha(350, 142, 230, 142, "JSON", dy_texto=20),
        caja(350, 80, W, H, "Render", "Flask + gunicorn\nVariable DATABASE_URL", "python"),
        flecha(550, 128, 670, 128, "SQL (psycopg)", doble=True),
        caja(670, 80, W, H, "Neon", "PostgreSQL\n(reto 05)", "datos"),
        caja(350, 200, W, 76, "GitHub", "código fuente", "github"),
        flecha(450, 200, 450, 176, ""),
        '<text x="462" y="194" font-size="12.5" font-weight="600" fill="#d2550c">build y deploy automático</text>',
    ]),
    "reto07": svg(900, 400, "Reto 07 · Aplicación «Citas Candor Motos»", [
        caja(30, 150, W, 110, "Navegador", "cliente: pide y consulta\ntaller: panel con token", "usuario"),
        flecha(230, 175, 350, 95, "carga la web", dx_texto=-8, dy_texto=-4, ancla="end"),
        caja(350, 50, W, 90, "Cloudflare Pages", "index.html · panel.html\nHTML/CSS/JS", "cloudflare"),
        flecha(230, 205, 350, 205, "fetch /api/citas", doble=True),
        caja(350, 160, W, 90, "Worker API", "validación · CORS\nAuthorization Bearer", "cloudflare"),
        flecha(550, 205, 670, 205, "SQL", doble=True),
        caja(670, 160, W, 90, "Cloudflare D1", "servicios ─< citas", "datos"),
        flecha(230, 240, 350, 315, "presupuesto", dx_texto=-8, dy_texto=14, ancla="end"),
        caja(350, 280, W, 90, "Render (Python)", "POST /api/presupuesto", "python"),
        flecha(550, 325, 670, 325, "", doble=True),
        caja(670, 280, W, 90, "Neon", "PostgreSQL", "datos"),
    ]),
}


def main():
    hay_rsvg = shutil.which("rsvg-convert")
    for nombre, contenido in DIAGRAMAS.items():
        ruta_svg = CARPETA / f"{nombre}.svg"
        ruta_svg.write_text(contenido, encoding="utf-8")
        if hay_rsvg:
            subprocess.run(["rsvg-convert", "-z", "2", "-o", str(CARPETA / f"{nombre}.png"), str(ruta_svg)], check=True)
        print("✔", ruta_svg.name)


if __name__ == "__main__":
    main()
