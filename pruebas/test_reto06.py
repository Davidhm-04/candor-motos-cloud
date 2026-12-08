"""Pruebas automáticas de la API Flask del reto 06.
Ejecutar desde la raíz:  python3 -m unittest pruebas/test_reto06.py -v
No necesita base de datos: las rutas de Neon se prueban con un sustituto.
"""
import os
import sys
import unittest
from decimal import Decimal
from datetime import datetime
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "reto06-render"))
os.environ.pop("DATABASE_URL", None)
import app as api  # noqa: E402


class PruebasAPI(unittest.TestCase):
    def setUp(self):
        self.cliente = api.app.test_client()

    def test_indice(self):
        r = self.cliente.get("/")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.get_json()["version"], api.VERSION)

    def test_salud_sin_base_de_datos(self):
        datos = self.cliente.get("/api/salud").get_json()
        self.assertEqual(datos["estado"], "ok")
        self.assertEqual(datos["base_de_datos"], "sin configurar")

    def test_servicios(self):
        self.assertEqual(self.cliente.get("/api/servicios").get_json()["total"], 6)

    def test_presupuesto_ciclomotor(self):
        r = self.cliente.post("/api/presupuesto", json={"servicio": "c49", "cilindrada": 49})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.get_json()["total_estimado"], 36.0)  # 40 * 0.9

    def test_presupuesto_urgente_moto_grande(self):
        r = self.cliente.post("/api/presupuesto", json={"servicio": "FRE", "cilindrada": 689, "urgente": True})
        self.assertEqual(r.get_json()["total_estimado"], 56.35)  # 35 * 1.4 * 1.15

    def test_presupuesto_invalido(self):
        r = self.cliente.post("/api/presupuesto", json={"servicio": "XXX", "cilindrada": "mucha"})
        self.assertEqual(r.status_code, 400)
        self.assertEqual(len(r.get_json()["detalles"]), 2)

    def test_presupuesto_sin_json(self):
        self.assertEqual(self.cliente.post("/api/presupuesto", data="hola").status_code, 400)

    def test_agenda_sin_bd_da_503(self):
        self.assertEqual(self.cliente.get("/api/agenda").status_code, 503)

    def test_agenda_con_bd_simulada(self):
        filas = [{"id": 3, "cliente": "Lucía Márquez", "matricula": "1234KLM", "modelo": "Honda PCX 125",
                  "servicio": "REV", "fecha_hora": datetime(2026, 12, 9, 9, 0), "estado": "confirmada"}]
        with mock.patch.object(api, "consultar", return_value=filas):
            datos = self.cliente.get("/api/agenda").get_json()
        self.assertEqual(datos["total"], 1)
        self.assertEqual(datos["citas"][0]["fecha_hora"], "2026-12-09T09:00:00")

    def test_resumen_convierte_decimales(self):
        filas = [{"nombre": "Lucía Márquez", "num_citas": 3, "total_facturado": Decimal("231.90")}]
        with mock.patch.object(api, "consultar", return_value=filas):
            datos = self.cliente.get("/api/clientes/resumen").get_json()
        self.assertEqual(datos["clientes"][0]["total_facturado"], 231.9)

    def test_cors_y_404(self):
        r = self.cliente.get("/no-existe")
        self.assertEqual(r.status_code, 404)
        self.assertEqual(r.headers["Access-Control-Allow-Origin"], "*")


if __name__ == "__main__":
    unittest.main()
