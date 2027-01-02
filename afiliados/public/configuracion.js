// Datos que se muestran a los afiliados. No pongas aquí claves ni archivos: esta página es pública.
export const CONFIG = {
  nequi: "301 339 2970", // número para pagar
  whatsapp: "573013392970", // número para recibir comprobantes, solo dígitos con indicativo
  politicaDatos: "privacidad.html", // enlace a la política de datos publicada
  sitio: "https://elparchecontable.com",
};

export const PLANES = {
  gratis: { nombre: "Gratis", precio: 0, incluye: "Boletín tributario, calculadoras y plantillas de muestra" },
  estudiante: { nombre: "Estudiante", precio: 29900, incluye: "Biblioteca de plantillas, cuenta de cobro y 2 guías. Requiere carné o certificado de estudio",
    soporte: "una foto de tu carné o certificado de estudio" },
  profesional: { nombre: "Profesional", precio: 49900, incluye: "Todo lo de Estudiante, 4 contratos laborales editables y, pronto, material exclusivo y talleres pregrabados" },
};

export const ORDEN = ["gratis", "estudiante", "profesional"];

export const CATEGORIAS = [
  "Plantillas de muestra", "Nómina y laboral", "Impuestos nacionales", "ICA municipal",
  "Contabilidad y finanzas", "Desarrollo profesional", "Guías", "Modelos de contratos", "Actualidad tributaria", "Talleres y grabaciones",
];
