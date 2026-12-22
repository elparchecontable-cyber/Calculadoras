// Comprueba en el emulador de Firestore que nadie abre material de un plan que no tiene.
import { readFileSync } from "node:fs";
import { after, before, beforeEach, test } from "node:test";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import {
  collection, deleteDoc, doc, getDoc, getDocs, orderBy, query, serverTimestamp, setDoc, Timestamp, updateDoc, where,
} from "firebase/firestore";

let entorno;
const dias = (n) => Timestamp.fromMillis(Date.now() + n * 864e5);
const como = (uid, verificado = true) =>
  entorno.authenticatedContext(uid, { email: `${uid}@ejemplo.com`, email_verified: verificado }).firestore();
const partes = (db, id) => getDocs(query(collection(db, "materiales", id, "partes"), orderBy("n")));

before(async () => {
  entorno = await initializeTestEnvironment({
    projectId: "demo-parche",
    firestore: { rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8") },
  });
});
after(() => entorno.cleanup());
beforeEach(async () => {
  await entorno.clearFirestore();
  await entorno.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    const gente = {
      gratis: ["gratis", null], estudiante: ["estudiante", dias(10)], profesional: ["profesional", dias(10)],
      vencida: ["profesional", dias(-1)], sinfecha: ["profesional", null], suspendida: ["profesional", dias(10), false],
      jefa: ["gratis", null],
    };
    for (const [uid, [plan, vence, activo = true]] of Object.entries(gente)) {
      await setDoc(doc(db, "afiliados", uid), { nombre: uid, correo: `${uid}@ejemplo.com`, interes: "gratis", plan, vence, activo });
    }
    await setDoc(doc(db, "admins", "jefa"), {});
    const material = {
      muestra: ["gratis"], boletin: ["gratis", "estudiante", "profesional"],
      nomina: ["estudiante", "profesional"], contrato: ["profesional"],
    };
    for (const [id, planes] of Object.entries(material)) {
      await setDoc(doc(db, "materiales", id), { titulo: id, planes, listo: true });
      await setDoc(doc(db, "materiales", id, "partes", "0"), { n: 0, url: "https://ejemplo.com" });
    }
    await setDoc(doc(db, "materiales", "oculto"), { titulo: "oculto", planes: ["profesional"], listo: false });
    await setDoc(doc(db, "materiales", "oculto", "partes", "0"), { n: 0 });
  });
});

const TODO = ["muestra", "boletin", "nomina", "contrato", "oculto"];
const PERMITIDO = {
  gratis: ["muestra", "boletin"], estudiante: ["boletin", "nomina"], profesional: ["boletin", "nomina", "contrato"],
  vencida: ["muestra", "boletin"], sinfecha: ["muestra", "boletin"], suspendida: [], inexistente: [], jefa: TODO,
};
for (const [uid, permitido] of Object.entries(PERMITIDO)) {
  test(`${uid} abre solo: ${permitido.join(", ") || "nada"}`, async () => {
    for (const id of TODO) {
      const comprobar = permitido.includes(id) ? assertSucceeds : assertFails;
      await comprobar(partes(como(uid), id));
      await comprobar(getDoc(doc(como(uid), "materiales", id, "partes", "0")));
    }
  });
}
test("sin sesión no se ve nada", async () => {
  const db = entorno.unauthenticatedContext().firestore();
  for (const id of TODO) { await assertFails(partes(db, id)); await assertFails(getDoc(doc(db, "materiales", id))); }
  await assertFails(getDocs(collection(db, "afiliados")));
});
test("sin confirmar el correo no se abre material", () => assertFails(partes(como("profesional", false), "contrato")));
test("la lista muestra títulos, pero no lo que está a medio subir", async () => {
  await assertSucceeds(getDocs(query(collection(como("gratis"), "materiales"), where("listo", "==", true))));
  await assertFails(getDocs(collection(como("gratis"), "materiales")));
});
test("nadie se sube de plan, se reactiva ni se vuelve administradora", async () => {
  const db = como("gratis");
  for (const cambio of [{ plan: "profesional" }, { vence: dias(99) }, { activo: true, plan: "estudiante" }, { correo: "x@x.co" }, { interes: "otro" }]) {
    await assertFails(updateDoc(doc(db, "afiliados", "gratis"), cambio));
  }
  await assertFails(updateDoc(doc(como("suspendida"), "afiliados", "suspendida"), { activo: true }));
  await assertFails(setDoc(doc(db, "admins", "gratis"), {}));
  await assertFails(deleteDoc(doc(db, "afiliados", "gratis")));
  await assertSucceeds(updateDoc(doc(db, "afiliados", "gratis"), { interes: "profesional" }));
});
test("una cuenta nueva solo puede nacer en plan gratis", async () => {
  const db = como("nueva");
  const datos = {
    nombre: "Nueva", correo: "nueva@ejemplo.com", interes: "profesional", plan: "gratis", vence: null, activo: true,
    creado: serverTimestamp(), autorizaDatos: serverTimestamp(),
  };
  for (const trampa of [{ plan: "profesional" }, { vence: dias(30) }, { correo: "otra@ejemplo.com" }, { extra: 1 }]) {
    await assertFails(setDoc(doc(db, "afiliados", "nueva"), { ...datos, ...trampa }));
  }
  await assertFails(setDoc(doc(db, "afiliados", "ajena"), datos));
  await assertSucceeds(setDoc(doc(db, "afiliados", "nueva"), datos));
});
test("un afiliado no ve los datos de otros ni toca el material", async () => {
  const db = como("profesional");
  await assertFails(getDoc(doc(db, "afiliados", "gratis")));
  await assertFails(getDocs(collection(db, "afiliados")));
  await assertFails(updateDoc(doc(db, "materiales", "nomina"), { planes: ["gratis"] }));
  await assertFails(setDoc(doc(db, "materiales", "nomina", "partes", "1"), { n: 1 }));
});
test("el contador público lo lee cualquiera, pero solo lo cambia la administradora y solo con un número", async () => {
  const contador = (db) => doc(db, "publico", "contador");
  const visitante = entorno.unauthenticatedContext().firestore();
  await assertSucceeds(setDoc(contador(como("jefa")), { n: 12 }));
  await assertSucceeds(getDoc(contador(visitante)));
  for (const db of [visitante, como("profesional")]) await assertFails(setDoc(contador(db), { n: 999 }));
  for (const malo of [{ n: 1, nombre: "Ana" }, { n: -1 }, { n: "12" }]) await assertFails(setDoc(contador(como("jefa")), malo));
  await assertFails(getDocs(collection(visitante, "publico")));
});
test("los datos de la responsable los lee cualquiera y solo los cambia la administradora", async () => {
  const datos = (db) => doc(db, "publico", "responsable");
  const visitante = entorno.unauthenticatedContext().firestore();
  await assertSucceeds(setDoc(datos(como("jefa")), { nombre: "Prueba" }));
  await assertSucceeds(getDoc(datos(visitante)));
  for (const db of [visitante, como("profesional")]) await assertFails(setDoc(datos(db), { nombre: "Otra" }));
});
test("la administradora gestiona afiliados y material", async () => {
  const db = como("jefa");
  await assertSucceeds(getDocs(collection(db, "afiliados")));
  await assertSucceeds(updateDoc(doc(db, "afiliados", "gratis"), { plan: "estudiante", vence: dias(30) }));
  await assertSucceeds(partes(como("gratis"), "nomina"));
  await assertSucceeds(updateDoc(doc(db, "afiliados", "gratis"), { plan: "gratis", vence: null }));
  await assertFails(partes(como("gratis"), "nomina"));
});
