// Lee un paquete .zip preparado: los archivos y un indice.json que dice título, categoría y planes de cada uno.
const DANADO = "El paquete está dañado o no se descargó completo. Descárgalo de nuevo.";
const FIRMA_FINAL = 0x06054b50, FIRMA_ENTRADA = 0x02014b50;

async function expandir(bytes) {
  const flujo = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(flujo).arrayBuffer());
}

async function leerZip(archivo) {
  const datos = new Uint8Array(await archivo.arrayBuffer()), v = new DataView(datos.buffer);
  let fin = datos.length - 22;
  while (fin >= 0 && v.getUint32(fin, true) !== FIRMA_FINAL) fin--;
  if (fin < 0) throw new Error(DANADO);
  const contenido = new Map();
  let p = v.getUint32(fin + 16, true);
  for (let i = v.getUint16(fin + 10, true); i > 0; i--) {
    if (v.getUint32(p, true) !== FIRMA_ENTRADA) throw new Error(DANADO);
    const metodo = v.getUint16(p + 10, true), comprimido = v.getUint32(p + 20, true), tamano = v.getUint32(p + 24, true);
    const largoNombre = v.getUint16(p + 28, true), local = v.getUint32(p + 42, true);
    const nombre = new TextDecoder().decode(datos.subarray(p + 46, p + 46 + largoNombre));
    const inicio = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    const bytes = datos.subarray(inicio, inicio + comprimido);
    const listo = metodo === 0 ? bytes : await expandir(bytes);
    if (listo.length !== tamano) throw new Error(DANADO);
    contenido.set(nombre, listo);
    p += 46 + largoNombre + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return contenido;
}

const huella = async (bytes) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");

// Devuelve [{ titulo, descripcion, categoria, planes, archivo, huella }] o explica qué está mal.
export async function leerPaquete(archivo, planesValidos, categorias) {
  const contenido = await leerZip(archivo).catch((e) => { throw e.message === DANADO ? e : new Error(DANADO, { cause: e }); });
  if (!contenido.has("indice.json")) throw new Error("Este .zip no es un paquete preparado: le falta el índice.");
  const indice = JSON.parse(new TextDecoder().decode(contenido.get("indice.json")));
  return Promise.all(indice.map(async ({ archivo: nombre, titulo, descripcion = "", categoria, planes }) => {
    const bytes = contenido.get(nombre);
    if (!bytes) throw new Error(`En el paquete falta el archivo «${nombre}».`);
    if (!titulo || !categorias.includes(categoria) || !planes?.length || !planes.every((x) => planesValidos.includes(x)))
      throw new Error(`En el paquete, «${nombre}» no tiene bien el título, la categoría o los planes.`);
    return { titulo, descripcion, categoria, planes, archivo: new File([bytes], nombre), huella: await huella(bytes) };
  }));
}
