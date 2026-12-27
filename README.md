# Valhalla

Plataforma multi-usuario para crear y publicar portafolios web interactivos con estética minimalista y técnica.

Cada usuario cuenta con un enlace público propio (`/:username`), personalización en tiempo real mediante **Modo Estudio** y un **Lente de Rayos X** interactivo que revela el código fuente detrás de las capturas de cada proyecto.

## Características principales

* **Arte generativo en el Hero:** Canvas interactivo con partículas de código que reaccionan al cursor.
* **Lente de Rayos X (`XRayMockup`):** Desliza el cursor sobre el mockup móvil de cualquier proyecto para inspeccionar el código real detrás de la interfaz.
* **Modo Estudio en vivo:** Panel lateral para cambiar paleta de colores (**Esmeralda**, **Ámbar**, **Cian**), editar datos, agregar redes sociales, enlaces a **Google Play / App Store** y subir capturas reales.
* **Rutas públicas dinámicas:** Cada cuenta registrada obtiene su propio espacio en `/:username`.
* **Backend real:** API REST con autenticación JWT, persistencia en PostgreSQL y almacenamiento de imágenes en Google Cloud Storage.

## Stack tecnológico

* **Frontend:** React, Vite, Tailwind CSS, Lucide React
* **Backend:** Node.js, Express, Multer, JWT, bcryptjs
* **Base de datos:** PostgreSQL (Neon)
* **Almacenamiento:** Google Cloud Storage
* **Despliegue:** Google Cloud Run (API) + Netlify (Frontend)

## Estructura del proyecto

```text
├── valhalla/           # Frontend (React + Vite)
└── valhalla-backend/   # Backend (Node.js + Express)

Licencia
Proyecto desarrollado por Ian Fernando Devia Vega.