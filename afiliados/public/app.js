import { servicio, MAXIMO_ARCHIVO } from "./servicio.js";
import { leerPaquete } from "./paquete.js";
import { CONFIG, PLANES, ORDEN, CATEGORIAS } from "./configuracion.js";

const vista = document.getElementById("vista");
const menu = document.getElementById("menu");
const aviso = document.getElementById("aviso");
let usuario = null, afiliado = null, esAdmin = false, registrando = false;

// ---------- utilidades ----------
// Crea elementos con textContent: lo que escribe un afiliado nunca se interpreta como código.
function h(etiqueta, props = {}, ...hijos) {
  const el = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k in el && typeof v !== "string") el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...hijos.flat().filter((x) => x != null && x !== false));
  return el;
}
const mostrar = (...nodos) => { vista.replaceChildren(...nodos.filter(Boolean)); scrollTo(0, 0); };
const pesos = (n) => (n ? "$" + n.toLocaleString("es-CO") + " al mes" : "Sin costo");
const fecha = (d) => d.toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });
const vigente = (a) => (a.plan !== "gratis" && a.vence > new Date() ? a.plan : "gratis");
const pendiente = (a) => ORDEN.indexOf(a.interes) > ORDEN.indexOf(vigente(a));
const peso = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.ceil(b / 1024) + " KB");

let reloj;
function avisar(texto) {
  aviso.textContent = texto;
  clearTimeout(reloj);
  reloj = setTimeout(() => (aviso.textContent = ""), 6000);
}

const ERRORES = {
  "auth/invalid-credential": "El correo o la clave no coinciden.",
  "auth/wrong-password": "El correo o la clave no coinciden.",
  "auth/user-not-found": "El correo o la clave no coinciden.",
  "auth/email-already-in-use": "Ese correo ya tiene cuenta. Entra o recupera tu clave.",
  "auth/weak-password": "Usa una clave más larga, de 8 caracteres o más.",
  "auth/invalid-email": "Revisa el correo, parece mal escrito.",
  "auth/too-many-requests": "Hubo muchos intentos. Espera unos minutos y vuelve a probar.",
  "auth/network-request-failed": "No hay conexión. Revisa tu internet.",
  "auth/user-disabled": "Esta cuenta está desactivada. Escríbenos.",
  "permission-denied": "Tu cuenta no tiene permiso para esto.",
  "resource-exhausted": "Hoy se alcanzó el límite de descargas. Vuelve a intentar mañana.",
};
const explicar = (e) => ERRORES[e.code] ?? (e.code ? "Algo falló. Intenta de nuevo en un momento." : e.message);

// Ejecuta una acción con el botón bloqueado y muestra el error si falla.
async function hacer(boton, accion, alFallar = avisar) {
  boton.disabled = true;
  try { await accion(); } catch (e) { console.error(e); alFallar(explicar(e)); } finally { boton.disabled = false; }
}
function formulario(alEnviar, ...hijos) {
  const error = h("p", { class: "error", role: "alert" });
  return h("form", {
    class: "pila",
    onsubmit: (ev) => {
      ev.preventDefault();
      error.textContent = "";
      hacer(ev.submitter ?? ev.target.querySelector("[type=submit]"), () => alEnviar(new FormData(ev.target), ev.target), (t) => (error.textContent = t));
    },
  }, ...hijos.slice(0, -1), error, hijos.at(-1));
}
const campo = (texto, name, props = {}) => h("label", {}, texto, h("input", { id: name, name, required: true, ...props }));
const opcionPlan = (p) => h("option", { value: p }, `${PLANES[p].nombre} (${pesos(PLANES[p].precio)})`);

