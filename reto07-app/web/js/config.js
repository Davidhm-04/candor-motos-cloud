// =============================================================
// Configuración de la web: a qué APIs se conecta.
// Cambia estas URL por las tuyas después de desplegar.
// (Son direcciones públicas, no secretos: se pueden subir a GitHub.)
// =============================================================
window.CONFIG = {
  // API de citas (Cloudflare Worker + D1) · reto 07
  API_CITAS: "https://candor-motos-citas-app.hernandezmorenodavid04.workers.dev",

  // API Python de presupuestos (Render) · reto 06. Déjala en "" para ocultar la calculadora.
  API_PRESUPUESTOS: "https://candor-motos-python.onrender.com"
};
