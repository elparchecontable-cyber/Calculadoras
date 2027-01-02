# Zona de afiliados de El Parche Contable

Página con inicio de sesión donde cada afiliado abre solo el material de su plan: Gratis, Estudiante o Profesional. Es una versión de prueba, en el proyecto de Firebase `afiliados-parche-contable`.

## Cómo protege el material

- Las cuentas están en Firebase Authentication y el material en Cloud Firestore, dos servicios de Google.
- `firestore.rules` decide quién abre cada archivo. Se ejecuta en los servidores de Google, así que cambiar la página no sirve para saltárselo.
- Un plan pago deja de funcionar solo cuando llega su fecha de vencimiento.
- Este repositorio es público. **Nunca subas aquí plantillas, guías ni claves.** El material se sube desde el panel «Publicar».
- Lo que ninguna página puede evitar es que alguien comparta un archivo que ya descargó.

## Por qué así

Cloud Storage de Firebase exige el plan Blaze, con cuenta de facturación. Para no pedir tarjeta, cada archivo se guarda en Firestore en partes de 900 KB. El plan gratis incluye 1 GiB guardado, 10 GiB de descargas al mes, 50.000 lecturas al día y 150 correos de recuperación de clave al día. Al pasar un límite, el servicio se detiene hasta que se renueva el cupo, pero no cobra.

No se publica en GitHub Pages porque sus condiciones no permiten negocios en línea ni el envío de claves.

## Ponerla en marcha

1. En <https://console.firebase.google.com> crea un proyecto en el plan Spark (gratis).
2. En **Authentication**, activa «Correo electrónico/contraseña». En la política de contraseñas, exige 8 caracteres.
3. En **Firestore Database**, crea la base de datos `(default)`, edición Standard, en modo de producción.
4. Abre Cloud Shell (el ícono de terminal de la consola de Firebase), descarga este repositorio y publica:
   ```
   git clone https://github.com/elparchecontable-cyber/calculadoras.git
   bash calculadoras/afiliados/publicar.sh
   ```
   Para publicar cambios después: `git -C calculadoras pull` y otra vez `publicar.sh`.
5. Abre la página, crea tu cuenta y confirma tu correo.
6. En **Authentication > Usuarios**, copia tu «UID». En **Firestore**, crea la colección `admins` con un documento cuyo ID sea ese UID (sin campos). Al volver a entrar verás «Afiliados» y «Publicar».

## Uso diario

- **Activar a alguien:** cuando confirmes el pago por Nequi, entra a «Afiliados», elige el plan y pulsa «Activar 1 mes» o «1 año».
- **Quitar acceso:** «Quitar plan» lo devuelve a Gratis y «Suspender» cierra todo el material.
- **Subir material:** en «Publicar», elige los archivos, la categoría y los planes. Máximo 20 MB por archivo; los videos van como enlace.
- **Subir muchos archivos a la vez:** en «Subir un paquete preparado», elige un .zip con los archivos y un `indice.json`: `[{"archivo", "titulo", "descripcion", "categoria", "planes"}]`. Reemplaza los que tengan el mismo nombre de archivo.
- **Nequi, WhatsApp, precios y política de datos:** se cambian en `public/configuracion.js`.

## Pruebas y demostración

- `cd pruebas && npm install && npm test` comprueba los permisos en un simulador local (requiere Java 25).
- `node demo/armar.mjs demo.html` genera la demostración con datos inventados.

## Contador público de afiliados
`publico/contador` guarda solo un número: los afiliados activos con un plan pago vigente. El panel lo recalcula cada vez que se abre "Afiliados" o se activa, quita o suspende un plan. Cuando un plan vence, el número baja la próxima vez que se abra el panel, porque el plan gratis de Firebase no permite tareas automáticas.
`canva/contador.html` es el código que lo muestra en la página de Canva.

## Política de datos
`public/privacidad.html` sale de `legal/El_Parche_Contable_Politica_Datos_Personales.docx`, versión 1.2, en los archivos del proyecto. Los datos de la responsable (nombre, domicilio, direccion, correo, telefono, vigencia) se guardan en `publico/responsable`, no en este repositorio.
