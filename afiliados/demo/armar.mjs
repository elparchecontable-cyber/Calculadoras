// Une la página real con los datos de demostración en un solo archivo: node demo/armar.mjs salida.html
import { readFileSync, writeFileSync } from "node:fs";
const leer = (r) => readFileSync(new URL(r, import.meta.url), "utf8");
const logo = "data:image/png;base64," + readFileSync(new URL("../public/logo.png", import.meta.url)).toString("base64");
const sinModulos = (t) => t.replace(/^import .*$/gm, "").replace(/^export /gm, "");
const barra = `<div class="demo"><b>Demostración con datos inventados. Ver como:</b>
${[["", "Visitante"], ["ana", "Ana, Gratis"], ["luis", "Luis, Estudiante"], ["marta", "Marta, Profesional"], ["admin", "Administradora"]]
    .map(([id, t]) => `<button data-persona="${id}">${t}</button>`).join("\n")}</div>`;
const css = leer("../public/estilo.css") + `
.demo{background:var(--crema);padding:10px max(5vw,16px);display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:15px}
.demo button{min-height:44px;padding:6px 14px}`;
const guion = [leer("servicio-demo.js"), leer("../public/configuracion.js"), leer("../public/paquete.js"), leer("../public/app.js")].map(sinModulos).join("\n") + `
document.querySelectorAll("[data-persona]").forEach((b) => b.addEventListener("click", () => servicio.cambiar(b.dataset.persona || null)));`;
const html = leer("../public/index.html")
  .replace("<title>Afiliados El Parche Contable</title>", () => `<title>Demostración zona de afiliados</title>
<meta name="claude:search" content="Demostración interactiva de una zona de afiliados con inicio de sesión, tres planes y panel de administración. Se cambia de persona para ver qué material abre cada plan, activar planes y publicar archivos. Usa datos inventados, fondo blanco, azul oscuro y amarillo.">`)
  .replace(/<meta name="robots".*\n/, "").replace(/<link rel="icon".*\n/, "")
  .replace('<link rel="stylesheet" href="estilo.css">', () => `<style>${css}</style>`)
  .replace('src="logo.png"', () => `src="${logo}"`)
  .replace("<body>", () => "<body>\n" + barra)
  .replace('<script type="module" src="app.js"></script>', () => `<script type="module">\n${guion}\n</script>`);
writeFileSync(process.argv[2], html);
