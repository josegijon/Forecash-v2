# Forecash

**Planificador financiero personal y proyector de cashflow.**

Forecash no es un dashboard de métricas ni una app de contabilidad. Es una herramienta de planificación y toma de decisiones que ayuda a responder preguntas reales:

> *"¿Llego a fin de mes dentro de 6 meses si acepto este trabajo?"*
> *"¿Cuánto margen real tengo si me mudo?"*
> *"¿Qué variable me está hundiendo el plan?"*

→ [Ver demo en producción](https://forecash-app.vercel.app)

---

## ¿Qué hace?

![Forecash: ¿Llego a fin de mes si hago este cambio?](./frontend/public/og/forecash-og.png)

Forecash se lee como un panel de salidas de estación: cada mes que viene sale **en hora**, **bajo colchón** o **sin fondos**.

- **Planificación.** Apuntas cuánto tienes hoy y lo que entra y sale (nómina, alquiler, una paga extra, un pago único…), con su frecuencia y sus fechas. El panel muestra los próximos meses con su saldo y su estado. Aquí defines tu colchón (con una calculadora que parte de tus gastos imprescindibles) y tus objetivos.
- **Simulaciones.** «¿Y si…?» sobre tu plan: quitas, cambias o añades partidas sin tocarlo y ves cuánto ganas o pierdes al llegar. Puedes guardar el resultado como escenario o aplicarlo a tu plan.
- **Proyección.** Eliges un destino (1, 2, 3 o 5 años, o el mes en que alcanzas tu objetivo) y ves cuánto tendrás, tu punto más bajo y por qué baja la línea.
- **Datos.** Copias de seguridad en un archivo que puedes restaurar, exportación a hoja de cálculo, categorías y moneda.
- **Escenarios.** Varios planes en paralelo, que puedes duplicar para probar variantes.
- **Un ejemplo** para probarlo todo sin escribir nada.

Funciona sin cuenta. Los datos viven en el `localStorage` del navegador y no salen de él.

---

## Stack

| Capa | Tecnología |
|---|---|
| Dominio | TypeScript puro (sin dependencias de UI) |
| Frontend | React 19 + Vite + React Router 7 |
| Estado | Zustand 5 con persistencia validada (Zod) |
| Estilos | Tailwind CSS 4 |
| Gráficas | Recharts |
| Despliegue | Vercel |

---

## Estructura del repositorio

```
forecash/
├── core/          # Librería de dominio pura (sin React, sin efectos)
│   └── src/
│       ├── domain/        # Modelos, reglas e invariantes
│       ├── application/   # Casos de uso
│       └── shared/        # Utilidades y constantes
├── frontend/      # Aplicación React
│   └── src/
│       ├── pages/         # Vistas principales
│       ├── store/         # Estado global (Zustand)
│       ├── ui/            # Componentes, hooks, layout
│       ├── schemas/       # Validación de persistencia (Zod)
│       └── routes/        # Definición de rutas
└── docs/          # Documentación técnica
```

El monorepo usa **npm workspaces**. El frontend importa `core` directamente desde su código fuente con el alias `@core`; el build de producción compila antes `core`.

---

## Documentación

| Documento | Descripción |
|---|---|
| [Arquitectura](./docs/architecture.md) | Estructura del sistema y flujo de datos |
| [Modelo de dominio](./docs/domain.md) | Entidades, reglas e invariantes del core |
| [Estado global](./docs/stores.md) | Stores de Zustand y estrategia de persistencia |
| [Rutas](./docs/routing.md) | Navegación y estructura de URLs |
| [Cómo arrancar](./docs/getting-started.md) | Guía para desarrolladores |
| [Decisiones técnicas](./docs/decisions/) | ADRs: por qué se tomó cada decisión clave |

---

## Arranque rápido

```bash
# Instalar dependencias (workspace raíz)
npm install

# Arrancar el frontend en desarrollo (http://localhost:5173)
cd frontend && npm run dev

# Build de producción (core + frontend), como en Vercel
npm run build
```

Requisitos: Node.js ≥ 18.

---

## Principios de diseño

**El dominio no conoce React.** Todo el modelo financiero vive en `core/`, una librería TypeScript sin dependencias de UI. Puede testearse, reutilizarse o portarse a otro frontend sin tocar una línea de lógica.

**Los datos del usuario son suyos.** No hay backend, no hay cuenta, no hay telemetría de datos personales. Todo vive en `localStorage`. El usuario puede descargar una copia de sus datos y restaurarla en cualquier momento.

**Fail-fast con mensajes útiles.** Las invariantes de dominio se validan explícitamente. Los stores rechazan datos inválidos antes de persistirlos. La hidratación de `localStorage` se valida con Zod para no corromper el estado ante cambios de schema.