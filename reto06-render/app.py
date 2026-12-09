"""
Reto 06 · API Python (Flask) de Candor Motos, desplegada en Render.

Es la «otra» forma de hacer backend: en vez de una función serverless
(Workers), aquí hay un servidor Python que Render mantiene encendido
y que se conecta a la base de datos PostgreSQL de Neon (reto 05).

Rutas:
    GET  /                      -> índice de la API
    GET  /api/salud             -> estado del servicio y de la conexión a Neon
    GET  /api/servicios         -> catálogo de servicios
    POST /api/presupuesto       -> calcula un presupuesto orientativo
    GET  /api/agenda            -> próximas citas (lee de Neon)
    GET  /api/clientes/resumen  -> citas e importe por cliente (lee de Neon)

La cadena de conexión a Neon NO está en el código: Render la pasa en la
variable de entorno DATABASE_URL (configurada en su panel).
"""

import os
from datetime import datetime, timezone

from flask import Flask, jsonify, request

VERSION = "1.1.0"  # <- súbela a 1.1.0 en el redespliegue (evidencia de actualización)

app = Flask(__name__)
app.json.ensure_ascii = False  # tildes y eñes legibles en el JSON
app.json.sort_keys = False

SERVICIOS = {
    "REV": {"nombre": "Revisión y mantenimiento", "precio_base": 45.0},
    "ACE": {"nombre": "Cambio de aceite y filtros", "precio_base": 30.0},
    "FRE": {"nombre": "Frenos", "precio_base": 35.0},
    "NEU": {"nombre": "Neumáticos", "precio_base": 25.0},
    "ITV": {"nombre": "Pre-ITV", "precio_base": 20.0},
    "C49": {"nombre": "Ciclomotores 49 cc", "precio_base": 40.0},
}

# Las motos grandes llevan más trabajo: el precio se multiplica por este factor
TRAMOS_CILINDRADA = [(50, 0.9), (125, 1.0), (500, 1.2), (10_000, 1.4)]
RECARGO_URGENTE = 0.15


# ------------------------------------------------------------------
# Base de datos (Neon). Se importa psycopg solo si hay DATABASE_URL,
# así la API arranca también sin base de datos (útil en local).
# ------------------------------------------------------------------
def consultar(sql, parametros=()):
    url = os.environ.get("DATABASE_URL")
    if not url:
        raise RuntimeError("DATABASE_URL no está configurada")
    import psycopg
    from psycopg.rows import dict_row

    with psycopg.connect(url, row_factory=dict_row, connect_timeout=10) as conexion:
        with conexion.cursor() as cursor:
            cursor.execute(sql, parametros)
            return cursor.fetchall()


def a_json(filas):
    """Convierte fechas y decimales de PostgreSQL a tipos que entiende JSON."""
    limpias = []
    for fila in filas:
        nueva = {}
        for clave, valor in fila.items():
            if hasattr(valor, "isoformat"):
                valor = valor.isoformat()
            elif valor.__class__.__name__ == "Decimal":
                valor = float(valor)
            nueva[clave] = valor
        limpias.append(nueva)
    return limpias


# ------------------------------------------------------------------
# Lógica de negocio
# ------------------------------------------------------------------
def calcular_presupuesto(servicio, cilindrada, urgente=False):
    base = SERVICIOS[servicio]["precio_base"]
    factor = next(f for limite, f in TRAMOS_CILINDRADA if cilindrada <= limite)
    mano_obra = base * factor
    recargo = mano_obra * RECARGO_URGENTE if urgente else 0.0
    total = round(mano_obra + recargo, 2)
    return {
        "servicio": servicio,
        "nombre": SERVICIOS[servicio]["nombre"],
        "cilindrada_cc": cilindrada,
        "precio_base": base,
        "factor_cilindrada": factor,
        "recargo_urgente": round(recargo, 2),
        "total_estimado": total,
        "iva": "incluido",
        "nota": "Precio orientativo de mano de obra. Las piezas se presupuestan aparte.",
    }


