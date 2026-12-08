# Guía de despliegue · lo que te toca hacer a ti

Todo el código está hecho y probado. Esta guía cubre **tu parte**: crear las cuentas, desplegar, probar y hacer las capturas. La guía de clase dice que *las pruebas y el despliegue los haces tú*, y en la prueba individual te pedirán repetir cosas como estas.

**Tiempo estimado:** 3-4 h en total, con todos los retos.
**Regla de oro:** guarda cada captura en `capturas/` con el nombre que se indica (`r01-antes.png`…). El cuaderno ya tiene sitio reservado para cada una.

> 🔒 **Nunca** pegues en el código, en el cuaderno ni en capturas: contraseñas, el `ADMIN_TOKEN`, tokens de API ni la cadena de conexión de Neon. Si una captura los muestra, tápalos antes de entregarla.

---

## 0. Preparación (20 min)

1. **Cuentas** (todas gratis, sin tarjeta). Usa el mismo email en todas.
   - GitHub: github.com (si ya tienes cuenta, usa esa).
   - Cloudflare: dash.cloudflare.com/sign-up
   - Neon: neon.com → *Sign up* → **Continue with GitHub**
   - Render: render.com → *Get started* → **GitHub**
2. **Repositorio en GitHub.** Lo necesitan Codespaces y Render.
   - github.com → **New repository** → nombre `candor-motos-cloud` → **Public** → *Create repository*.
   - Pulsa *uploading an existing file*.
   - En el Finder abre `Escritorio/proyecto-cloud` y pulsa **⌘ + ⇧ + .** para ver los archivos ocultos (`.devcontainer`, `.gitignore`).
   - Selecciona **todo el contenido** de la carpeta (no la carpeta en sí), arrástralo a GitHub y pulsa **Commit changes**.
   - No subas `Guia_Retos_Cloud_1DAM.docx` (es del profesor) ni ningún archivo `.dev.vars`.
3. Comprueba que en GitHub aparecen `.devcontainer/`, `reto01-pages/`… `reto07-app/`.

---

## Reto 01 · Web en Cloudflare Pages (20 min)

1. Cloudflare → **Workers & Pages** → **Create** → pestaña **Pages** → **Upload assets** (subida directa).
2. Nombre del proyecto: `candor-motos` → arrastra **el contenido** de `reto01-pages/web/` → **Deploy site**.
3. Abre la URL `https://candor-motos.pages.dev` (o la que te asigne). Comprueba que carga, que el candado HTTPS aparece y que el indicador «Abierto/Cerrado» funciona.
   📸 `r01-antes.png`: la web completa, con la barra de direcciones visible.
4. **Cambio y redespliegue.** Abre `reto01-pages/web/index.html` en VS Code y cambia:
   - la línea del aviso naranja → `<p>❄️ Campaña de invierno: pre-ITV a 15 € hasta el 31 de enero</p>`
   - `<span id="version">1.0</span>` → `<span id="version">1.1</span>`
5. Cloudflare → tu proyecto → **Create deployment** → sube otra vez la carpeta `web/` → *Save and deploy*.
6. Recarga con **⌘ + ⇧ + R**: aparecen el aviso nuevo y la versión 1.1.
   📸 `r01-despues.png` y 📸 `r01-deployments.png` (la lista de despliegues, con los dos).
7. *(Opcional, suma en la comparación)* GitHub → repo → **Settings → Pages** → Source: *GitHub Actions* → *Static HTML* → en el workflow cambia `path: '.'` por `path: 'reto01-pages/web'`. Tendrás también `https://TU-USUARIO.github.io/candor-motos-cloud/`.

---

## Reto 02 · GitHub Codespaces (20 min)

1. En tu repo → **Code** → pestaña **Codespaces** → **Create codespace on main**. Tarda 2-3 min la primera vez, porque instala Python, Node y wrangler leyendo `.devcontainer/`.
2. En el terminal del Codespace:
   ```bash
   bash reto02-codespaces/diagnostico.sh
   ```
   📸 `r02-diagnostico-codespace.png`
