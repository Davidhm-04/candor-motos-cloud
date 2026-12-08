"""
Prueba de extremo a extremo (E2E) de la app del reto 07 con un navegador real.
Simula a un cliente que pide cita y la consulta, y al taller que la gestiona.

Requisitos: playwright para Python y los servidores locales arrancados:
    node pruebas/servidor-local.mjs          (web 8100 + API 8101)
    python3 reto06-render/app.py             (presupuestos 5000, opcional)
Ejecutar:
    python3 pruebas/e2e_app.py [carpeta_capturas]
"""
import sys
from datetime import date, timedelta
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

WEB = "http://localhost:8100"
CAPTURAS = Path(sys.argv[1] if len(sys.argv) > 1 else "capturas-e2e")
CAPTURAS.mkdir(parents=True, exist_ok=True)


def proximo_miercoles():
    d = date.today() + timedelta(days=1)
    while d.weekday() != 2:
        d += timedelta(days=1)
    return d.isoformat()


with sync_playwright() as p:
    navegador = p.chromium.launch()
    pagina = navegador.new_page(viewport={"width": 1280, "height": 900})
    errores_consola = []
    pagina.on("console", lambda m: m.type == "error" and errores_consola.append(m.text))

    # 1. El catálogo se carga desde la API (D1)
    pagina.goto(WEB)
    expect(pagina.locator("#listaServicios .tarjeta")).to_have_count(7)
    pagina.screenshot(path=CAPTURAS / "01-inicio.png", full_page=True)
    print("✔ Catálogo cargado desde la API: 7 servicios")

    # 2. Pedir cita
    pagina.select_option("#servicio", "C49")
    pagina.fill("#fecha", proximo_miercoles())
    pagina.dispatch_event("#fecha", "change")
    pagina.locator(".franja:not([disabled])").first.click()
    pagina.fill("#cliente", "David Prueba")
    pagina.fill("#telefono", "600 123 456")
    pagina.fill("#modelo", "Rieju RR 50")
    pagina.fill("#matricula", "1111BBB")
    pagina.fill("#descripcion", "No arranca en frío")
    pagina.click("#formCita button[type=submit]")
    codigo = pagina.locator(".confirmacion__codigo").first
    expect(codigo).to_have_text(__import__("re").compile(r"^CM-[A-Z0-9]{5}$"))
    localizador = codigo.inner_text()
    pagina.locator("#reservar").screenshot(path=CAPTURAS / "02-cita-creada.png")
    print(f"✔ Cita creada con localizador {localizador}")

    # 3. Validación: enviar formulario sin hora
    pagina.fill("#fecha", proximo_miercoles())
    pagina.dispatch_event("#fecha", "change")
    pagina.click("#formCita button[type=submit]")
    expect(pagina.locator("#resultadoCita .alerta--error")).to_be_visible()
    print("✔ El formulario avisa si falta la hora")

    # 4. Consultar la cita
    pagina.fill("#codigo", localizador)
    pagina.fill("#matriculaConsulta", "1111 bbb")
    pagina.click("#formConsulta button")
    expect(pagina.locator(".progreso li.actual")).to_have_text("Pendiente de confirmar")
    pagina.locator("#consultar").screenshot(path=CAPTURAS / "03-consulta.png")
    print("✔ Consulta pública: estado pendiente")

    # 5. Presupuesto (API Python), si está arrancada
    if pagina.locator("#presupuesto").is_visible():
        pagina.fill("#cilindrada", "49")
        pagina.select_option("#servicioPresupuesto", "C49")
        pagina.click("#formPresupuesto button")
        expect(pagina.locator("#resultadoPresupuesto .confirmacion__codigo")).to_have_text("36.00 €")
        pagina.locator("#presupuesto").screenshot(path=CAPTURAS / "04-presupuesto.png")
        print("✔ Presupuesto calculado por la API Python: 36.00 €")

    # 6. Panel del taller: token incorrecto y correcto
    pagina.goto(f"{WEB}/panel.html")
    pagina.fill("#token", "token-falso")
    pagina.click("#formLogin button")
    expect(pagina.locator("#avisoLogin .alerta--error")).to_be_visible()
    pagina.fill("#token", "demo-local")
    pagina.click("#formLogin button")
    expect(pagina.locator("#cuerpoTabla tr")).to_have_count(6)
    print("✔ Panel: token falso rechazado, token correcto da acceso (6 citas)")

    # 7. El taller confirma la cita
    pagina.fill("#filtroTexto", localizador)
    pagina.click("#filtros button[type=submit]")
    expect(pagina.locator("#cuerpoTabla tr")).to_have_count(1)
    pagina.select_option("#cuerpoTabla select", "confirmada")
    expect(pagina.locator("#cuerpoTabla select")).to_have_class(__import__("re").compile("estado--confirmada"))
    pagina.click("#limpiar")
    expect(pagina.locator("#cuerpoTabla tr")).to_have_count(6)
    pagina.screenshot(path=CAPTURAS / "05-panel.png", full_page=True)
    print("✔ Panel: estado cambiado a «confirmada»")

    # 8. El cliente ve el cambio
    pagina.goto(f"{WEB}/#consultar")
    pagina.fill("#codigo", localizador)
    pagina.fill("#matriculaConsulta", "1111BBB")
    pagina.click("#formConsulta button")
    expect(pagina.locator(".progreso li.actual")).to_have_text("Confirmada")
    print("✔ El cliente ve su cita confirmada")

    # 9. Móvil
    movil = navegador.new_page(viewport={"width": 390, "height": 844})
    movil.goto(WEB)
    expect(movil.locator("#listaServicios .tarjeta")).to_have_count(7)
    movil.screenshot(path=CAPTURAS / "06-movil.png")

    # El 401 del token falso (paso 6) es esperado: el navegador siempre lo anota en consola
    inesperados = [e for e in errores_consola if "status of 401" not in e]
    assert not inesperados, f"Errores en la consola: {inesperados}"
    print("✔ Sin errores en la consola del navegador")
    navegador.close()

print(f"\nTODAS LAS PRUEBAS E2E SUPERADAS · capturas en {CAPTURAS}/")