# ------------------------------------------------------------------
# Rutas
# ------------------------------------------------------------------
@app.after_request
def cabeceras_cors(respuesta):
    # Permite que la web (otro dominio) llame a esta API desde el navegador
    respuesta.headers["Access-Control-Allow-Origin"] = "*"
    respuesta.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    respuesta.headers["Access-Control-Allow-Headers"] = "Content-Type"
    return respuesta


@app.get("/")
def indice():
    return jsonify(
        api="Candor Motos · API Python (Render)",
        version=VERSION,
        rutas=["/api/salud", "/api/servicios", "POST /api/presupuesto", "/api/agenda", "/api/clientes/resumen"],
    )


@app.get("/api/salud")
def salud():
    estado_bd = "sin configurar"
    if os.environ.get("DATABASE_URL"):
        try:
            consultar("SELECT 1 AS ok")
            estado_bd = "conectada"
        except Exception as error:  # noqa: BLE001
            app.logger.error("Fallo al conectar con Neon: %s", error)
            estado_bd = "error de conexión"
    return jsonify(
        estado="ok",
        version=VERSION,
        base_de_datos=estado_bd,
        hora_servidor_utc=datetime.now(timezone.utc).isoformat(timespec="seconds"),
        instancia=os.environ.get("RENDER_INSTANCE_ID", "local"),
    )


@app.get("/api/servicios")
def servicios():
    lista = [{"codigo": c, **d} for c, d in SERVICIOS.items()]
    return jsonify(total=len(lista), servicios=lista)


@app.route("/api/presupuesto", methods=["POST", "OPTIONS"])
def presupuesto():
    if request.method == "OPTIONS":
        return "", 204
    datos = request.get_json(silent=True)
    if not isinstance(datos, dict):
        return jsonify(error="Envía un JSON con servicio y cilindrada"), 400

    errores = []
    servicio = str(datos.get("servicio", "")).upper()
    if servicio not in SERVICIOS:
        errores.append(f"servicio: uno de {', '.join(SERVICIOS)}")
    try:
        cilindrada = int(datos.get("cilindrada"))
        if not 49 <= cilindrada <= 2500:
            raise ValueError
    except (TypeError, ValueError):
        errores.append("cilindrada: número entero entre 49 y 2500")
    if errores:
        return jsonify(error="Datos no válidos", detalles=errores), 400

    return jsonify(calcular_presupuesto(servicio, cilindrada, bool(datos.get("urgente", False))))


@app.get("/api/agenda")
def agenda():
    try:
        filas = consultar(
            """
            SELECT c.id, cl.nombre AS cliente, c.matricula, c.modelo, c.servicio,
                   c.fecha_hora, c.estado
            FROM citas c
            JOIN clientes cl ON cl.id = c.cliente_id
            WHERE c.estado NOT IN ('entregada', 'cancelada')
            ORDER BY c.fecha_hora
            """
        )
    except Exception as error:  # noqa: BLE001
        app.logger.error("Error leyendo la agenda: %s", error)
        return jsonify(error="Base de datos no disponible"), 503
    return jsonify(total=len(filas), citas=a_json(filas))


@app.get("/api/clientes/resumen")
def resumen_clientes():
    try:
        filas = consultar(
            """
            SELECT cl.nombre, COUNT(c.id) AS num_citas,
                   COALESCE(SUM(c.importe), 0) AS total_facturado
            FROM clientes cl
            LEFT JOIN citas c ON c.cliente_id = cl.id
            GROUP BY cl.id, cl.nombre
            ORDER BY total_facturado DESC
            """
        )
    except Exception as error:  # noqa: BLE001
        app.logger.error("Error leyendo clientes: %s", error)
        return jsonify(error="Base de datos no disponible"), 503
    return jsonify(clientes=a_json(filas))


@app.errorhandler(404)
def no_encontrado(_):
    return jsonify(error="Ruta no encontrada", ruta=request.path), 404


@app.errorhandler(405)
def metodo_no_permitido(_):
    return jsonify(error="Método no permitido"), 405


if __name__ == "__main__":
    # Solo para pruebas en local. En Render se arranca con gunicorn.
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=False)