// ---------- entrar y crear cuenta ----------
function verAcceso(modo = "entrar") {
  const correo = () => campo("Correo", "correo", { type: "email", autocomplete: "email" });
  const cambiar = (texto, destino) => h("button", { type: "button", class: "texto", onclick: () => verAcceso(destino) }, texto);
  const formas = {
    entrar: () => [
      h("h2", {}, "Entra a tu cuenta"),
      formulario((d) => servicio.entrar(d.get("correo").trim(), d.get("clave")),
        correo(), campo("Clave", "clave", { type: "password", autocomplete: "current-password" }),
        h("button", { type: "submit", class: "principal" }, "Entrar")),
      h("div", { class: "fila" }, cambiar("Crear cuenta", "crear"), cambiar("Olvidé mi clave", "recuperar")),
    ],
    crear: () => [
      h("h2", {}, "Crea tu cuenta"),
      formulario(crearCuenta,
        campo("Nombre completo", "nombre", { autocomplete: "name", minlength: "2", maxlength: "80" }), correo(),
        campo("Clave (8 caracteres o más)", "clave", { type: "password", minlength: "8", autocomplete: "new-password" }),
        h("label", {}, "Plan que te interesa", h("select", { id: "interes", name: "interes" }, ORDEN.map(opcionPlan))),
        autorizacion(), h("button", { type: "submit", class: "principal" }, "Crear cuenta")),
      h("div", { class: "fila" }, cambiar("Ya tengo cuenta", "entrar")),
    ],
    recuperar: () => [
      h("h2", {}, "Recupera tu clave"),
      h("p", { class: "suave" }, "Te enviaremos un enlace para crear una clave nueva."),
      formulario(async (d) => {
        await servicio.recuperar(d.get("correo").trim());
        verAcceso();
        avisar("Si el correo tiene cuenta, el enlace llega en unos minutos. Mira también en no deseados.");
      }, correo(), h("button", { type: "submit", class: "principal" }, "Enviar enlace")),
      h("div", { class: "fila" }, cambiar("Volver", "entrar")),
    ],
  };
  menu.replaceChildren();
  mostrar(h("section", { class: "banda acceso" },
    h("div", { class: "pila" },
      h("h1", {}, "Tu material contable, en un solo lugar"),
      h("p", { class: "suave" }, "Entra con tu correo y tu clave para descargar las plantillas, guías y grabaciones de tu plan."),
      h("ul", { class: "planes" }, ORDEN.map((p) =>
        h("li", {}, h("b", {}, PLANES[p].nombre), h("b", {}, pesos(PLANES[p].precio)), h("span", {}, PLANES[p].incluye))))),
    h("div", { class: "formulario pila" }, formas[modo]())));
}
const autorizacion = () => h("label", { class: "casilla" },
  h("input", { type: "checkbox", id: "autoriza", required: true }),
  h("span", {}, "Autorizo a El Parche Contable a tratar mis datos personales para gestionar mi cuenta y mi membresía, y a transmitirlos a sus encargados, incluido Google (Firebase), con servidores en Estados Unidos. Puedo conocer, corregir o borrar mis datos y retirar esta autorización cuando quiera. ",
    CONFIG.politicaDatos && h("a", { href: CONFIG.politicaDatos, target: "_blank", rel: "noopener" }, "Ver política de datos")));

async function crearCuenta(d) {
  registrando = true;
  try {
    await servicio.registrar({
      nombre: d.get("nombre").trim(), correo: d.get("correo").trim(), clave: d.get("clave"), interes: d.get("interes"),
    });
  } finally {
    registrando = false;
    if (usuario) await cargar();
  }
}

// Si el registro se cortó a la mitad, la cuenta existe pero faltan los datos.
function verCompletar() {
  mostrar(h("section", { class: "banda acceso" }, h("div", { class: "formulario pila" },
    h("h2", {}, "Termina tu registro"),
    formulario(async (d) => {
      await servicio.crearPerfil({ nombre: d.get("nombre").trim(), interes: d.get("interes") });
      await cargar();
    }, campo("Nombre completo", "nombre", { minlength: "2", maxlength: "80" }),
      h("label", {}, "Plan que te interesa", h("select", { id: "interes", name: "interes" }, ORDEN.map(opcionPlan))),
      autorizacion(), h("button", { type: "submit", class: "principal" }, "Guardar")))));
}

