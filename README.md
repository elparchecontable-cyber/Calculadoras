# Calculadoras web de El Parche Contable

Sitio estático (HTML, CSS y JavaScript) sin costo de alojamiento.

## Publicar gratis en GitHub Pages
1. Crea una cuenta gratis en github.com.
2. Crea un repositorio público llamado `calculadoras`.
3. Sube todos los archivos de esta carpeta (botón "Add file" > "Upload files"). No subas la carpeta `fuente`.
4. Ve a Settings > Pages, en "Branch" elige `main` y la carpeta `/ (root)`, y guarda.
5. En uno o dos minutos el sitio queda en `https://TU-USUARIO.github.io/calculadoras/`.
6. En Canva, agrega un botón "Calculadoras" que abra esa dirección.

Opcional: para usar `calculadoras.elparchecontable.com`, en Settings > Pages escribe ese dominio en "Custom domain" y crea en tu proveedor de dominio un registro CNAME que apunte a `TU-USUARIO.github.io`.

## Actualizar valores legales
Todos los valores por año (salario mínimo, auxilio de transporte, UVT) están en `parametros.js`. Cuando salga el decreto del salario mínimo de 2027 y la resolución de la UVT, cambia los números ahí, quita `provisional: true` y vuelve a subir ese archivo.
