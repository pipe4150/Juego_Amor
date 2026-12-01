# Handbook

## Alcance

Aplicación web para dos personas adultas, con tres niveles, hasta diez retos por persona y nivel, sorteo, turnos, aceptación explícita, temporizadores y controles de pausa y liberación.

## Inicio local

1. Instala Node.js 20.19+ o 22.12+.
2. Desde la carpeta del proyecto, ejecuta `npm install`.
3. Ejecuta `npm run dev` y abre la dirección local indicada por Vite.
4. Crea una cuenta para cada persona en el mismo navegador y perfil.

`npm run build` genera la versión estática en `dist/`; `npm run preview` permite revisarla localmente.

## Instalar en el celular

La app se publica como sitio estático en GitHub Pages y puede instalarse como PWA. La dirección publicada es https://pipe4150.github.io/Juego_Amor/. La primera vez, activa GitHub Pages en los ajustes del repositorio: `Settings > Pages > Build and deployment > Source: GitHub Actions`. En Android, abre el sitio con Chrome y selecciona «Instalar app» o «Añadir a pantalla de inicio». En iPhone, ábrelo con Safari, toca «Compartir» y elige «Añadir a pantalla de inicio». La primera visita necesita conexión; luego el service worker guarda los archivos para abrir la app sin conexión.

La instalación conserva los datos en el almacenamiento local de ese navegador y teléfono; no sincroniza con el computador ni con otro celular. El sitio publicado y los retos incluidos en sus archivos son accesibles públicamente; la contraseña local no protege esos archivos.

## Organización del código

- `index.html`: documento y metadatos de entrada.
- `src/main.js`: estado, eventos, autenticación local y reglas de turno.
- `src/ui.js`: plantillas de interfaz y codificación de texto dinámico.
- `src/styles.css`: tema, componentes y diseño responsive.
- `src/data/starter-challenges.js`: retos iniciales; los retos nuevos se añaden directamente en este archivo.
- `src/services/storage.js`: persistencia local y utilidades criptográficas del prototipo.
- `src/services/challenges.js`: mezcla retos de todos los niveles para cada sorteo.
- `public/manifest.webmanifest` y `public/sw.js`: instalación PWA y caché sin conexión.
- `.github/workflows/deploy-pages.yml`: compilación y publicación automática en GitHub Pages al actualizar `main`.
- `docs/`: documentación de funcionamiento, errores y soluciones.
- `public/images/`: ilustraciones de gatos, motivos japoneses y el fondo AVIF de la luna.

## Identidad visual y turnos

La interfaz muestra directamente el fondo ilustrado de la luna, sin una capa oscura encima. Los controles y las tarjetas conservan fondos propios para mantener el contraste. Las ilustraciones de gatos están dibujadas como SVG originales. La primera cuenta se representa con el gato macho y la segunda con la gata hembra; el perfil cuyo turno está activo se resalta y muestra «Gira ahora». Si todavía no hay una segunda cuenta, su gata aparece como perfil pendiente.

Las opciones «Reglas» y «Acuerdos» están en botones desplegables de la esquina superior derecha para mantener despejada la pantalla principal.

El formulario de creación usa campos compactos con iconos y controles para mostrar u ocultar ambas contraseñas; los nombres de campo siguen disponibles para lectores de pantalla.

El panel de creación mantiene visible el paisaje con un fondo azul-negro al 52 % y un desenfoque sutil de 4 px. Los campos usan fondos negros semitransparentes y bordes dorados; «Reglas», «Acuerdos» y el botón de creación comparten detalles carmesí y dorados con estados hover suaves.

Los mensajes de cambios deben seguir [las convenciones de commits](../commit-conventions.md).

## Gestión de retos y sorteo

Los retos se mantienen en `src/data/starter-challenges.js`; no se muestran listas completas ni formularios durante el juego. La ruleta sortea entre Bajo, Medio y Alto. La interfaz presenta un mazo decorativo y solo revela la carta del reto sorteado, con una etiqueta que indica su nivel.

## Privacidad y publicación

- La app usa `localStorage` del navegador; no hay servidor, sincronización entre dispositivos ni recuperación de contraseña.
- La contraseña se deriva con PBKDF2-SHA-256 y una sal aleatoria, pero el inicio de sesión local solo separa el acceso dentro de la interfaz. No es autenticación segura.
- Los nombres y textos de retos se guardan sin cifrar. Quien tenga acceso al perfil del navegador o a las herramientas de desarrollo podría leerlos o modificarlos.
- Para un despliegue compartido entre móviles se requiere un proveedor de autenticación y base de datos con reglas de acceso revisadas. No se deben incluir claves administrativas en código cliente.
- No subas `localStorage`, datos personales, contraseñas ni secretos al repositorio.

## Reglas de seguridad

- Un reto inicia únicamente después de la confirmación de ambas personas. Cualquiera puede pausar o salir durante la sesión.
- Cualquiera puede pausar o salir sin consecuencias; la acción detiene la sesión y elimina el marcador de restricción activo.
- No se permiten retos de apnea ni restricciones de respiración, cuello, circulación o acceso a ayuda.
- La secuencia normal de una restricción requiere cinco rondas completas; pausar o liberar de inmediato siempre detiene la secuencia.

## Retos iniciales

La primera cuenta creada recibe las diez propuestas de Bajo y las diez de Medio. El nivel Alto y la segunda cuenta quedan reservados. Los perfiles existentes actualizan esos retos iniciales al volver a abrir la app; los retos personalizados se conservan. «Bluejeanear» requiere definición conjunta antes de aceptarse. La propuesta que incluía apnea se reemplazó por «beso negro por 10 minutos»; no se incluyen retos de apnea.
