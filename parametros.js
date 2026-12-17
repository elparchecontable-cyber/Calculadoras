// Valores legales por año. Actualice aquí cuando salgan los decretos y resoluciones.
const PARAM = {
  2026: { smmlv: 1750905, aux: 249095, uvt: 52374, fuente: "Decreto 0159 de 2026 y Res. DIAN 000238 de 2025" },
  2027: { smmlv: 1927746, aux: 294254, uvt: 55673, provisional: true,
          fuente: "SMMLV y auxilio: acuerdo de concertación del 15-dic-2026, pendiente de decreto. UVT: proyecto de resolución DIAN del 25-nov-2026." },
};
const ACTUALIZADO = "17 de diciembre de 2026";

const pesos = (n) => "$ " + Math.round(n).toLocaleString("es-CO");
const ceilTo = (x, m) => Math.ceil(Math.round(x / m * 1e6) / 1e6) * m;
const num = (id) => { const v = String(document.getElementById(id).value).replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", "."); return parseFloat(v) || 0; };
const val = (id) => document.getElementById(id).value;
// Redondeo de valores en UVT (art. 868 ET)
function redondeo868(x) { if (x >= 10000) return Math.round(x / 1000) * 1000; if (x >= 100) return Math.round(x / 100) * 100; return Math.round(x / 10) * 10; }
function avisoAnio(y, el) {
  const p = PARAM[y]; if (!p) return;
  document.getElementById(el).innerHTML = p.provisional
    ? `<div class="warn">Valores de ${y} provisionales. ${p.fuente}</div>`
    : `<div class="note">Valores de ${y}: ${p.fuente}.</div>`;
}
function fila(c, v, how = "", cls = "") { return `<tr class="${cls}"><td>${c}</td><td class="v">${v}</td><td class="how">${how}</td></tr>`; }
function tabla(rows) { return `<table><tr><th>Concepto</th><th style="text-align:right">Valor</th><th>Cómo se calculó</th></tr>${rows.join("")}</table>`; }
// Formatea los campos de dinero mientras se escribe
document.addEventListener("input", (e) => {
  if (e.target.classList && e.target.classList.contains("money")) {
    const digits = e.target.value.replace(/\D/g, "");
    e.target.value = digits ? parseInt(digits, 10).toLocaleString("es-CO") : "";
  }
});