function verVerificar() {
  mostrar(h("section", { class: "banda acceso" }, h("div", { class: "formulario pila" },
    h("h2", {}, "Confirma tu correo"),
    h("p", {}, `Enviamos un enlace a ${usuario.correo}. Ábrelo y vuelve aquí. Si no lo ves, mira en no deseados.`),
    h("div", { class: "fila" },
      h("button", { class: "principal", onclick: (e) => hacer(e.target, async () => {
        usuario = await servicio.refrescar();
        if (usuario.verificado) await cargar(); else avisar("Todavía no aparece confirmado. Abre el enlace del correo.");
      }) }, "Ya lo confirmé"),
      h("button", { onclick: (e) => hacer(e.target, async () => { await servicio.reenviarVerificacion(); avisar("Enlace enviado."); }) }, "Enviar de nuevo"),
      h("button", { class: "texto", onclick: (e) => hacer(e.target, async () => { await servicio.salir(); verAcceso("crear"); }) }, "Me equivoqué de correo")))));
}

// ---------- zona del afiliado ----------
async function verMaterial() {
  marcar("material");
  const materiales = await servicio.materiales();
  const plan = vigente(afiliado), nivel = ORDEN.indexOf(plan);
  const abierto = (m) => m.planes.includes(plan);
  const minimo = (m) => ORDEN.find((p) => m.planes.includes(p));
  // El material de un plan inferior al propio no se muestra: ya está incluido en la biblioteca completa.
  const visibles = materiales.filter((m) => abierto(m) || ORDEN.indexOf(minimo(m)) > nivel);
  const vencido = afiliado.plan !== "gratis" && plan === "gratis";

  mostrar(
    h("section", { class: "banda saludo" },
      h("div", { class: "pila" }, h("h1", {}, `Hola, ${afiliado.nombre.split(" ")[0]}`),
        h("p", {}, `Tienes ${visibles.filter(abierto).length} materiales disponibles con tu plan.`)),
      h("div", { class: "credencial " + plan },
        h("div", { class: "marca" }, h("img", { src: document.querySelector("header img").src, alt: "", width: "44", height: "44" }), h("b", {}, "El Parche Contable")),
        h("div", {}, h("strong", {}, afiliado.nombre), `Plan ${PLANES[plan].nombre}`,
          plan !== "gratis" && h("div", {}, `Hasta el ${fecha(afiliado.vence)}`)))),
    vencido && h("section", { class: "banda mensaje" }, h("h2", {}, `Tu plan ${PLANES[afiliado.plan].nombre} venció el ${fecha(afiliado.vence)}`),
      h("p", {}, "Renueva para volver a abrir tu material."), pago(afiliado.plan, true)),
    !vencido && pendiente(afiliado) && h("section", { class: "banda mensaje" },
      h("h2", {}, `Activa tu plan ${PLANES[afiliado.interes].nombre}`), pago(afiliado.interes)),
    h("section", { class: "banda" }, h("h2", {}, "Biblioteca"),
      visibles.length ? porCategoria(visibles, (m) => filaMaterial(m, abierto(m), PLANES[minimo(m)].nombre, minimo(m)))
        : h("p", { class: "suave" }, "Todavía no hay material publicado.")));
}

function porCategoria(materiales, fila) {
  const nombres = [...new Set([...CATEGORIAS, ...materiales.map((m) => m.categoria)])];
  return nombres.map((c) => {
    const propios = materiales.filter((m) => m.categoria === c).sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));
    return propios.length > 0 && h("div", { class: "grupo" }, h("h3", {}, c), h("ul", { class: "lista" }, propios.map(fila)));
  }).filter(Boolean);
}

function filaMaterial(m, abierto, nombrePlan, plan) {
  return h("li", { class: abierto ? "" : "cerrado" },
    h("div", {}, h("h3", {}, m.titulo), m.descripcion && h("p", {}, m.descripcion)),
    abierto
      ? h("button", { "aria-label": `Abrir ${m.titulo}`, onclick: (e) => hacer(e.target, () => abrir(m)) },
        m.tipo === "enlace" ? "Ver" : `Descargar (${peso(m.tamano)})`)
      : h("button", { class: "texto", onclick: (e) => hacer(e.target, async () => {
        await servicio.pedirPlan(plan);
        await cargar();
      }) }, `Pedir plan ${nombrePlan}`));
}

