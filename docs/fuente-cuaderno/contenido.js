// Contenido del cuaderno de aprendizaje.
// Marcado en línea: **negrita**, `código`, [[resaltado amarillo = completar/confirmar]]
module.exports = {
  fichas: [
    {
      num: "01", titulo: "Tu web ya está en internet", servicio: "Cloudflare Pages", diagrama: "reto01.png",
      objetivo: [
        "Candor Motos solo se da a conocer por el boca a boca y no tiene presencia en internet. El objetivo es publicar una web corporativa (servicios, precios orientativos, horario y contacto) que cualquier cliente pueda abrir desde el móvil con una URL pública y HTTPS.",
        "Al final tiene que funcionar: la URL pública, el indicador «Abierto/Cerrado» calculado con la hora de España y un segundo despliegue con un cambio visible."
      ],
      arquitectura: [
        "**Mi equipo**: la carpeta `reto01-pages/web` (HTML, CSS, JS y SVG).",
        "**Cloudflare Pages**: recibe los archivos y los distribuye por su CDN con HTTPS automático.",
        "**Cliente**: el navegador descarga los archivos y el JavaScript calcula si el taller está abierto."
      ],
      decisiones: {
        eleccion: "Cloudflare Pages con subida directa, porque la web es solo HTML/CSS/JS y no necesita backend. Además es la misma plataforma que usaré para Workers y D1.",
        descarte: "GitHub Pages como plataforma principal. Es igual de válida para una web estática, pero no aplica el archivo `_headers` de cabeceras de seguridad (la dejo como despliegue alternativo).",
        ventaja: "Despliegue en segundos, HTTPS y CDN incluidos, y las peticiones a archivos estáticos no consumen cuota.",
        limite: "Pages por sí solo no guarda datos ni ejecuta lógica en el servidor: para reservar citas hará falta una API (retos 03 y 04)."
      },
      hice: [
        "Diseñé una web responsive con identidad propia (logo SVG, paleta azul noche y naranja) sin librerías externas.",
        "Programé en `js/main.js` el indicador de horario con `Intl.DateTimeFormat` y la zona `Europe/Madrid`.",
        "Añadí `_headers` (cabeceras de seguridad), `404.html` y `robots.txt`.",
        "Desplegué en Pages: [[URL: https://________.pages.dev]]",
        "Cambié el aviso superior y la versión (1.0 → 1.1) y volví a desplegar."
      ],
      pruebas: [
        ["Abrir la URL en el móvil y en el ordenador", "Carga con candado HTTPS y diseño adaptado", "[[Correcto en los dos]]", "r01-antes.png"],
        ["Abrir la web un viernes a las 15:00", "«Cerrado ahora» (descanso de mediodía)", "[[Correcto]]", "r01-antes.png"],
        ["Segundo despliegue con el aviso de invierno y la versión 1.1", "Aparece el cambio tras recargar", "[[Correcto tras ⌘⇧R]]", "r01-despues.png · r01-deployments.png"]
      ],
      incidencia: {
        problema: "[[Tras el segundo despliegue seguía viendo la versión 1.0.]]",
        deteccion: "[[El panel de Pages mostraba el despliegue nuevo como «Success», pero el pie de la web seguía diciendo 1.0.]]",
        solucion: "[[Era la caché del navegador. Recargué forzando con ⌘ + ⇧ + R (o en incógnito) y apareció la 1.1. Sustituye esta incidencia por la tuya si te pasó otra.]]"
      },
      ia: {
        prompt: "«Diseña la web de un taller de motos ficticio de Rota con HTML/CSS/JS sin librerías, adaptada al móvil, que muestre si el taller está abierto según la hora de España.»",
        verifique: "que la web carga en móvil y ordenador, que el horario coincide con la tabla y que HTTPS está activo.",
        aprendi: ["Desplegar es copiar los archivos a un servidor público y ponerlos en marcha; cada despliegue queda registrado y se puede volver a uno anterior.", "La hora del navegador puede ser distinta de la del negocio: por eso fijo la zona `Europe/Madrid`."]
      },
      proximo: "Conectar el proyecto de Pages al repositorio de GitHub para que cada cambio se despliegue solo, y añadir un dominio propio."
    },
    {
      num: "02", titulo: "Un ordenador que vive en la nube", servicio: "GitHub Codespaces", diagrama: "reto02.png",
      objetivo: [
        "El taller necesita que cualquier persona del equipo pueda trabajar en la web desde cualquier ordenador sin instalar nada. El objetivo es abrir un entorno Linux remoto, ejecutar comandos, servir la web desde él y detenerlo al terminar.",
        "Al final tienen que funcionar: el entorno remoto con Python y Node, la web servida por el puerto 8080 y el entorno detenido."
      ],
      arquitectura: [
        "**Mi navegador**: solo muestra el editor y el terminal; no ejecuta el código.",
        "**Codespace**: una máquina virtual Linux en la nube de GitHub, configurada por `.devcontainer/devcontainer.json`.",
        "**servidor.py**: sirve la web del reto 01 y la ruta `/estado`, que demuestra en qué máquina se ejecuta."
      ],
      decisiones: {
        eleccion: "Codespaces con un `devcontainer.json` propio (imagen Python 3.12 + Node 22 + wrangler), para que el entorno sea idéntico cada vez.",
        descarte: "Instalar todo en mi Mac: funciona, pero cada compañero tendría versiones distintas («en mi equipo sí funciona»).",
        ventaja: "Un entorno reproducible en 2-3 minutos, accesible desde cualquier navegador.",
        limite: "Consume una cuota mensual de horas y almacenamiento: hay que pararlo (y borrarlo al acabar) para no gastarla."
      },
      hice: [
        "Escribí `.devcontainer/devcontainer.json` con lenguajes, puertos (8080, 8787, 5000) y extensiones.",
        "Creé el Codespace desde el repositorio [[URL del repo: https://github.com/________/candor-motos-cloud]].",
        "Ejecuté `bash reto02-codespaces/diagnostico.sh` en el Codespace y en mi Mac para compararlos.",
        "Arranqué `python3 reto02-codespaces/servidor.py` y abrí el puerto 8080 reenviado (`*.app.github.dev`).",
        "Paré el servidor con Ctrl + C y detuve el Codespace desde github.com/codespaces."
      ],
      pruebas: [
        ["Ejecutar diagnostico.sh en los dos equipos", "Sistemas, CPU e IP distintos", "[[Mac: macOS/arm64 · Codespace: Ubuntu/x86_64]]", "r02-diagnostico-*.png"],
        ["Abrir el puerto 8080 y la ruta /estado", "La web carga y /estado devuelve \"codespaces\": true", "[[Correcto]]", "r02-web-desde-codespace.png · r02-estado.png"],
        ["Detener el Codespace y abrir la URL del puerto", "La URL deja de responder", "[[Correcto]]", "r02-detenido.png"]
      ],
      diferencias: "**Diferencias entre mi PC y el entorno remoto:** [[mi Mac usa macOS con chip Apple (arm64); el Codespace usa Ubuntu Linux (x86_64), 2 núcleos, otra RAM, otro nombre de máquina y otra IP pública (la de un centro de datos)]]. La web que veo en el navegador sale de la máquina remota, no de mi ordenador.",
      incidencia: {
        problema: "[[La URL del puerto 8080 pedía iniciar sesión en GitHub cuando la abría en otro navegador.]]",
        deteccion: "[[Al compartir el enlace con un compañero le aparecía una pantalla de login de GitHub.]]",
        solucion: "[[Los puertos son privados por defecto. Para la demo lo cambié a Public en la pestaña PORTS (botón derecho → Port Visibility) y después lo volví a poner en Private. Sustituye esta incidencia por la tuya si te pasó otra.]]"
      },
      ia: {
        prompt: "«Escribe un script bash que muestre sistema operativo, CPU, RAM, disco, IP pública y si se está ejecutando en GitHub Codespaces, compatible con Linux y macOS.»",
        verifique: "que el script funciona en los dos sistemas (en macOS no existen `free` ni `nproc` y el script lo resuelve) y que `/estado` cambia según la máquina.",
        aprendi: ["Un entorno de desarrollo también se puede describir como código (`devcontainer.json`).", "El reenvío de puertos permite ver en mi navegador un servidor que se ejecuta en otra máquina."]
      },
      proximo: "Configurar el secreto `CLOUDFLARE_API_TOKEN` en Codespaces para desplegar Workers con wrangler desde el propio entorno remoto."
    },
    {
      num: "03", titulo: "Una API sin administrar servidores", servicio: "Cloudflare Workers", diagrama: "reto03.png",
      objetivo: [
        "La web y, en el futuro, una app móvil necesitan consultar el catálogo de servicios y saber si el taller está abierto. El objetivo es crear un backend serverless que responda en JSON por HTTP.",
        "Al final tienen que funcionar: una URL pública con 4 endpoints JSON y una modificación de la respuesta desplegada."
      ],
      arquitectura: [
        "**Cliente** (navegador o `curl`): hace peticiones GET.",
        "**Worker** (`src/index.js`): enruta la URL, construye la respuesta y calcula el horario en el servidor.",
        "**Red de Cloudflare**: ejecuta el Worker en el centro de datos más cercano al cliente."
      ],
      decisiones: {
        eleccion: "Cloudflare Workers, porque una API pequeña no justifica mantener un servidor encendido y el plan gratuito da 100.000 peticiones al día.",
        descarte: "Un servidor Express en un VPS: habría que administrar el sistema operativo, las actualizaciones y el HTTPS.",
        ventaja: "Sin servidor que mantener, despliegue global en segundos y sin arranques lentos.",
        limite: "10 ms de CPU por petición en el plan gratuito, y los datos están escritos en el código: para guardar información hace falta una base de datos (reto 04)."
      },
      hice: [
        "Programé el Worker con 4 rutas: `/api/taller`, `/api/servicios`, `/api/servicios/:codigo` y `/api/abierto`.",
        "Añadí cabeceras CORS y respuestas de error 404 y 405 en JSON.",
        "Desplegué: [[URL: https://candor-motos-api.________.workers.dev]]",
        "Modifiqué la respuesta (versión 1.1.0 y campo `whatsapp`) y volví a desplegar.",
        "Verifiqué el código con 6 pruebas automáticas (`node --test`)."
      ],
      pruebas: [
        ["GET /api/servicios", "JSON con 6 servicios y código 200", "[[Correcto]]", "r03-servicios.png"],
        ["GET /api/servicios/XYZ", "Error 404 en JSON", "[[Correcto]]", "captura del navegador"],
        ["GET /api/abierto un sábado a las 12:00", "\"abierto\": true", "[[Correcto]]", "r03-abierto.png"],
        ["Desplegar con VERSION 1.1.0", "/api/taller muestra 1.1.0 y el campo whatsapp", "[[Correcto]]", "r03-modificado.png"]
      ],
      backend: "**Qué hace el backend:** recibe la petición HTTP, mira la ruta y el método, busca los datos y responde con JSON. La lógica del horario se ejecuta en el servidor con la hora de España, así cualquier cliente (web, app o `curl`) obtiene la misma respuesta aunque su reloj esté mal.",
      incidencia: {
        problema: "La respuesta a la petición OPTIONS (pre-vuelo CORS) fallaba con el error «Response with null body status cannot have body».",
        deteccion: "Al revisar el código antes de desplegar vi que la ruta OPTIONS devolvía `json({}, 204)`, es decir, un cuerpo `{}` con código 204.",
        solucion: "El código 204 significa «sin contenido» y no admite cuerpo. Lo cambié por `new Response(null, { status: 204 })` con las cabeceras CORS y añadí una prueba automática que lo comprueba."
      },
      ia: {
        prompt: "«Crea un Cloudflare Worker en JavaScript (módulos ES) que devuelva en JSON los servicios de un taller de motos y calcule si está abierto según la hora de Madrid, con CORS y errores 404/405.»",
        verifique: "cada endpoint en el navegador y con `curl`, los códigos de estado y el horario en varios momentos del día.",
        aprendi: ["Una API REST es un conjunto de URL que responden con datos (JSON) según el método HTTP.", "Los códigos de estado (200, 204, 404, 405) forman parte de la respuesta y tienen reglas propias."]
      },
      proximo: "Añadir caché de 5 minutos a `/api/servicios`, que casi nunca cambia, para ahorrar peticiones."
    },
    {
      num: "04", titulo: "Los datos no pueden desaparecer", servicio: "Cloudflare D1", diagrama: "reto04.png",
      objetivo: [
        "Las citas del taller no pueden estar escritas en el código: hay que poder crearlas, consultarlas y que sigan ahí mañana. El objetivo es guardar las citas en una base de datos SQL y que la API la consulte.",
        "Al final tienen que funcionar: la tabla `citas` con datos, la API que lee y crea citas, y la persistencia demostrada tras un redespliegue."
      ],
      arquitectura: [
        "**Cliente**: GET para leer y POST para crear citas.",
        "**Worker**: valida los datos y ejecuta las consultas SQL con parámetros (`?`).",
        "**D1**: base de datos SQLite gestionada, conectada al Worker con el binding `DB` (`env.DB`)."
      ],
      decisiones: {
        eleccion: "D1, porque se integra con Workers sin cadenas de conexión ni contraseñas (binding) y usa SQL estándar.",
        descarte: "Workers KV: es clave-valor y no permite consultas como «citas pendientes» o un `GROUP BY` por estado.",
        ventaja: "SQL real sin administrar un servidor de base de datos, y 5 GB gratis.",
        limite: "En el plan gratuito hay límites diarios de filas leídas y escritas: si se superan, las consultas fallan hasta las 00:00 UTC."
      },
      hice: [
        "Diseñé la tabla `citas` con restricciones `CHECK` (servicios y estados válidos) y un índice por fecha (`sql/schema.sql`).",
        "Inserté 5 citas de ejemplo (`sql/seed.sql`) y ejecuté las consultas de `sql/consultas.sql`.",
        "Programé `GET /api/citas` (con filtro `?estado=`), `GET /api/citas/:id`, `POST /api/citas` y `GET /api/resumen`.",
        "Validé los datos de entrada y oculté el teléfono en las respuestas públicas.",
        "Desplegué: [[URL: https://candor-motos-citas.________.workers.dev]]"
      ],
      pruebas: [
        ["SELECT … GROUP BY estado en la consola de D1", "Recuento por estado (5 filas en total)", "[[Correcto]]", "r04-group-by.png"],
        ["POST /api/citas con la matrícula 0000TST", "Código 201 y el id de la cita nueva", "[[Correcto, id 6]]", "r04-post.png"],
        ["Redesplegar el Worker y hacer GET /api/citas", "La cita 0000TST sigue apareciendo", "[[Correcto: los datos persisten]]", "r04-persistencia.png"],
        ["POST con un teléfono y una fecha no válidos", "Código 400 con la lista de errores", "[[Correcto]]", "captura de curl"]
      ],
      incidencia: {
        problema: "[[La API devolvía error 500 nada más desplegarla.]]",
        deteccion: "[[En los logs del Worker (pestaña Logs) aparecía: Cannot read properties of undefined (reading 'prepare').]]",
        solucion: "[[No había creado el binding: `env.DB` no existía. Lo añadí en Settings → Bindings → D1 con el nombre exacto `DB`, y funcionó. Sustituye esta incidencia por la tuya si te pasó otra.]]"
      },
      ia: {
        prompt: "«Amplía el Worker para guardar citas en Cloudflare D1: tabla con CHECK de estados, endpoints GET/POST con validación y consultas con parámetros para evitar inyección SQL.»",
        verifique: "las consultas en la consola de D1, que un POST aparece después en el GET y que los datos siguen tras redesplegar.",
        aprendi: ["El código (Worker) y los datos (D1) viven por separado: redesplegar el código no borra los datos.", "Las consultas con `?` y `bind()` impiden la inyección SQL."]
      },
      proximo: "Añadir `PATCH /api/citas/:id` para cambiar el estado (lo hago en el reto 07, protegido con un token)."
    },
    {
      num: "05", titulo: "SQL en una base de datos cloud", servicio: "Neon (PostgreSQL)", diagrama: "reto05.png",
      objetivo: [
        "El taller quiere saber qué clientes facturan más, qué servicio se pide más y a quién hacer una campaña. El objetivo es modelar clientes y citas como dos tablas relacionadas en PostgreSQL y sacar esa información con SQL.",
        "Al final tienen que funcionar: las dos tablas con clave foránea, los datos y 5 consultas con resultados, además de la comparación con D1."
      ],
      arquitectura: [
        "**SQL Editor de Neon**: ejecuto los scripts 01 (esquema), 02 (datos) y 03 (consultas).",
        "**Neon**: PostgreSQL gestionado en la nube, que se apaga solo cuando no se usa.",
        "**Tablas**: `clientes` (1) ─< (N) `citas`, unidas por `citas.cliente_id` → `clientes.id`."
      ],
      decisiones: {
        eleccion: "Neon con relación 1:N, porque un cliente vuelve al taller muchas veces y no conviene repetir sus datos en cada cita.",
        descarte: "Una sola tabla con todo: duplicaría nombres y teléfonos, y cambiar un teléfono obligaría a tocar muchas filas.",
        ventaja: "PostgreSQL completo (tipos `NUMERIC` y `TIMESTAMP`, `DATE_TRUNC`, `RETURNING`), accesible desde cualquier lenguaje.",
        limite: "En el plan gratuito, 1 GB por proyecto y 100 CU-horas al mes. Tras 5 minutos sin uso se suspende y la primera consulta tarda algo más."
      },
      hice: [
        "Creé el proyecto `candor-motos` en la región de Frankfurt.",
        "Ejecuté `01_schema.sql`: `clientes` y `citas` con `REFERENCES`, `ON DELETE CASCADE`, `CHECK` e índices.",
        "Inserté 6 clientes y 10 citas (`02_datos.sql`).",
        "Ejecuté las consultas C1-C7: JOIN, GROUP BY, LEFT JOIN + IS NULL, AVG, DATE_TRUNC y UPDATE … RETURNING.",
        "Comprobé que la clave foránea rechaza una cita de un cliente que no existe."
      ],
      pruebas: [
        ["C2: citas e importe por cliente", "Lucía Márquez: 3 citas, 231,90 €", "[[Correcto]]", "r05-group-by.png"],
        ["C3: clientes sin citas (LEFT JOIN)", "Solo Pablo Herrera", "[[Correcto]]", "r05-left-join.png"],
        ["C6: cita con cliente_id = 999", "Error de clave foránea", "[[Correcto: violates foreign key constraint]]", "r05-fk-error.png"]
      ],
      comparacion: [
        ["", "Cloudflare D1", "Neon"],
        ["Motor", "SQLite", "PostgreSQL"],
        ["Conexión", "Binding desde el Worker (`env.DB`)", "Cadena de conexión desde cualquier lenguaje"],
        ["Tipos de datos", "Básicos (TEXT, INTEGER, REAL)", "Ricos (NUMERIC, TIMESTAMP, JSONB…)"],
        ["Escalado", "Sin servidor, siempre listo", "Se suspende a los 5 min y arranca solo"],
        ["Plan gratuito", "5 GB en total, límites diarios de filas", "1 GB por proyecto, 100 CU-h al mes"],
        ["En común", "SQL estándar, gestionadas, gratis y sin tarjeta", "SQL estándar, gestionadas, gratis y sin tarjeta"]
      ],
      incidencia: {
        problema: "[[Al volver a ejecutar 02_datos.sql obtuve: duplicate key value violates unique constraint \"clientes_telefono_key\".]]",
        deteccion: "[[El mensaje de error del SQL Editor indicaba la restricción UNIQUE del teléfono.]]",
        solucion: "[[Los datos ya estaban insertados. Ejecuté antes 01_schema.sql, que borra y recrea las tablas con DROP TABLE IF EXISTS, y después 02. Sustituye esta incidencia por la tuya si te pasó otra.]]"
      },
      ia: {
        prompt: "«Diseña dos tablas PostgreSQL relacionadas (clientes y citas de un taller) con restricciones y 5 consultas útiles para el negocio: JOIN, GROUP BY, LEFT JOIN, AVG y por meses.»",
        verifique: "los resultados de cada consulta contra los datos insertados (los tengo en `resultados-esperados.txt`) y que la clave foránea bloquea datos incorrectos.",
        aprendi: ["La clave foránea protege la integridad: la base de datos rechaza datos imposibles aunque la aplicación falle.", "LEFT JOIN + IS NULL sirve para encontrar «lo que falta» (clientes sin citas)."]
      },
      proximo: "Crear una rama (branch) de Neon para probar cambios en el esquema sin tocar los datos reales."
    },
    {
      num: "06", titulo: "Tu Python funciona fuera de clase", servicio: "Render (Flask)", diagrama: "reto06.png",
      objetivo: [
        "El taller quiere una calculadora de presupuestos y consultar la agenda de Neon desde una API. El objetivo es publicar una API en Python (Flask) conectada a la base de datos PostgreSQL del reto 05.",
        "Al final tienen que funcionar: la URL pública, `/api/presupuesto` calculando bien, `/api/agenda` leyendo de Neon y la evidencia de una actualización."
      ],
      arquitectura: [
        "**GitHub**: guarda el código; cada commit lanza un despliegue en Render.",
        "**Render**: instala `requirements.txt` y ejecuta `gunicorn app:app` como servicio web.",
        "**Neon**: base de datos del reto 05; Render se conecta con la variable de entorno `DATABASE_URL`."
      ],
      decisiones: {
        eleccion: "Flask + gunicorn en Render, porque Flask es lo más sencillo para empezar en Python y Render despliega desde GitHub sin configurar servidores.",
        descarte: "Guardar los datos en SQLite dentro de Render: su disco es efímero y los datos se perderían en cada reinicio. Por eso uso Neon.",
        ventaja: "Despliegue automático en cada commit, HTTPS y logs incluidos.",
        limite: "El plan gratuito duerme el servicio tras 15 minutos sin peticiones, y la primera petición después tarda hasta un minuto."
      },
      hice: [
        "Programé `app.py` con 6 rutas, validación de datos, CORS y errores en JSON.",
        "Implementé la lógica del presupuesto: precio base × factor de cilindrada (+15 % si es urgente).",
        "Conecté con Neon mediante `psycopg`, leyendo la cadena de `DATABASE_URL` (nunca del código).",
        "Desplegué: [[URL: https://candor-motos-python.onrender.com]]",
        "Cambié `VERSION` a 1.1.0 en GitHub y Render volvió a desplegar solo."
      ],
      pruebas: [
        ["GET /api/salud", "\"base_de_datos\": \"conectada\"", "[[Correcto]]", "r06-salud.png"],
        ["POST /api/presupuesto (C49, 49 cc)", "total_estimado: 36.0 (40 × 0,9)", "[[Correcto]]", "r06-presupuesto.png"],
        ["GET /api/agenda", "5 citas activas leídas de Neon", "[[Correcto]]", "r06-agenda.png"],
        ["Commit con VERSION 1.1.0", "Despliegue automático; /api/salud muestra 1.1.0", "[[Correcto]]", "r06-version-nueva.png · r06-eventos.png"]
      ],
      incidencia: {
        problema: "Al leer de PostgreSQL, Flask no podía convertir a JSON los importes (`Decimal`) ni las fechas (`datetime`).",
        deteccion: "Con las pruebas automáticas de `/api/clientes/resumen` usando datos con el formato real de psycopg.",
        solucion: "Creé la función `a_json()`, que convierte `Decimal` a `float` y las fechas a texto ISO. Las 11 pruebas pasaron."
      },
      ia: {
        prompt: "«Crea una API Flask para Render que calcule presupuestos según el servicio y la cilindrada, y lea la agenda de una base de datos Neon usando la variable de entorno DATABASE_URL.»",
        verifique: "los cálculos a mano (35 × 1,4 × 1,15 = 56,35 €), la conexión real con Neon desde Render y que la cadena de conexión no aparece en GitHub.",
        aprendi: ["Las variables de entorno separan la configuración y los secretos del código.", "Workers y Render ejecutan backend de forma distinta: función bajo demanda frente a un proceso que se mantiene encendido."]
      },
      proximo: "Añadir un pool de conexiones a la base de datos y pruebas automáticas que se ejecuten en GitHub antes de cada despliegue."
    },
    {
      num: "07", titulo: "Entrega tu producto digital", servicio: "Pages + Workers + D1 (+ Render)", diagrama: "reto07.png",
      objetivo: [
        "Digitalizar el proceso completo de citas del taller. El cliente reserva online eligiendo un hueco libre, recibe un localizador y consulta el estado de su moto; el taller gestiona la agenda desde un panel protegido.",
        "Al final tiene que funcionar: crear citas y consultarlas (cliente), y listar, filtrar y cambiar el estado (taller)."
      ],
      arquitectura: [
        "**Cloudflare Pages**: `index.html` (web pública) y `panel.html` (taller).",
        "**Worker API**: 8 endpoints; valida, controla la capacidad (2 motos por franja) y exige el token en `/api/admin/*`.",
        "**D1**: tablas `servicios` y `citas` (clave foránea).",
        "**Render + Neon**: calculadora de presupuestos (opcional, reutiliza el reto 06)."
      ],
      decisiones: {
        eleccion: "Pages + Workers + D1 como núcleo, porque no tiene arranques lentos (Render tarda hasta un minuto tras dormir) y todo está en un solo proveedor.",
        descarte: "Hacer el núcleo de la app con Render + Neon: la primera reserva del día podría tardar un minuto y el cliente pensaría que la web no funciona.",
        ventaja: "La app responde al instante, es gratuita y cada pieza se puede cambiar por separado.",
        limite: "El token del panel es único para todo el taller (no hay usuarios individuales) y la reserva no bloquea el hueco si dos clientes reservan a la vez."
      },
      hice: [
        "Diseñé el esquema D1 con un catálogo y citas con localizador único (`CM-XXXXX`, sin caracteres ambiguos).",
        "Programé la API: disponibilidad por franjas, alta de citas con validación (fecha futura, día abierto, franja válida, hueco libre), consulta pública con localizador + matrícula y panel con token.",
        "Construí la web y el panel sin `innerHTML` (protección contra XSS) y con cabeceras CSP.",
        "Guardé `ADMIN_TOKEN` como secreto del Worker; las URL de las API están en `js/config.js`.",
        "App: [[URL: https://________.pages.dev]] · API: [[URL: https://candor-motos-citas-app.________.workers.dev]]",
        "Probé todo con 13 pruebas de la API y 9 comprobaciones en un navegador real (`pruebas/e2e_app.py`)."
      ],
      pruebas: [
        ["Reservar cita C49 un miércoles a las 09:00", "Localizador CM-XXXXX", "[[Correcto: CM-_____]]", "r07-cita-creada.png"],
        ["Tercera reserva en la misma franja", "Error 409 «Esa franja se acaba de llenar»", "[[Correcto]]", "captura"],
        ["Panel con un token falso / con el real", "401 No autorizado / acceso a la agenda", "[[Correcto]]", "r07-token-falso.png · r07-panel.png"],
        ["El taller confirma la cita y el cliente la consulta", "El cliente ve «Confirmada», sin las notas internas", "[[Correcto]]", "r07-estado-cambiado.png"],
        ["SELECT en la consola de D1", "La cita guardada con el estado nuevo", "[[Correcto]]", "r07-d1.png"]
      ],
      incidencia: {
        problema: "El panel rechazaba el token correcto: mostraba un error y volvía a la pantalla de acceso.",
        deteccion: "La prueba automática con navegador (Playwright) fallaba en el paso de login, aunque la API respondía bien con `curl` y el mismo token.",
        solucion: "En `panel.js` usaba `evento.currentTarget.reset()` después de un `await`; en ese momento `currentTarget` ya vale `null` y saltaba un error. Guardé el formulario en una variable antes del `await` y la prueba pasó."
      },
      ia: {
        prompt: "«Diseña una app de citas para un taller: web pública para reservar y consultar con localizador, y panel del taller protegido con un token secreto. Usa Cloudflare Pages, Workers y D1, sin librerías y sin innerHTML.»",
        verifique: "el flujo completo cliente → taller → cliente en el navegador, los datos en la consola de D1, que la API pública no devuelve teléfonos ni notas internas y que no hay secretos en GitHub.",
        aprendi: ["Una aplicación real son piezas pequeñas conectadas por HTTP y JSON: si una falla, se diagnostica por separado.", "La seguridad se diseña desde el principio: secretos fuera del código, datos mínimos en público y validación en el servidor, no solo en el navegador."]
      },
      proximo: "Enviar un email de confirmación al cliente (por ejemplo con un servicio de correo transaccional) y bloquear la franja dentro de una transacción para evitar reservas dobles."
    }
  ]
};
