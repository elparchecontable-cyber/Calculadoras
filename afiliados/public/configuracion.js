// Datos que se muestran a los afiliados. No pongas aquí claves ni archivos: esta página es pública.
export const CONFIG = {
  nequi: "", // número o llave de Nequi para pagar, por ejemplo "300 000 0000"
  whatsapp: "", // número para recibir comprobantes, solo dígitos con indicativo: "573000000000"
  politicaDatos: "", // enlace a la política de datos publicada
  sitio: "https://elparchecontable.com",
};

export const PLANES = {
  gratis: { nombre: "Gratis", precio: 0, incluye: "Boletín tributario y plantillas de muestra" },
  estudiante: { nombre: "Estudiante", precio: 29900, incluye: "Biblioteca completa de plantillas y guías" },
  profesional: { nombre: "Profesional", precio: 49900, incluye: "Todo lo de Estudiante y modelos de contratos" },
};

export const ORDEN = ["gratis", "estudiante", "profesional"];

export const CATEGORIAS = [
  "Plantillas de muestra", "Nómina y laboral", "Impuestos nacionales", "ICA municipal",
  "Contabilidad y finanzas", "Guías", "Modelos de contratos", "Actualidad tributaria", "Talleres y grabaciones",
];
