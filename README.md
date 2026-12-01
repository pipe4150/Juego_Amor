# Entre nosotros

Juego íntimo para dos personas adultas, con retos elegidos por ustedes, turnos, sorteo, consentimiento explícito, temporizadores y controles para pausar o salir.

## Requisitos

- Node.js 20.19+ o 22.12+
- npm

## Desarrollo

```bash
npm install
npm run dev
```

Abre la dirección local que muestra Vite. Para comprobar la versión de producción:

```bash
npm run build
npm run preview
```

La app funciona localmente en un solo navegador. Sus cuentas son una pantalla de acceso local, no un sistema de autenticación seguro; los retos se guardan sin cifrar en el almacenamiento del navegador. Consulta [docs/handbook/README.md](./docs/handbook/README.md) antes de usarla o publicarla.

## Estructura

- `index.html`: documento de entrada.
- `src/main.js`: eventos, estado de sesión y mecánica del juego.
- `src/ui.js`: representación de pantallas y componentes.
- `src/data/`: niveles y retos iniciales.
- `src/services/storage.js`: almacenamiento local y derivación de contraseñas.
- `src/services/challenges.js`: mezcla y filtrado de retos para la ruleta.
- `src/styles.css`: diseño responsive.
- `public/images/`: ilustraciones originales de gatos y motivos japoneses.
- `docs/`: handbook, registro de errores y soluciones.
- `docs/commit-conventions.md`: formato y tipos de commit (`feat`, `fix`, `docs`, etc.).
