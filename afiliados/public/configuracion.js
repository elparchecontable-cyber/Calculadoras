// Datos que se muestran a los afiliados. No pongas aquí claves ni archivos: esta página es pública.
export const CONFIG = {
  nequi: "301 339 2970", // número para pagar
  whatsapp: "573013392970", // número para recibir comprobantes, solo dígitos con indicativo
  politicaDatos: "", // enlace a la política de datos publicada
  sitio: "https://elparchecontable.com",
};

export const PLANES = {
  gratis: { nombre: "Gratis", precio: 0, incluye: "Boletín tributario y plantillas de muestra" },
  estudiante: { nombre: "Estudiante", precio: 29900, incluye: "Biblioteca completa de plantillas y guías" },
  profesional: { nombre: "Profesional", precio: 49900, incluye: "Todo lo de Estudiante, material exclusivo y talleres pregrabados" },
};

export const ORDEN = ["gratis", "estudiante", "profesional"];

export const CATEGORIAS = [
  "Plantillas de muestra", "Nómina y laboral", "Impuestos nacionales", "ICA municipal",
  "Contabilidad y finanzas", "Guías", "Modelos de contratos", "Actualidad tributaria", "Talleres y grabaciones",
];
