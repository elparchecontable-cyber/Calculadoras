// Conexión con Firebase: cuentas, afiliados y material. Los permisos están en firestore.rules.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getAuth, connectAuthEmulator, onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut, sendEmailVerification, sendPasswordResetEmail,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  getFirestore, connectFirestoreEmulator, Bytes, Timestamp, collection, deleteDoc, doc, getDoc,
  getDocs, orderBy, query, serverTimestamp, setDoc, updateDoc, where,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// Un documento de Firestore admite hasta 1 MiB, así que cada archivo se guarda en partes.
const TAMANO_PARTE = 900 * 1024;
export const MAXIMO_ARCHIVO = 20 * 1024 * 1024;

// Firebase Hosting entrega esta configuración automáticamente.
const respuesta = await fetch("/__/firebase/init.json");
if (!respuesta.ok) throw new Error("La página no está publicada en Firebase Hosting.");
const app = initializeApp(await respuesta.json());
const auth = getAuth(app);
const db = getFirestore(app);
auth.languageCode = "es";
if (["localhost", "127.0.0.1"].includes(location.hostname)) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}

const sesion = (u) => u && { uid: u.uid, correo: u.email, verificado: u.emailVerified };
const afiliado = (d) => {
  const a = d.data();
  return { ...a, uid: d.id, vence: a.vence?.toDate() ?? null, creado: a.creado?.toDate() ?? null };
};

export const servicio = {
  observar: (aviso) => onAuthStateChanged(auth, (u) => aviso(sesion(u))),

  async registrar({ nombre, correo, clave, interes }) {
    await createUserWithEmailAndPassword(auth, correo, clave);
    await this.crearPerfil({ nombre, interes });
    await sendEmailVerification(auth.currentUser);
  },
  crearPerfil: ({ nombre, interes }) =>
    setDoc(doc(db, "afiliados", auth.currentUser.uid), {
      nombre, interes, correo: auth.currentUser.email, plan: "gratis", vence: null, activo: true,
      creado: serverTimestamp(), autorizaDatos: serverTimestamp(),
    }),
  entrar: (correo, clave) => signInWithEmailAndPassword(auth, correo, clave),
  salir: () => signOut(auth),
  recuperar: (correo) => sendPasswordResetEmail(auth, correo),
  reenviarVerificacion: () => sendEmailVerification(auth.currentUser),
  async refrescar() {
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    return sesion(auth.currentUser);
  },

  async perfil() {
    const { uid } = auth.currentUser;
    const [a, admin] = await Promise.all([getDoc(doc(db, "afiliados", uid)), getDoc(doc(db, "admins", uid))]);
    return { afiliado: a.exists() ? afiliado(a) : null, esAdmin: admin.exists() };
  },
  pedirPlan: (interes) => updateDoc(doc(db, "afiliados", auth.currentUser.uid), { interes }),

  async materiales() {
    const r = await getDocs(query(collection(db, "materiales"), where("listo", "==", true)));
    return r.docs.map((d) => ({ ...d.data(), id: d.id }));
  },
  async abrir(material) {
    const r = await getDocs(query(collection(db, "materiales", material.id, "partes"), orderBy("n")));
    const partes = r.docs.map((d) => d.data());
    if (material.tipo === "enlace") return { url: partes[0].url };
    const archivo = new Blob(partes.map((p) => p.datos.toUint8Array()), { type: "application/octet-stream" });
    if (archivo.size !== material.tamano) throw new Error("El archivo llegó incompleto. Intenta de nuevo.");
    return { archivo };
  },

  // Datos que la política de tratamiento muestra a cualquier visitante
  async responsable() {
    const r = await getDoc(doc(db, "publico", "responsable"));
    if (!r.exists()) throw new Error("Faltan los datos de la responsable.");
    return r.data();
  },
  guardarResponsable: (datos) => setDoc(doc(db, "publico", "responsable"), datos),

  // Panel de administración
  async afiliados() {
    const r = await getDocs(collection(db, "afiliados"));
    return r.docs.map(afiliado);
  },
  guardarAfiliado: (uid, cambios) =>
    updateDoc(doc(db, "afiliados", uid), {
      ...cambios, ...("vence" in cambios && { vence: cambios.vence && Timestamp.fromDate(cambios.vence) }),
    }),
  publicarContador: (n) => setDoc(doc(db, "publico", "contador"), { n }),
  async publicar({ titulo, descripcion, categoria, planes, archivo, url, huella = null }, avance = () => {}) {
    const ref = doc(collection(db, "materiales"));
    const base = { titulo, descripcion, categoria, planes, creado: serverTimestamp() };
    // Queda oculto (listo: false) hasta que se guardan todas sus partes.
    if (url) {
      await setDoc(ref, { ...base, tipo: "enlace", listo: false });
      await setDoc(doc(ref, "partes", "0"), { n: 0, url });
    } else {
      await setDoc(ref, { ...base, tipo: "archivo", archivo: archivo.name, tamano: archivo.size, huella, listo: false });
      const datos = new Uint8Array(await archivo.arrayBuffer());
      const total = Math.ceil(datos.length / TAMANO_PARTE);
      for (let n = 0; n < total; n++) {
        const parte = datos.subarray(n * TAMANO_PARTE, (n + 1) * TAMANO_PARTE);
        await setDoc(doc(ref, "partes", String(n)), { n, datos: Bytes.fromUint8Array(parte) });
        avance((n + 1) / total);
      }
    }
    await updateDoc(ref, { listo: true });
  },
  cambiarMaterial: (id, cambios) => updateDoc(doc(db, "materiales", id), cambios),
  async materialesAdmin() {
    const r = await getDocs(collection(db, "materiales"));
    return r.docs.map((d) => ({ ...d.data(), id: d.id }));
  },
  async borrarMaterial(id) {
    await updateDoc(doc(db, "materiales", id), { listo: false });
    const partes = await getDocs(collection(db, "materiales", id, "partes"));
    for (const p of partes.docs) await deleteDoc(p.ref);
    await deleteDoc(doc(db, "materiales", id));
  },
};
