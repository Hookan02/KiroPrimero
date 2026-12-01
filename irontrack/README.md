# IRONTRACK

Aplicación web de seguimiento de entrenamiento y progreso físico.

## Cómo abrirla

Abre `frontend/index.html` en el navegador (doble clic). No necesita instalar nada.
Los datos se guardan en el propio navegador (localStorage).

Para ver la app con contenido: Dashboard > Perfil > "Cargar datos de ejemplo".

## Estructura

```
irontrack/
├── frontend/
│   ├── index.html
│   └── assets/
│       ├── css/   base, layout, components, pages
│       └── js/
│           ├── app.js          router y navegación
│           ├── data/           biblioteca de ejercicios
│           ├── services/       storage (datos), analytics (cálculos), demo
│           ├── components/     toast, modal, charts (gráficas SVG)
│           ├── pages/          una por sección
│           └── utils/          helpers, iconos
└── backend/                    (pendiente) Java + Spring Boot + MySQL
```

## Secciones

Dashboard, Entrenamientos, Rutinas, Ejercicios, Entrenar (modo en vivo con cronómetro de descanso),
Progreso (peso, grasa, medidas, fotos, comparación) y Estadísticas.

## Siguiente paso: backend

`frontend/assets/js/services/storage.js` es la única capa que toca los datos.
Al crear la API Spring Boot solo habrá que sustituir esa capa por llamadas `fetch` a la API.