3. En el terminal de **tu Mac** (Aplicaciones → Terminal):
   ```bash
   bash ~/Desktop/proyecto-cloud/reto02-codespaces/diagnostico.sh
   ```
   📸 `r02-diagnostico-mac.png`: compara sistema, CPU, RAM, nombre de la máquina e IP.
4. De vuelta en el Codespace:
   ```bash
   python3 reto02-codespaces/servidor.py
   ```
   Aparecerá un aviso del puerto 8080 → **Open in Browser**. Si no aparece, ve a la pestaña **PORTS** → 8080 → 🌐. Abre también `/estado` al final de la URL.
   📸 `r02-web-desde-codespace.png` (la web con la URL `*.app.github.dev`) y 📸 `r02-estado.png` (el JSON con `"codespaces": true`).
5. Para el servidor con **Ctrl + C** (📸 `r02-terminal.png` con los logs de las peticiones).
6. **Detén el entorno:** github.com/codespaces → `···` junto a tu codespace → **Stop codespace**. 📸 `r02-detenido.png`.
   *(Un Codespace parado no consume horas de cómputo de tu cuota gratuita, pero sí ocupa almacenamiento; bórralo cuando termines el proyecto.)*

---

## Reto 03 · API con Cloudflare Workers (20 min)

**Opción A, desde el navegador (recomendada):**
1. Cloudflare → **Workers & Pages** → **Create** → **Workers** → *Start with Hello World* → nombre `candor-motos-api` → **Deploy**.
2. **Edit code** → borra todo → pega el contenido de `reto03-workers/src/index.js` → **Deploy**.
3. Prueba en el navegador:
   - `https://candor-motos-api.TU-SUBDOMINIO.workers.dev/`
   - `…/api/servicios`
   - `…/api/servicios/itv`
   - `…/api/abierto`
   📸 `r03-servicios.png` y 📸 `r03-abierto.png`.
4. **Modifica la respuesta:** en el editor cambia `const VERSION = "1.0.0"` por `"1.1.0"`, añade al objeto `TALLER` la línea `whatsapp: "600 000 000",` → **Deploy**.
   📸 `r03-modificado.png` (`/api/taller` mostrando la versión 1.1.0 y el campo nuevo).

**Opción B, con terminal (más profesional):** desde el Codespace:
```bash
cd reto03-workers
npx wrangler login      # si el enlace falla en Codespaces, usa la nota de abajo
npx wrangler deploy
```
> **Nota:** en Codespaces, `wrangler login` puede fallar porque intenta volver a `localhost`. En ese caso, en Cloudflare ve a **My Profile → API Tokens → Create Token → plantilla «Edit Cloudflare Workers»**. Después, en GitHub → **Settings → Codespaces → Secrets**, crea `CLOUDFLARE_API_TOKEN` con ese valor y reinicia el Codespace. Así el token es un secreto y no aparece en ningún archivo.

Prueba desde terminal (sirve como evidencia):
```bash
curl -s https://candor-motos-api.TU-SUBDOMINIO.workers.dev/api/servicios
```

---

## Reto 04 · Cloudflare D1 (30 min)

1. Cloudflare → **Storage & Databases → D1** → **Create database** → nombre `candor-motos-db`.
2. Pestaña **Console**: pega el contenido de `reto04-d1/sql/schema.sql` → *Execute*. Después pega `reto04-d1/sql/seed.sql` → *Execute*.
3. Ejecuta en la consola las consultas 1 a 4 de `reto04-d1/sql/consultas.sql`.
   📸 `r04-consulta-sql.png` (consulta 1) y 📸 `r04-group-by.png` (consulta 3).
