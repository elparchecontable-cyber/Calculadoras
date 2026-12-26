// Versión de demostración: datos inventados en memoria, sin Firebase y sin seguridad real.
const MAXIMO_ARCHIVO = 20 * 1024 * 1024;
const servicio = (() => {
  const dias = (n) => new Date(Date.now() + n * 864e5);
  const persona = (uid, nombre, plan, vence, interes = plan, activo = true) =>
    ({ uid, nombre, correo: `${uid}@ejemplo.com`, plan, vence, interes, activo, creado: dias(-40) });
  let gente = [
    persona("ana", "Ana Torres", "gratis", null),
    persona("luis", "Luis Rojas", "estudiante", dias(24)),
    persona("marta", "Marta Díaz", "profesional", dias(5)),
    persona("camilo", "Camilo Peña", "gratis", null, "profesional"),
    persona("sara", "Sara Gómez", "gratis", null, "estudiante"),
    persona("jorge", "Jorge Ruiz", "estudiante", dias(-3)),
    persona("admin", "Administradora", "gratis", null),
  ];
  const M = 1048576, PAGOS = ["estudiante", "profesional"], TODOS = ["gratis", ...PAGOS];
  let n = 0;
  const m = (categoria, titulo, planes, tamano, descripcion = "", tipo = "archivo") =>
    ({ id: "m" + ++n, categoria, titulo, planes, tamano, descripcion, tipo, listo: true, archivo: titulo.replaceAll(" ", "_") + (tamano < 0.3 * M ? ".docx" : ".xlsx") });
  let material = [
    m("Plantillas de muestra", "Calendario tributario 2027", ["gratis"], 0.7 * M),
    m("Plantillas de muestra", "Conciliación bancaria", ["gratis"], 1.4 * M),
    m("Nómina y laboral", "Liquidación de nómina", PAGOS, 1.2 * M, "Devengados, deducciones, aportes y colilla de pago"),
    m("Nómina y laboral", "Liquidación de contrato", PAGOS, 0.7 * M, "Prestaciones, vacaciones e indemnización"),
    m("Impuestos nacionales", "Declaración de renta persona natural", PAGOS, 1.1 * M),
    m("Impuestos nacionales", "IVA", PAGOS, 1.2 * M),
    m("Impuestos nacionales", "Retención en la fuente", PAGOS, 0.9 * M),
    m("Contabilidad y finanzas", "Estados financieros NIIF para pymes", PAGOS, 1.8 * M),
    m("Contabilidad y finanzas", "Presupuesto y flujo de caja", PAGOS, 1.2 * M),
    m("Modelos de contratos", "Contrato a término fijo", ["profesional"], 0.19 * M, "Editable en Word"),
    m("Modelos de contratos", "Contrato de aprendizaje", ["profesional"], 0.19 * M, "Editable en Word"),
    m("Actualidad tributaria", "Boletín tributario N.º 1", TODOS, 0.1 * M),
  ];
  let yo = "admin", avisar;
  const quien = () => gente.find((g) => g.uid === yo);
  const sesion = () => quien() && { uid: yo, correo: quien().correo, verificado: true };
  const copia = (x) => x.map((y) => ({ ...y }));
  return {
    async cambiar(uid) { yo = uid; await avisar(sesion()); },
    observar(f) { avisar = f; f(sesion()); },
    async registrar({ nombre, correo, interes }) {
      yo = "nueva" + gente.length;
      gente.push({ ...persona(yo, nombre, "gratis", null, interes), correo });
      avisar(sesion());
    },
    async crearPerfil() {},
    async entrar(correo) {
      const g = gente.find((x) => x.correo === correo);
      if (!g) throw new Error("En esta demostración usa los botones de arriba para cambiar de persona.");
      await this.cambiar(g.uid);
    },
    async salir() { await this.cambiar(null); },
    async recuperar() {},
    async reenviarVerificacion() {},
    async refrescar() { return sesion(); },
    async perfil() { return { afiliado: { ...quien() }, esAdmin: yo === "admin" }; },
    async pedirPlan(interes) { quien().interes = interes; },
    async materiales() { return copia(material.filter((x) => x.listo)); },
    async abrir() { throw new Error("Es una demostración. En la versión real aquí se descarga el archivo."); },
    async afiliados() { return copia(gente.filter((g) => g.uid !== "admin")); },
    async guardarAfiliado(uid, cambios) { Object.assign(gente.find((g) => g.uid === uid), cambios); },
    async publicarContador() {},
    async publicar({ titulo, descripcion, categoria, planes, archivo, url, huella }) {
      material.push({ id: "m" + ++n, titulo, descripcion, categoria, planes, listo: true, tipo: url ? "enlace" : "archivo", archivo: archivo?.name, tamano: archivo?.size, huella });
    },
    async cambiarMaterial(id, cambios) { Object.assign(material.find((x) => x.id === id), cambios); },
    async materialesAdmin() { return copia(material); },
    async borrarMaterial(id) { material = material.filter((x) => x.id !== id); },
  };
})();
