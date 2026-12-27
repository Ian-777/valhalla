export const initialProfile = {
  brandName: "VALHALLA",
  name: "Ian Fernando Devia",
  shortName: "Fernando",
  role: "Desarrollador Full-Stack",
  headline: "De la idea\na producción.",
  subheadline:
    "Construyo aplicaciones móviles, plataformas web y sistemas backend adaptados a cada problema. Si necesita base de datos, nube o despliegue, también lo resuelvo.",
  theme: "esmeralda",
  email: "contacto@valhalla.app",
  ctaPrimary: "Ver proyectos",
  ctaSecondary: "Hablemos",
  socials: {
    github: "https://github.com/",
    linkedin: "https://linkedin.com/",
    instagram: "",
    x: "",
    website: "",
  },
  projects: [
    {
      id: "skodi",
      title: "SKODI",
      badge: "En Google Play (Closed Testing)",
      summary:
        "Plataforma móvil para descubrir lugares, actividades y eventos locales en Colombia.",
      storeLinks: {
        playStore: "https://play.google.com/store/apps/details?id=co.skodi.app",
        appStore: "", // Déjalo vacío si aún no está en iOS y el botón se oculta solo
      },
      // Puedes poner rutas locales en /public/capturas/... o URLs externas (ej. Cloud Storage)
      screenshots: [],
      codeSnippet: `// co.skodi.app — api.skodi.co
import express from 'express';
import { pool } from './db.js';
import { uploadToGCS } from './storage.js';

app.get('/api/places', async (req, res) => {
  const { city, category } = req.query;
  const { rows } = await pool.query(
    \`SELECT id, name, lat, lng, rating, images
     FROM places
     WHERE active = true
     AND ($1::text IS NULL OR category = $1)
     ORDER BY created_at DESC LIMIT 20\`,
    [category || null]
  );
  res.json({ ok: true, count: rows.length, data: rows });
});`,
      features: [
        {
          id: "discover",
          title: "Descubrimiento geolocalizado",
          desc: "Mapa interactivo integrado con Google Maps SDK para explorar sitios cercanos en tiempo real.",
        },
        {
          id: "media",
          title: "Carga de multimedia en la nube",
          desc: "Subida optimizada de fotos y videos desde el dispositivo hacia Google Cloud Storage.",
        },
        {
          id: "infra",
          title: "Arquitectura escalable",
          desc: "API en Node.js desplegada en Cloud Run conectada a PostgreSQL en Neon.",
        },
        {
          id: "release",
          title: "Ciclo completo hasta tienda",
          desc: "Compilación de bundles .aab con EAS Build y gestión de pruebas cerradas en Play Console.",
        },
      ],
      mockup: {
        header: "Lugares cerca de ti",
        cards: [
          { title: "Café & Libros Chapinero", meta: "A 1.2 km · Abierto", tag: "Café" },
          { title: "Mirador La Calera", meta: "A 4.8 km · Hoy", tag: "Aventura" },
          { title: "Galería Urbana 93", meta: "A 2.5 km · Evento", tag: "Arte" },
        ],
      },
    },
  ],
};