4. Crea el Worker `candor-motos-citas` (igual que en el reto 03) y pega `reto04-d1/src/index.js` → **Deploy**.
5. Conecta la base de datos: Worker → **Settings → Bindings → Add → D1 database** → Variable name **`DB`** (en mayúsculas, exactamente así) → base `candor-motos-db` → *Deploy*.
6. Prueba `…/api/citas` y `…/api/resumen`. 📸 `r04-api-citas.png`
7. **Prueba de persistencia.** Crea una cita desde el terminal del Codespace o del Mac:
   ```bash
   curl -s -X POST https://candor-motos-citas.TU-SUBDOMINIO.workers.dev/api/citas \
     -H "Content-Type: application/json" \
     -d '{"cliente":"Prueba Persistencia","telefono":"600000001","matricula":"0000TST","modelo":"Moto de prueba","servicio":"ITV","fecha":"2026-12-15","hora":"11:00"}'
   ```
   📸 `r04-post.png` (respuesta 201 con el `id`).
   Ahora **vuelve a desplegar** el Worker (cambia cualquier comentario y pulsa *Deploy*) y abre `…/api/citas`: la cita sigue ahí. Compruébalo también en la consola de D1 con la consulta 6.
   📸 `r04-persistencia.png`.

---

## Reto 05 · Neon PostgreSQL (25 min)

1. Neon → **New project** → nombre `candor-motos` → región **AWS Europe Central (Frankfurt)** → *Create*.
2. Menú **SQL Editor**: pega `reto05-neon/sql/01_schema.sql` → *Run*. Después pega `02_datos.sql` → *Run*.
3. Ejecuta **una a una** las consultas de `03_consultas.sql`. Para comparar, los resultados esperados están en `reto05-neon/resultados-esperados.txt`.
   📸 `r05-join.png` (C1), 📸 `r05-group-by.png` (C2), 📸 `r05-left-join.png` (C3).
4. Quita el `--` a la consulta C6 y ejecútala: **debe fallar** con un error de clave foránea. 📸 `r05-fk-error.png`. Esto demuestra que la relación entre las tablas funciona.
5. Menú **Tables**: 📸 `r05-tablas.png` con las dos tablas.
6. **Connect** (botón arriba) → copia la *connection string*. **No la pegues en ningún archivo:** solo la usarás en Render.

---

## Reto 06 · API Python en Render (30 min)

1. Render → **New → Web Service** → conecta GitHub → elige `candor-motos-cloud`.
2. Rellena:
   | Campo | Valor |
   |---|---|
   | Name | `candor-motos-python` |
   | Region | Frankfurt |
   | Root Directory | `reto06-render` |
   | Runtime | Python 3 |
   | Build Command | `pip install -r requirements.txt` |
   | Start Command | `gunicorn app:app` |
   | Instance Type | **Free** |
3. **Environment Variables**:
   - `PYTHON_VERSION` = `3.12.7`
   - `DATABASE_URL` = la cadena de Neon del reto 05
4. **Deploy**. Mira los **Logs** hasta ver `Your service is live`. 📸 `r06-logs.png` (tapa cualquier dato sensible).
5. Prueba:
   - `https://candor-motos-python.onrender.com/api/salud` → debe decir `"base_de_datos": "conectada"`. 📸 `r06-salud.png`
   - `…/api/agenda` → citas leídas de Neon. 📸 `r06-agenda.png`
   - Presupuesto:
     ```bash
     curl -s -X POST https://candor-motos-python.onrender.com/api/presupuesto \
       -H "Content-Type: application/json" -d '{"servicio":"C49","cilindrada":49}'
     ```
     Debe devolver `"total_estimado": 36.0`. 📸 `r06-presupuesto.png`
6. **Actualización:** en GitHub abre `reto06-render/app.py` → ✏️ → cambia `VERSION = "1.0.0"` por `"1.1.0"` → *Commit changes*. Render redespliega solo. Cuando acabe, `/api/salud` muestra `1.1.0`.
   📸 `r06-version-nueva.png` y 📸 `r06-eventos.png` (pestaña **Events**, con los dos despliegues).

> ⏱️ En el plan gratuito, Render **duerme el servicio tras 15 minutos sin peticiones**, y la primera petición después tarda hasta un minuto. No es un error: explícalo en el cuaderno como límite del plan.

---

## Reto 07 · Aplicación final (45 min)

**API y base de datos**
1. D1 → **Create database** → `candor-motos-app` → Console → ejecuta `reto07-app/api/sql/schema.sql` y después `seed.sql`.
2. Worker nuevo `candor-motos-citas-app` → pega `reto07-app/api/src/index.js` → *Deploy*.
3. **Settings → Bindings → D1** → Variable name `DB` → base `candor-motos-app`.
4. **Settings → Variables and Secrets → Add** → tipo **Secret** → nombre `ADMIN_TOKEN`. Para el valor, genera uno largo en el terminal:
   ```bash
   openssl rand -base64 24
   ```
   Guárdalo en tu gestor de contraseñas o en las notas de tu móvil, **no en el proyecto**. → *Deploy*.
