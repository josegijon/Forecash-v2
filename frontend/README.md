# Forecash · frontend

La aplicación React de Forecash. La descripción del producto, el stack y la arquitectura están en el [README de la raíz](../README.md) y en [`docs/`](../docs/).

```bash
npm install        # desde la raíz del monorepo
npm run dev        # http://localhost:5173
npm run build      # tsc -b && vite build
npm run lint
```

Rutas solo de desarrollo (no existen en producción):

- `/dev/error` — falla a propósito para ver la pantalla de error.
- `/dev/og` — dibuja la imagen al compartir (1200×630); se captura con Chrome sin ventana en `public/og/forecash-og.png`.
