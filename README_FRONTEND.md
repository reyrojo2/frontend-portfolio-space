# Frontend — Astro immersive portfolio

Rápida guía para arrancar el frontend localmente.

Requisitos:
- Node 18+ y npm o pnpm

Instalación:

```bash
npm install
npm run dev
```

Para usar el mock server que devuelve `/navigation` y sirve los assets locales:

```bash
# instalar dependencias (si no lo hiciste)
npm install

# arrancar mock server en el puerto 8083
npm run mock
```

El frontend corre en `http://localhost:4321`.

Si el frontend no está levantado en el puerto 4321, no accedas a `http://localhost:8083` desde el navegador pensando que es la app: ese puerto es solo la API de prueba.

El frontend por defecto apuntará a `http://localhost:8083` si `VITE_API_URL` no está definido.

Páginas principales:
- `/` — landing con selector (tradicional / inmersiva)
- `/interactive` — experiencia inmersiva (carga modelos desde `public/assets/models`)

Notas:
- Los modelos GLB deben colocarse en `public/assets/models` (ej. `ship.glb`).
- La página detecta idioma por parámetro `?lang=es|en`.