async function abrir(m) {
  const r = await servicio.abrir(m);
  if (r.url) return mostrarEnlace(m, r.url);
  const url = URL.createObjectURL(r.archivo);
  h("a", { href: url, download: m.archivo }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
// El navegador bloquea las ventanas que se abren solas, por eso se ofrece el enlace.
function mostrarEnlace(m, url) {
  aviso.replaceChildren(h("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, `Abrir «${m.titulo}»`));
  clearTimeout(reloj);
}

// El soporte (carné o certificado) se pide al activar el plan, no en cada renovación, y llega por WhatsApp.
function pago(plan, renueva = false) {
  const { nombre, precio, soporte } = PLANES[plan];
  const adjunto = !renueva && soporte ? ` y ${soporte}` : "";
  const texto = encodeURIComponent(`Hola, soy ${afiliado.nombre} (${afiliado.correo}). Envío el comprobante del plan ${nombre}${adjunto.replace(" tu ", " mi ")}.`);
  return h("div", { class: "pila" },
    h("p", {}, `Paga ${pesos(precio)} por Nequi${CONFIG.nequi ? ` al ${CONFIG.nequi}` : ""} y envíanos por WhatsApp el comprobante${adjunto}. Activamos tu acceso cuando confirmemos ${adjunto ? "los dos" : "el pago"}.`),
    CONFIG.whatsapp && h("a", { class: "boton principal", href: `https://wa.me/${CONFIG.whatsapp}?text=${texto}`, target: "_blank", rel: "noopener" }, "Enviar comprobante por WhatsApp"));
}

// ---------- administración: afiliados ----------
async function verAfiliados() {
  marcar("afiliados");
  // La cuenta de la administradora no es un afiliado: no se lista ni se cuenta.
  const todos = (await servicio.afiliados()).filter((a) => a.uid !== usuario.uid);
  const pronto = new Date(Date.now() + 7 * 864e5);
  const filtros = {
    todos: ["Todos", () => true],
    pendientes: ["Por activar o renovar", pendiente],
    vencen: ["Vencen en 7 días", (a) => vigente(a) !== "gratis" && a.vence < pronto],
    vencidos: ["Vencidos", (a) => a.plan !== "gratis" && vigente(a) === "gratis"],
  };
  const lista = h("ul", { class: "lista" });
  const buscar = h("input", { id: "buscar", type: "search", oninput: pintar });
  const filtro = h("select", { id: "filtro", onchange: pintar }, Object.entries(filtros).map(([k, [t]]) => h("option", { value: k }, t)));
  function pintar() {
    const q = buscar.value.trim().toLowerCase();
    const r = todos.filter((a) => filtros[filtro.value][1](a) && `${a.nombre} ${a.correo}`.toLowerCase().includes(q))
      .sort((a, b) => pendiente(b) - pendiente(a) || a.nombre.localeCompare(b.nombre, "es"));
    lista.replaceChildren(...(r.length ? r.map(filaAfiliado) : [h("li", {}, "No hay afiliados con ese filtro.")]));
  }
  pintar();
  const cuenta = (p) => todos.filter((a) => a.activo && vigente(a) === p).length;
  // Todo cambio de plan vuelve a abrir esta vista, así que el número público se actualiza aquí.
  servicio.publicarContador(cuenta("estudiante") + cuenta("profesional"))
    .catch((e) => { console.error(e); avisar("No se pudo actualizar el contador público de afiliados."); });
  const cifra = (n, t) => h("div", {}, h("b", {}, String(n)), t);
  mostrar(h("section", { class: "banda" }, h("h1", {}, "Afiliados"),
    h("div", { class: "cifras" }, cifra(todos.filter(pendiente).length, "por activar o renovar"), ORDEN.map((p) => cifra(cuenta(p), `en plan ${PLANES[p].nombre}`))),
    h("div", { class: "dos" }, h("label", {}, "Buscar por nombre o correo", buscar), h("label", {}, "Mostrar", filtro)),
    h("div", { class: "grupo" }, lista)));
}

function filaAfiliado(a) {
  const plan = vigente(a);
  const guardar = (e, cambios, texto) => hacer(e.target, async () => {
    await servicio.guardarAfiliado(a.uid, cambios);
    await verAfiliados();
    avisar(texto);
  });
  const elegido = h("select", { "aria-label": `Plan para ${a.nombre}` }, ["estudiante", "profesional"].map((p) =>
    h("option", { value: p, selected: p === (pendiente(a) ? a.interes : a.plan) }, PLANES[p].nombre)));
  const activar = (meses) => (e) => {
    const nuevo = elegido.value;
    // Si renueva el mismo plan antes de vencer, los meses se suman a los que le quedan.
    const vence = new Date(plan === nuevo ? a.vence : Date.now());
    const dia = vence.getDate();
    vence.setMonth(vence.getMonth() + meses);
    if (vence.getDate() !== dia) vence.setDate(0);
    guardar(e, { plan: nuevo, interes: nuevo, vence, activo: true }, `${a.nombre} tiene plan ${PLANES[nuevo].nombre} hasta el ${fecha(vence)}.`);
  };
  return h("li", { class: "persona" },
    h("div", {}, h("h3", {}, a.nombre), h("p", {}, a.correo),
      h("div", { class: "fila" },
        h("span", { class: "etiqueta" }, plan === "gratis" ? "Gratis" : `${PLANES[plan].nombre} hasta el ${fecha(a.vence)}`),
        a.plan !== "gratis" && plan === "gratis" && h("span", { class: "etiqueta alerta" }, `${PLANES[a.plan].nombre} venció el ${fecha(a.vence)}`),
        pendiente(a) && a.interes !== a.plan && h("span", { class: "etiqueta alerta" }, `Pidió ${PLANES[a.interes].nombre}`),
        !a.activo && h("span", { class: "etiqueta alerta" }, "Suspendido"))),
    h("div", { class: "fila" }, elegido,
      h("button", { class: "principal", onclick: activar(1) }, "Activar 1 mes"),
      h("button", { onclick: activar(12) }, "1 año"),
      plan !== "gratis" && h("button", { class: "texto", onclick: (e) => guardar(e, { plan: "gratis", interes: "gratis", vence: null }, `${a.nombre} volvió al plan Gratis.`) }, "Quitar plan"),
      h("button", { class: "texto peligro", onclick: (e) => guardar(e, { activo: !a.activo }, a.activo ? `${a.nombre} ya no puede abrir material.` : `${a.nombre} puede entrar de nuevo.`) }, a.activo ? "Suspender" : "Reactivar")));
}

// ---------- administración: material ----------
const casillasPlan = (marcados, name, alCambiar) => ORDEN.map((p) => h("label", { class: "casilla" },
  h("input", { type: "checkbox", name, value: p, checked: marcados.includes(p), ...(alCambiar && { onchange: alCambiar }) }), PLANES[p].nombre));

async function verPublicar() {
  marcar("publicar");
  const materiales = await servicio.materialesAdmin();
  mostrar(
    h("section", { class: "banda subir" }, h("h1", {}, "Publicar material"),
      formulario(publicar,
        h("label", {}, "Archivos (puedes elegir varios)", h("input", { type: "file", id: "archivos", name: "archivos", multiple: true })),
        campo("O un enlace, por ejemplo la grabación de un taller", "url", { type: "url", required: false, pattern: "https://.*", placeholder: "https://" }),
        h("div", { class: "dos" },
          campo("Título (vacío: usa el nombre del archivo)", "titulo", { required: false, maxlength: "120" }),
          h("label", {}, "Categoría", h("select", { id: "categoria", name: "categoria", required: true }, h("option", { value: "" }, "Elige una"), CATEGORIAS.map((c) => h("option", {}, c))))),
        campo("Descripción corta", "descripcion", { required: false, maxlength: "200" }),
        h("fieldset", {}, h("legend", {}, "¿Qué planes lo pueden abrir?"), h("div", { class: "fila" }, casillasPlan([], "planes"))),
        h("button", { type: "submit", class: "principal" }, "Publicar"))),
    seccionPaquete(materiales),
    h("section", { class: "banda" }, h("h2", {}, "Material publicado"),
      materiales.length ? porCategoria(materiales, filaPublicada) : h("p", { class: "suave" }, "Aún no has publicado nada.")));
}

async function publicar(d, form) {
  const archivos = d.getAll("archivos").filter((f) => f.size), url = d.get("url").trim(), planes = d.getAll("planes");
  const titulo = d.get("titulo").trim();
  if (!archivos.length === !url) throw new Error("Elige archivos o escribe un enlace, uno de los dos.");
  if (url && !titulo) throw new Error("Escribe un título para el enlace.");
  if (!planes.length) throw new Error("Marca al menos un plan.");
  const grande = archivos.find((f) => f.size > MAXIMO_ARCHIVO);
  if (grande) throw new Error(`«${grande.name}» pesa ${peso(grande.size)}. El máximo es ${peso(MAXIMO_ARCHIVO)}.`);
  const base = { descripcion: d.get("descripcion").trim(), categoria: d.get("categoria"), planes };
  const boton = form.querySelector("[type=submit]");
  try {
    if (url) await servicio.publicar({ ...base, titulo, url });
    for (const [i, archivo] of archivos.entries()) {
      const nombre = archivos.length === 1 && titulo ? titulo
        : archivo.name.replace(/\.[^.]+$/, "").replace(/^El_Parche_Contable_/, "").replaceAll("_", " ");
      await servicio.publicar({ ...base, titulo: nombre, archivo },
        (x) => (boton.textContent = `Subiendo ${i + 1} de ${archivos.length}: ${Math.round(x * 100)} %`));
    }
  } finally { boton.textContent = "Publicar"; }
  await verPublicar();
  avisar("Material publicado.");
}

// Un paquete trae muchos archivos con su categoría y sus planes ya definidos en indice.json.
function seccionPaquete(materiales) {
  const revision = h("div", { "aria-live": "polite" });
  const elegir = h("input", { type: "file", id: "paquete", accept: ".zip", onchange: (e) => {
    revision.replaceChildren();
    const [zip] = e.target.files;
    if (!zip) return;
    hacer(e.target, async () => {
      const plan = (await leerPaquete(zip, ORDEN, CATEGORIAS)).map((nuevo) => {
        const previos = materiales.filter((m) => m.archivo === nuevo.archivo.name);
        return { nuevo, previos, igual: previos.find((m) => m.listo && m.huella === nuevo.huella) };
      });
      revision.replaceChildren(revisionPaquete(plan));
    }, (t) => revision.replaceChildren(h("p", { class: "error", role: "alert" }, t)));
  } });
  return h("section", { class: "banda" }, h("h2", {}, "Subir un paquete preparado"),
    h("p", { class: "suave" }, "Elige el .zip sin descomprimirlo. Verás la lista antes de publicar."),
    h("div", { class: "pila" }, h("label", {}, "Paquete .zip", elegir), revision));
}

function revisionPaquete(plan) {
  const estado = ({ previos, igual }) => (igual ? "Ya está publicado" : previos.length ? "Reemplaza la versión anterior" : "Nuevo");
  const boton = h("button", { class: "principal", onclick: () => hacer(boton, () => publicarPaquete(plan, boton)) },
    `Publicar ${plan.length} ${plan.length === 1 ? "archivo" : "archivos"}`);
  return h("div", { class: "pila" },
    h("ul", { class: "lista" }, plan.map((x) => h("li", {},
      h("div", {}, h("h3", {}, x.nuevo.titulo), h("p", {}, `${x.nuevo.categoria}. ${x.nuevo.planes.map((p) => PLANES[p].nombre).join(", ")}`)),
      h("span", { class: x.previos.length && !x.igual ? "etiqueta alerta" : "etiqueta" }, estado(x))))),
    h("p", { class: "suave" }, "No cierres esta página mientras sube. Las versiones anteriores se borran cuando la nueva ya quedó publicada."),
    boton);
}

// Si se corta a la mitad, al elegir el paquete otra vez solo sube lo que falta.
async function publicarPaquete(plan, boton) {
  try {
    for (const [i, { nuevo, previos, igual }] of plan.entries()) {
      const { titulo, descripcion, categoria, planes } = nuevo;
      if (igual) await servicio.cambiarMaterial(igual.id, { titulo, descripcion, categoria, planes });
      else await servicio.publicar(nuevo, (x) => (boton.textContent = `Subiendo ${i + 1} de ${plan.length}: ${Math.round(x * 100)} %`));
      for (const m of previos) if (m !== igual) await servicio.borrarMaterial(m.id);
    }
  } catch (e) {
    boton.textContent = "Se detuvo. Elige el paquete otra vez para continuar";
    throw e;
  }
  await verPublicar();
  avisar("Paquete publicado.");
}

function filaPublicada(m) {
  const categoria = h("select", {
    "aria-label": `Categoría de ${m.titulo}`,
    onchange: (e) => hacer(e.target, async () => {
      await servicio.cambiarMaterial(m.id, { categoria: e.target.value });
      await verPublicar();
      avisar("Cambio guardado.");
    }, (t) => { e.target.value = m.categoria; avisar(t); }),
  }, CATEGORIAS.map((c) => h("option", { selected: c === m.categoria }, c)));
  const fila = h("li", { class: "persona" },
    h("div", {}, h("h3", {}, m.titulo), h("p", {}, m.tipo === "enlace" ? "Enlace" : `${m.archivo}, ${peso(m.tamano)}`),
      !m.listo && h("span", { class: "etiqueta alerta" }, "Quedó incompleto: bórralo y súbelo de nuevo")),
    h("div", { class: "fila" }, categoria, casillasPlan(m.planes, "p-" + m.id, async (e) => {
      const planes = [...fila.querySelectorAll("input:checked")].map((c) => c.value);
      if (!planes.length) { e.target.checked = true; return avisar("Debe quedar al menos un plan."); }
      const antes = !e.target.checked;
      await hacer(e.target, async () => { await servicio.cambiarMaterial(m.id, { planes }); avisar("Cambio guardado."); },
        (t) => { e.target.checked = antes; avisar(t); });
    }),
      h("button", { class: "texto peligro", onclick: (e) => {
        if (!e.target.dataset.seguro) { e.target.dataset.seguro = "1"; e.target.textContent = "¿Borrar del todo?"; return; }
        hacer(e.target, async () => { await servicio.borrarMaterial(m.id); await verPublicar(); avisar("Material borrado."); });
      } }, "Borrar")));
  return fila;
}

// ---------- inicio ----------
function marcar(actual) {
  const ir = (id, texto, ver) => h("button", { class: "texto", "aria-current": String(id === actual), onclick: (e) => hacer(e.target, ver) }, texto);
  menu.replaceChildren(...[
    ir("material", "Mi material", verMaterial),
    esAdmin && ir("afiliados", "Afiliados", verAfiliados),
    esAdmin && ir("publicar", "Publicar", verPublicar),
    h("button", { onclick: () => servicio.salir() }, "Salir"),
  ].filter(Boolean));
}

async function cargar() {
  ({ afiliado, esAdmin } = await servicio.perfil());
  marcar();
  if (!afiliado) return verCompletar();
  if (esAdmin) return verAfiliados();
  if (!usuario.verificado) return verVerificar();
  if (!afiliado.activo) {
    return mostrar(h("section", { class: "banda mensaje" }, h("h1", {}, "Tu cuenta está suspendida"), h("p", {}, "Escríbenos para revisarla.")));
  }
  return verMaterial();
}

servicio.observar(async (u) => {
  usuario = u;
  if (registrando) return;
  aviso.textContent = "";
  try { if (u) await cargar(); else verAcceso(); } catch (e) {
    console.error(e);
    mostrar(h("section", { class: "banda pila" }, h("h2", {}, "No pudimos cargar tu cuenta"), h("p", {}, explicar(e)),
      h("div", {}, h("button", { onclick: () => location.reload() }, "Intentar de nuevo"))));
  }
});
