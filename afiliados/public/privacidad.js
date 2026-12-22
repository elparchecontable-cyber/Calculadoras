// Los datos de contacto de la responsable no van en el código, que es público: están en Firestore, en publico/responsable.
import { servicio } from "./servicio.js";

try {
  const datos = await servicio.responsable();
  for (const el of document.querySelectorAll("[data-dato]")) el.textContent = datos[el.dataset.dato];
} catch (e) {
  console.error(e);
  document.getElementById("fallo").textContent = "No pudimos cargar los datos de contacto. Recarga la página.";
}
