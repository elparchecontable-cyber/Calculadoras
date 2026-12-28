// Lee noticias.json y arma la página. Para publicar una noticia solo se cambia noticias.json.
(() => {
  const POR_PAGINA = 9;
  const TEMAS = ["Tributaria", "Laboral", "Contable", "Tecnología", "Análisis"];
  const $ = (id) => document.getElementById(id);
  let noticias = [], tema = "Todas", visibles = POR_PAGINA;

  const el = (tag, clase, texto) => {
    const e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto) e.textContent = texto;
    return e;
  };
  const fechaLarga = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });
  const enlace = (texto, url) => {
    const a = el("a", "", texto);
    if (/^https:\/\//.test(url)) { a.href = url; a.target = "_blank"; a.rel = "noopener"; }
    return a;
  };

  function tarjeta(n, destacada) {
    const art = el("article", "noticia" + (destacada ? " destacada" : ""));
    art.id = n.id;
    const meta = el("div", "meta");
    const fecha = el("time", "", fechaLarga(n.fecha));
    fecha.dateTime = n.fecha;
    meta.append(el("span", "tema", n.tema), fecha);
    const dl = el("dl");
    [["¿Qué cambió?", n.cambio], ["¿A quién le afecta?", n.afecta], ["¿Qué debes hacer?", n.hacer]]
      .forEach(([p, r]) => dl.append(el("dt", "", p), el("dd", "", r)));
    const pie = el("div", "pie");
    const url = location.href.split("#")[0] + "#" + n.id;
    pie.append(enlace("Fuente oficial: " + n.fuente, n.enlace),
      enlace("Compartir por WhatsApp", "https://wa.me/?text=" + encodeURIComponent(n.titulo + " " + url)));
    art.append(meta, el("h2", "", n.titulo), el("p", "", n.resumen), dl, pie);
    return art;
  }

  function pintar() {
    const lista = noticias.filter((n) => tema === "Todas" || n.tema === tema);
    const caja = el("div", "lista");
    lista.slice(0, visibles).forEach((n, i) => caja.append(tarjeta(n, i === 0)));
    $("noticias").replaceChildren(lista.length ? caja : el("p", "note", "Muy pronto publicaremos aquí las primeras noticias."));
    $("mas").hidden = lista.length <= visibles;
    $("filtros").replaceChildren(...["Todas", ...TEMAS.filter((t) => noticias.some((n) => n.tema === t))].map((t) => {
      const b = el("button", "", t);
      b.type = "button";
      b.setAttribute("aria-pressed", t === tema);
      b.onclick = () => {
        tema = t; visibles = POR_PAGINA; pintar();
        [...$("filtros").children].find((x) => x.textContent === t).focus();
      };
      return b;
    }));
    $("filtros").hidden = !noticias.length;
  }

  $("mas").onclick = () => { visibles += POR_PAGINA; pintar(); };

  function irAlEnlace() {
    const id = decodeURIComponent(location.hash.slice(1));
    const i = noticias.findIndex((n) => n.id === id);
    if (i < 0) return;
    if (!$(id)) { tema = "Todas"; visibles = Math.max(visibles, i + 1); pintar(); }
    $(id).scrollIntoView();
  }
  window.addEventListener("hashchange", irAlEnlace);

  // El parámetro evita que el navegador muestre una copia guardada de otro día.
  fetch("noticias.json?d=" + Math.floor(Date.now() / 600000))
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((d) => {
      noticias = d.noticias.slice().sort((a, b) => b.fecha.localeCompare(a.fecha) || (b.destacada === true) - (a.destacada === true));
      if (d.actualizado) $("actualizado").textContent = "Última actualización: " + fechaLarga(d.actualizado) + ".";
      pintar();
      irAlEnlace();
    })
    .catch(() => $("noticias").replaceChildren(el("p", "warn", "No pudimos cargar las noticias. Recarga la página en unos minutos.")));
})();
