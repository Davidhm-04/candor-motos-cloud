"""
Reto 02 · Servidor web mínimo para ejecutar dentro de GitHub Codespaces.

Sirve la web del reto 01 y añade una ruta /estado que dice
en qué máquina se está ejecutando. Así se demuestra que la web
sale del entorno remoto y no de tu ordenador.

Uso (desde la raíz del proyecto):
    python3 reto02-codespaces/servidor.py
Después abre el puerto 8080 en la pestaña «Puertos» de Codespaces.
Para pararlo: Ctrl + C
"""

import json
import os
import platform
import socket
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PUERTO = int(os.environ.get("PORT", 8080))
CARPETA_WEB = Path(__file__).resolve().parent.parent / "reto01-pages" / "web"
INICIO = datetime.now(timezone.utc)


class Manejador(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.rstrip("/") == "/estado":
            datos = {
                "servicio": "Candor Motos · servidor de pruebas",
                "maquina": socket.gethostname(),
                "sistema": f"{platform.system()} {platform.release()}",
                "python": platform.python_version(),
                "codespaces": os.environ.get("CODESPACES") == "true",
                "nombre_codespace": os.environ.get("CODESPACE_NAME"),
                "arrancado_utc": INICIO.isoformat(timespec="seconds"),
                "hora_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            }
            cuerpo = json.dumps(datos, ensure_ascii=False, indent=2).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(cuerpo)))
            self.end_headers()
            self.wfile.write(cuerpo)
            return
        super().do_GET()

    def log_message(self, formato, *args):
        # Log con hora: útil para las capturas de terminal
        print(f"[{datetime.now():%H:%M:%S}] {self.address_string()} {formato % args}")


def main():
    if not CARPETA_WEB.exists():
        raise SystemExit(f"No encuentro la web en {CARPETA_WEB}")
    servidor = ThreadingHTTPServer(("0.0.0.0", PUERTO), partial(Manejador, directory=str(CARPETA_WEB)))
    print(f"Sirviendo {CARPETA_WEB} en el puerto {PUERTO}")
    print(f"Prueba: http://localhost:{PUERTO}/  y  http://localhost:{PUERTO}/estado")
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor detenido.")


if __name__ == "__main__":
    main()
