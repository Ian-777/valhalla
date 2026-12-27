import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "./db.js";
import multer from "multer";
import path from "path";
import { Storage } from "@google-cloud/storage";
import { OAuth2Client } from "google-auth-library";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const storage = new Storage();
const bucketName = process.env.GCS_BUCKET_NAME;
const bucket = bucketName ? storage.bucket(bucketName) : null;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // Máximo 5 MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Solo se permiten imágenes"));
  },
});

const JWT_SECRET = process.env.JWT_SECRET;
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Middleware de autenticación
const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Token requerido" });
  }
  try {
    const token = authHeader.split(" ")[1];
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: "Token inválido o expirado" });
  }
};

// Health check
app.get("/", (req, res) => {
  res.json({ ok: true, service: "Valhalla API" });
});

// Registro
app.post("/api/auth/register", async (req, res) => {
  const { username, email, password, name } = req.body;
  if (!username || !email || !password || !name) {
    return res.status(400).json({ error: "Faltan campos obligatorios" });
  }

  try {
    const cleanUsername = username.toLowerCase().trim().replace(/[^a-z0-9-_]/g, "");
    const hash = await bcrypt.hash(password, 10);

    const { rows: userRows } = await pool.query(
      `INSERT INTO users (username, email, password_hash)
       VALUES ($1, $2, $3) RETURNING id, username, email`,
      [cleanUsername, email.toLowerCase().trim(), hash]
    );
    const user = userRows[0];

    await pool.query(
      `INSERT INTO portfolios (user_id, name, email)
       VALUES ($1, $2, $3)`,
      [user.id, name, user.email]
    );

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, {
      expiresIn: "7d",
    });

    res.status(201).json({ token, user });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ error: "El usuario o correo ya existe" });
    }
    console.error(err);
    res.status(500).json({ error: "Error al registrar usuario" });
  }
});

// Login
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Correo y contraseña requeridos" });
  }

  try {
    const { rows } = await pool.query(
      `SELECT id, username, email, password_hash FROM users WHERE email = $1`,
      [email.toLowerCase().trim()]
    );
    const user = rows[0];
    if (!user) return res.status(401).json({ error: "Credenciales inválidas" });

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return res.status(401).json({ error: "Credenciales inválidas" });

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, {
      expiresIn: "7d",
    });

    res.json({
      token,
      user: { id: user.id, username: user.username, email: user.email },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al iniciar sesión" });
  }
});

// Login / Registro con Google (OAuth 2.0)
app.post("/api/auth/google", async (req, res) => {
  const { credential } = req.body;
  if (!credential) {
    return res.status(400).json({ error: "Falta el token de Google" });
  }

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const email = payload.email?.toLowerCase().trim();
    const name = payload.name || email.split("@")[0];

    if (!email) {
      return res
        .status(400)
        .json({ error: "Google no devolvió un correo válido" });
    }

    // 1. Buscar si el usuario ya existe por correo
    let { rows } = await pool.query(
      `SELECT id, username, email FROM users WHERE email = $1`,
      [email]
    );
    let user = rows[0];

    // 2. Si no existe, crearlo en users y su portafolio inicial en portfolios
    if (!user) {
      const baseUsername = email
        .split("@")[0]
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, "");

      let username = baseUsername || "usuario";
      let counter = 1;

      while (true) {
        const exists = await pool.query(
          `SELECT 1 FROM users WHERE username = $1`,
          [username]
        );
        if (exists.rowCount === 0) break;
        username = `${baseUsername}${counter}`;
        counter++;
      }

      const { rows: userRows } = await pool.query(
        `INSERT INTO users (username, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, username, email`,
        [username, email, "GOOGLE_OAUTH"]
      );
      user = userRows[0];

      await pool.query(
        `INSERT INTO portfolios (user_id, name, email)
         VALUES ($1, $2, $3)`,
        [user.id, name, user.email]
      );
    }

    // 3. Emitir el mismo JWT que ya usa tu login normal
    const token = jwt.sign(
      { id: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ token, user });
  } catch (err) {
    console.error("Error en /api/auth/google:", err);
    res.status(401).json({ error: "Token de Google inválido o expirado" });
  }
});

