# Candor Motos · Digitalización cloud de un taller de motos

Proyecto de **Digitalización (1.º DAM)**: 7 retos que convierten un proceso real de una empresa ficticia en una aplicación cloud que funciona.

> **Empresa:** Candor Motos, un taller de motos y ciclomotores en Rota (Cádiz). *Es una empresa ficticia.*
> **Proceso que se digitaliza:** las citas del taller. Hoy se gestionan por teléfono y en una libreta. Con la aplicación, el cliente reserva hueco online y consulta en qué estado está su moto, y el taller gestiona la agenda desde un panel.

---

## Resultado final

| Pieza | Servicio | URL |
|---|---|---|
| Web corporativa (reto 01) | Cloudflare (archivos estáticos) | https://candor-motos.hernandezmorenodavid04.workers.dev |
| API JSON (reto 03) | Cloudflare Workers | https://candor-motos-api.hernandezmorenodavid04.workers.dev/api/servicios |
| API de citas con BD (reto 04) | Workers + D1 | https://candor-motos-citas.hernandezmorenodavid04.workers.dev/api/citas |
| Base de datos relacional (reto 05) | Neon (PostgreSQL) | *privada: evidencias en el cuaderno* |
| API Python (reto 06) | Render + Neon | https://candor-motos-python.onrender.com/api/salud |
| **Aplicación de citas (reto 07)** | Cloudflare + Workers + D1 (+ Render) | https://candor-motos-reservas.hernandezmorenodavid04.workers.dev |
| Panel del taller (reto 07) | Acceso con token | https://candor-motos-reservas.hernandezmorenodavid04.workers.dev/panel.html |

📄 **Cuaderno de aprendizaje:** [docs/Cuaderno_de_aprendizaje_Candor_Motos.pdf](docs/Cuaderno_de_aprendizaje_Candor_Motos.pdf)

## Arquitectura de la aplicación final

![Arquitectura reto 07](docs/diagramas/reto07.png)

- **Cloudflare Pages** sirve la web (HTML/CSS/JS). No tiene lógica de servidor.
- **Worker API** recibe las peticiones, valida los datos, controla el acceso del taller (token) y habla con la base de datos.
- **D1** guarda los servicios y las citas (SQL, SQLite gestionado).
- **Render + Neon** son la alternativa Python + PostgreSQL. En la app se usan para la calculadora de presupuestos.

## Estructura del proyecto

```
proyecto-cloud/
├── README.md                  ← este archivo
├── GUIA-DESPLIEGUE.md         ← paso a paso de lo que tienes que hacer tú (cuentas, despliegues, capturas)
├── .devcontainer/             ← configuración del entorno de GitHub Codespaces (reto 02)
├── render.yaml                ← descripción del servicio de Render (reto 06)
├── reto01-pages/web/          ← web estática del taller
├── reto02-codespaces/         ← diagnostico.sh + servidor.py
├── reto03-workers/            ← API JSON serverless (sin base de datos)
├── reto04-d1/                 ← API de citas + D1 (schema, seed, consultas)
├── reto05-neon/               ← SQL PostgreSQL: 2 tablas relacionadas + consultas
├── reto06-render/             ← API Flask (presupuestos + lectura de Neon)
├── reto07-app/
│   ├── api/                   ← Worker final + SQL de D1
│   └── web/                   ← web de citas + panel del taller
├── pruebas/                   ← pruebas automáticas (Node, Python y navegador)
└── docs/
    ├── Cuaderno_de_aprendizaje_Candor_Motos.docx   ← las 7 fichas para entregar
    └── diagramas/             ← esquemas de arquitectura (PNG/SVG)
```

## Probar todo en local (sin cuentas cloud)

```bash
# Pruebas de los Workers (retos 03, 04 y 07) con una D1 simulada
node --test pruebas/*.test.mjs

# Pruebas de la API Python (reto 06)
pip install -r reto06-render/requirements.txt
python3 -m unittest pruebas/test_reto06.py -v

# Demo completa de la app (web 8100 + API 8101, token del panel: demo-local)
node pruebas/servidor-local.mjs
```

Estado al entregar el código: **37 pruebas automáticas** (13 de los retos 03 y 04, 13 del reto 07 y 11 de la API Python) y **9 comprobaciones de extremo a extremo con un navegador real**, todas superadas.

## Seguridad

- Ningún archivo del repositorio contiene contraseñas, tokens ni cadenas de conexión.
- El token del panel (`ADMIN_TOKEN`) es un **secreto del Worker**, y la cadena de Neon (`DATABASE_URL`) es una **variable de entorno de Render**. Se configuran en sus paneles, nunca en el código.
- La API pública no devuelve teléfonos, emails ni notas internas. Para consultar una cita hacen falta el localizador **y** la matrícula.
- La web construye el HTML con `textContent` (sin `innerHTML`), para que nadie pueda inyectar código con los datos de un formulario.
- Las cabeceras de seguridad (CSP, nosniff, etc.) están en `_headers`.

## Herramientas y planes

Todo funciona con **planes gratuitos sin tarjeta**: GitHub (Pages y Codespaces), Cloudflare (Pages, Workers y D1), Neon Free y Render Free.
