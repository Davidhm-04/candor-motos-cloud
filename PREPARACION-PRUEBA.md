# Preparación de la prueba individual (sin IA)

La prueba vale **2,5 puntos** (el cambio en directo) **+ 1,5 puntos** (explicar los servicios). Practica estos ejercicios **sin ayuda** hasta que te salgan en menos de 5 minutos cada uno. En la prueba lo normal es que te pidan algo muy parecido.

---

## Ejercicio 1 · Cambiar un dato de una API (Worker)
**Te piden:** «Sube el precio de la pre-ITV a 25 € y añade un servicio de lavado».
1. Cloudflare → `candor-motos-api` → **Edit code**.
2. En el array `SERVICIOS`, cambia `precio_desde: 20` por `25` en la línea `ITV`.
3. Añade una línea dentro del array (fíjate en la coma de la línea anterior):
   `{ codigo: "LAV", nombre: "Lavado", precio_desde: 15, minutos: 30 },`
4. **Deploy** → abre `/api/servicios` → `total` ahora es 7.

**Fallos típicos:** te olvidas de la coma (el editor lo marca en rojo) o no pulsas Deploy.

## Ejercicio 2 · Una consulta SQL nueva
**Te piden:** «¿Cuántas citas hay de cada servicio?» o «Clientes de Rota con alguna cita».

D1 (SQLite):
```sql
SELECT servicio, COUNT(*) AS total FROM citas GROUP BY servicio ORDER BY total DESC;
```
Neon (PostgreSQL):
```sql
SELECT DISTINCT cl.nombre
FROM clientes cl JOIN citas c ON c.cliente_id = cl.id
WHERE cl.localidad = 'Rota';
```
**Repasa:** `SELECT … FROM … WHERE … GROUP BY … ORDER BY`, `JOIN … ON`, `LEFT JOIN` + `IS NULL`, `COUNT`, `SUM`, `UPDATE … SET … WHERE`. **Nunca** hagas un `UPDATE` sin `WHERE`, porque cambia todas las filas.

## Ejercicio 3 · Corregir un fallo de despliegue
El profesor puede romper algo. Diagnostica así: **abre la URL → lee el error → mira los logs**.
| Te encuentras | Qué pasa | Arreglo |
|---|---|---|
| Error 500 + en logs `reading 'prepare'` | Falta el binding D1 `DB` | Settings → Bindings → D1 `DB` |
| `no such table` | La tabla no existe en esa base | Ejecuta `schema.sql` |
| La web no carga datos y en la consola (F12) sale *CORS* | Falta la cabecera `Access-Control-Allow-Origin` | Revisa la función `json()` del Worker |
| Render: *Build failed* | Error en `requirements.txt` o en el Root Directory | Lee los logs del build; Root Directory = `reto06-render` |
| Render: `ModuleNotFoundError: app` | El Start Command no apunta bien | `gunicorn app:app` (archivo `app.py`, variable `app`) |
| Página 404 en Pages | Subiste la carpeta y no su contenido | `index.html` tiene que estar en la raíz del despliegue |

## Ejercicio 4 · Cambiar algo de la web y redesplegar
**Te piden:** «Cambia el horario del sábado a 9:30-14:00».
- Web: en `index.html`, la fila del sábado de la tabla.
- Indicador «Abierto ahora»: en `js/main.js`, `6: [[10 * 60, 13 * 60 + 30]]` → `6: [[9 * 60 + 30, 14 * 60]]`.
- Redespliega en Pages (Create deployment) y comprueba con ⌘ + ⇧ + R.

## Ejercicio 5 · Endpoint nuevo en Flask (Render)
**Te piden:** «Añade `/api/contacto` que devuelva el teléfono».
```python
@app.get("/api/contacto")
def contacto():
    return jsonify(telefono="600 000 000", email="citas@candormotos.example")
```
Pégalo antes de `@app.errorhandler(404)`, haz commit en GitHub y espera el redespliegue.

## Ejercicio 6 · Explicar la arquitectura (de palabra)
Practica decirlo en voz alta en 1 minuto con el diagrama del reto 07 delante:

> «El cliente abre la web, que está en **Cloudflare Pages**: solo son archivos HTML, CSS y JS servidos desde una CDN con HTTPS. Cuando pide cita, el JavaScript hace un `fetch` a la **API en Cloudflare Workers**, que es una función serverless: valida los datos, comprueba que haya hueco y guarda la cita en **D1**, una base de datos SQL. Devuelve un JSON con el localizador. El taller entra en el panel con un **token** que está guardado como secreto en el Worker, no en el código. Además, la calculadora de presupuesto llama a una **API Python en Render** que lee de **Neon**, un PostgreSQL gestionado. Así comparo los dos modelos: serverless sin servidores frente a un servidor Python que Render mantiene encendido.»

---

## Preguntas de comprensión (respuestas cortas)

- **¿Qué es desplegar?** Copiar tu código a un servidor público y ponerlo en marcha para que cualquiera pueda usarlo desde una URL.
- **¿Frontend y backend?** El frontend se ejecuta en el navegador del usuario (HTML/CSS/JS). El backend se ejecuta en el servidor: tiene la lógica, los datos y los secretos.
- **¿Qué es una API REST?** Un conjunto de URL (endpoints) a las que se llama con métodos HTTP (GET para leer, POST para crear, PATCH para modificar) y que responden en JSON.
- **¿Serverless?** No administras el servidor: el proveedor ejecuta tu función cuando llega una petición y cobra por uso. En Workers no hay arranque en frío apreciable. En Render free el servicio se duerme a los 15 minutos sin peticiones.
- **¿D1 frente a Neon?** Los dos son SQL gestionado. D1 es SQLite, integrado con Workers mediante un *binding*, sin servidor que gestionar y con límites diarios de lecturas y escrituras. Neon es PostgreSQL completo (tipos `NUMERIC`, `TIMESTAMP`, funciones de fecha, `RETURNING`, ramas), se conecta desde cualquier lenguaje con una cadena de conexión y se escala a cero tras 5 minutos inactivo.
- **¿Qué es CORS?** Una regla del navegador: una web de un dominio solo puede leer las respuestas de otro dominio si este lo permite con la cabecera `Access-Control-Allow-Origin`.
- **¿Por qué el token no está en el código?** Porque el código está en GitHub y es público. Los secretos van en variables de entorno o secretos del proveedor.
- **¿Qué es un binding?** La conexión que Cloudflare crea entre el Worker y otro recurso (D1). En el código se usa como `env.DB`, sin URL ni contraseña.
- **¿Para qué sirve Codespaces?** Te da un ordenador Linux en la nube con el entorno ya configurado (`.devcontainer`), igual para todos los del equipo y accesible desde cualquier navegador.