// Obtener portafolio público por username
app.get("/api/portfolios/:username", async (req, res) => {
  try {
    const { rows: userRows } = await pool.query(
      `SELECT id, username FROM users WHERE username = $1`,
      [req.params.username.toLowerCase()]
    );
    if (!userRows[0]) {
      return res.status(404).json({ error: "Portafolio no encontrado" });
    }

    const userId = userRows[0].id;
    // Incrementar contador de visitas
    await pool.query(
      `UPDATE portfolios SET views = COALESCE(views, 0) + 1 WHERE user_id = $1`,
      [userId]
    );

    const { rows: portfolioRows } = await pool.query(
      `SELECT brand_name, name, role, headline, subheadline, theme, email, socials,
              cv_url, video_url, experience, education, extra_links, views, cv_downloads
       FROM portfolios WHERE user_id = $1`,
      [userId]
    );
    const { rows: projectRows } = await pool.query(
      `SELECT id, slug, title, badge, summary, code_snippet, store_links, screenshots, features
       FROM projects WHERE user_id = $1 ORDER BY sort_order ASC, id ASC`,
      [userId]
    );

    res.json({
      username: userRows[0].username,
      ...portfolioRows[0],
      projects: projectRows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al cargar el portafolio" });
  }
});

// Cambiar mi username (URL pública)
app.put("/api/auth/username", requireAuth, async (req, res) => {
  const { username } = req.body;
  if (!username) {
    return res.status(400).json({ error: "El nombre de usuario es obligatorio" });
  }

  const cleanUsername = username
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-_]/g, "");

  if (cleanUsername.length < 3) {
    return res
      .status(400)
      .json({ error: "El usuario debe tener al menos 3 caracteres válidos" });
  }

  try {
    const exists = await pool.query(
      `SELECT 1 FROM users WHERE username = $1 AND id <> $2`,
      [cleanUsername, req.user.id]
    );
    if (exists.rowCount > 0) {
      return res
        .status(409)
        .json({ error: "Ese nombre de usuario ya está en uso" });
    }

    const { rows } = await pool.query(
      `UPDATE users SET username = $1 WHERE id = $2 RETURNING id, username, email`,
      [cleanUsername, req.user.id]
    );
    const updatedUser = rows[0];

    // Emitir nuevo JWT con el username actualizado
    const token = jwt.sign(
      { id: updatedUser.id, username: updatedUser.username },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ ok: true, token, user: updatedUser });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al actualizar el usuario" });
  }
});

