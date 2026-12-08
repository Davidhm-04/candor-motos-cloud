// =============================================================
// Servidor local de demostración del reto 07 (sin Cloudflare).
// Arranca la web y la API con una D1 simulada en memoria.
//   node pruebas/servidor-local.mjs
//   Web:   http://localhost:8100      API: http://localhost:8101
//   Token del panel en local: demo-local
// Para el entorno real usa «wrangler dev» (ver GUIA-DESPLIEGUE.md).
// =============================================================
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import worker from "../reto07-app/api/src/index.js";
import { crearD1 } from "./d1-simulado.mjs";

const RAIZ = new URL("../reto07-app/", import.meta.url).pathname;
const env = { DB: crearD1(RAIZ + "api/sql/schema.sql", RAIZ + "api/sql/seed.sql"), ADMIN_TOKEN: "demo-local" };
const PRESUPUESTOS = process.env.API_PRESUPUESTOS || "";
const TIPOS = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };

// API: convierte la petición de Node en una Request estándar y se la pasa al Worker
http.createServer(async (req, res) => {
  const trozos = [];
  for await (const t of req) trozos.push(t);
  const cuerpo = trozos.length ? Buffer.concat(trozos) : undefined;
  const respuesta = await worker.fetch(
    new Request(`http://localhost:8101${req.url}`, { method: req.method, headers: req.headers, body: cuerpo }),
    env
  );
  res.writeHead(respuesta.status, Object.fromEntries(respuesta.headers));
  res.end(Buffer.from(await respuesta.arrayBuffer()));
}).listen(8101);

// Web estática, con config.js apuntando a la API local
http.createServer(async (req, res) => {
  const ruta = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (ruta === "/js/config.js") {
    res.writeHead(200, { "Content-Type": "text/javascript" });
    return res.end(`window.CONFIG = { API_CITAS: "http://localhost:8101", API_PRESUPUESTOS: ${JSON.stringify(PRESUPUESTOS)} };`);
  }
  const archivo = normalize(join(RAIZ, "web", ruta === "/" ? "index.html" : ruta));
  if (!archivo.startsWith(join(RAIZ, "web"))) return res.writeHead(403).end();
  try {
    const datos = await readFile(archivo);
    res.writeHead(200, { "Content-Type": TIPOS[extname(archivo)] || "application/octet-stream" });
    res.end(datos);
  } catch {
    res.writeHead(404).end("No encontrado");
  }
}).listen(8100, () => console.log("Web http://localhost:8100  ·  API http://localhost:8101  ·  token panel: demo-local"));