5. Comprueba que `https://candor-motos-citas-app.TU-SUBDOMINIO.workers.dev/api/salud` responde `"conectada"`.

**Web**
6. Edita `reto07-app/web/js/config.js`:
   - `API_CITAS` → la URL de tu Worker (sin `/` al final)
   - `API_PRESUPUESTOS` → la URL de Render (o `""` para ocultar la calculadora)
7. Pages → **Create** → **Upload assets** → nombre `candor-motos-citas` → sube el contenido de `reto07-app/web/`.

**Pruebas (cada una con su captura)**
| # | Acción | Resultado esperado | Captura |
|---|---|---|---|
| 1 | Abrir la web | Se ven los 7 servicios (vienen de D1) | `r07-inicio.png` |
| 2 | Pedir cita para un día laborable | Aparece un localizador `CM-XXXXX` | `r07-cita-creada.png` |
| 3 | Intentar reservar sin elegir hora | Mensaje de error y la cita no se crea | `r07-validacion.png` |
| 4 | Consultar con el localizador + matrícula | Estado «Pendiente de confirmar» | `r07-consulta.png` |
| 5 | Entrar en `panel.html` con un token falso | «No autorizado» | `r07-token-falso.png` |
| 6 | Entrar con el token real | Agenda con KPIs y tabla | `r07-panel.png` |
| 7 | Cambiar la cita a «Confirmada» y volver a consultarla desde la web pública | El cliente ve «Confirmada» | `r07-estado-cambiado.png` |
| 8 | Comprobar en la consola de D1: `SELECT codigo, estado FROM citas ORDER BY id DESC LIMIT 3;` | La cita está guardada con el estado nuevo | `r07-d1.png` |
| 9 | Calcular un presupuesto (si activaste Render) | Precio devuelto por la API Python | `r07-presupuesto.png` |

---

## Checklist final (el de la guía de clase)

- [ ] Todos los enlaces funcionan (pruébalos en una ventana de incógnito).
- [ ] He hecho las pruebas de cada reto y tengo las capturas.
- [ ] No hay secretos visibles: busca `postgresql://` y `ADMIN_TOKEN=` en el repositorio y en las capturas.
- [ ] Sé explicar las piezas (lee `PREPARACION-PRUEBA.md`).
- [ ] Puedo hacer un cambio sencillo sin IA (practica los 6 ejercicios de `PREPARACION-PRUEBA.md`).
- [ ] He rellenado en el cuaderno los huecos **amarillos** (URL, capturas e incidencias propias).

## Si algo falla

| Síntoma | Causa probable | Solución |
|---|---|---|
| Worker: `Cannot read properties of undefined (reading 'prepare')` | No hay binding `DB` o tiene otro nombre | Settings → Bindings → D1 con nombre exactamente `DB` |
| Worker: `no such table: citas` | No se ejecutó `schema.sql` en **esa** base | Consola de la base vinculada → ejecuta schema y seed |
| La web dice «La web aún no está conectada a la API» | `config.js` tiene la URL de ejemplo | Pon la URL real y vuelve a subir la web |
| La web: «No se puede contactar con el servidor» | URL mal escrita o el Worker no está desplegado | Abre `API_CITAS + /api/salud` en el navegador |
| Panel: «Panel desactivado: falta configurar ADMIN_TOKEN» | Falta el secreto | Settings → Variables and Secrets → `ADMIN_TOKEN` (Secret) |
| Render: `/api/salud` → «error de conexión» | `DATABASE_URL` mal copiada | Vuelve a copiarla desde Neon → Connect (incluye `?sslmode=require`) |
| Render tarda 1 minuto en responder | El servicio dormía (plan gratuito) | Normal; espera y recarga |
| Pages muestra la versión antigua | Caché del navegador | ⌘ + ⇧ + R, o ventana de incógnito |