// Registrar clic en Descargar CV
app.post("/api/portfolios/:username/cv-download", async (req, res) => {
  try {
    const { rowCount } = await pool.query(
      `UPDATE portfolios
       SET cv_downloads = COALESCE(cv_downloads, 0) + 1
       WHERE user_id = (SELECT id FROM users WHERE username = $1)`,
      [req.params.username.toLowerCase()]
    );
    if (rowCount === 0) {
      return res.status(404).json({ error: "Portafolio no encontrado" });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al registrar descarga" });
  }
});

// Actualizar mi portafolio (desde Modo Estudio)
app.put("/api/portfolios/me", requireAuth, async (req, res) => {
  const {
    name,
    role,
    headline,
    subheadline,
    theme,
    email,
    socials,
    cv_url,
    video_url,
    experience,
    education,
    extra_links,
  } = req.body;
  try {
    const { rows } = await pool.query(
      `UPDATE portfolios
       SET name = COALESCE($1, name),
           role = COALESCE($2, role),
           headline = COALESCE($3, headline),
           subheadline = COALESCE($4, subheadline),
           theme = COALESCE($5, theme),
           email = COALESCE($6, email),
           socials = COALESCE($7, socials),
           cv_url = COALESCE($8, cv_url),
           video_url = COALESCE($9, video_url),
           experience = COALESCE($10, experience),
           education = COALESCE($11, education),
           extra_links = COALESCE($12, extra_links),
           updated_at = NOW()
       WHERE user_id = $13
       RETURNING *`,
      [
        name,
        role,
        headline,
        subheadline,
        theme,
        email,
        socials,
        cv_url,
        video_url,
        experience ? JSON.stringify(experience) : null,
        education ? JSON.stringify(education) : null,
        extra_links ? JSON.stringify(extra_links) : null,
        req.user.id,
      ]
    );
    res.json({ ok: true, portfolio: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al guardar cambios" });
  }
});

// Crear un nuevo proyecto
app.post("/api/projects", requireAuth, async (req, res) => {
  const {
    title,
    badge,
    summary,
    code_snippet,
    store_links,
    screenshots,
    features,
  } = req.body;

  if (!title) {
    return res.status(400).json({ error: "El título es obligatorio" });
  }

  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  try {
    const { rows } = await pool.query(
      `INSERT INTO projects (user_id, slug, title, badge, summary, code_snippet, store_links, screenshots, features)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, slug, title, badge, summary, code_snippet, store_links, screenshots, features`,
      [
        req.user.id,
        slug || "proyecto",
        title,
        badge || "",
        summary || "",
        code_snippet || "",
        store_links || {},
        JSON.stringify(screenshots || []),
        JSON.stringify(features || []),
      ]
    );
    res.status(201).json({ ok: true, project: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al crear proyecto" });
  }
});

// Reordenar proyectos
app.put("/api/projects/reorder", requireAuth, async (req, res) => {
  const { orderedIds } = req.body;
  if (!Array.isArray(orderedIds)) {
    return res.status(400).json({ error: "Se requiere una lista orderedIds" });
  }

  try {
    await Promise.all(
      orderedIds.map((id, index) =>
        pool.query(
          `UPDATE projects SET sort_order = $1 WHERE id = $2 AND user_id = $3`,
          [index, id, req.user.id]
        )
      )
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al reordenar proyectos" });
  }
});

// Actualizar un proyecto existente
app.put("/api/projects/:id", requireAuth, async (req, res) => {
  const {
    title,
    badge,
    summary,
    code_snippet,
    store_links,
    screenshots,
    features,
  } = req.body;

  try {
    const { rows } = await pool.query(
      `UPDATE projects
       SET title = COALESCE($1, title),
           badge = COALESCE($2, badge),
           summary = COALESCE($3, summary),
           code_snippet = COALESCE($4, code_snippet),
           store_links = COALESCE($5, store_links),
           screenshots = COALESCE($6, screenshots),
           features = COALESCE($7, features)
       WHERE id = $8 AND user_id = $9
       RETURNING id, slug, title, badge, summary, code_snippet, store_links, screenshots, features`,
      [
        title,
        badge,
        summary,
        code_snippet,
        store_links,
        screenshots ? JSON.stringify(screenshots) : null,
        features ? JSON.stringify(features) : null,
        req.params.id,
        req.user.id,
      ]
    );

    if (!rows[0]) {
      return res.status(404).json({ error: "Proyecto no encontrado" });
    }
    res.json({ ok: true, project: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al actualizar proyecto" });
  }
});

// Eliminar un proyecto
app.delete("/api/projects/:id", requireAuth, async (req, res) => {
  try {
    const { rowCount } = await pool.query(
      `DELETE FROM projects WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.user.id]
    );
    if (rowCount === 0) {
      return res.status(404).json({ error: "Proyecto no encontrado" });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al eliminar proyecto" });
  }
});

// Subir captura de proyecto a Google Cloud Storage
app.post(
  "/api/upload",
  requireAuth,
  upload.single("image"),
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "No se recibió ninguna imagen" });
    }
    if (!bucket) {
      return res
        .status(500)
        .json({ error: "Falta configurar GCS_BUCKET_NAME en el servidor" });
    }

    try {
      const ext = path.extname(req.file.originalname) || ".png";
      const fileName = `valhalla/${req.user.username}/${Date.now()}-${Math.round(
        Math.random() * 1e9
      )}${ext}`;
      const blob = bucket.file(fileName);

      await blob.save(req.file.buffer, {
        contentType: req.file.mimetype,
        resumable: false,
      });

      const publicUrl = `https://storage.googleapis.com/${bucketName}/${fileName}`;
      res.status(201).json({ ok: true, url: publicUrl });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Error al subir la imagen a la nube" });
    }
  }
);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Valhalla API corriendo en http://localhost:${PORT}`);
});