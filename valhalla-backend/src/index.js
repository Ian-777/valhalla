import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "./db.js";
import multer from "multer";
import path from "path";
import fs from "fs";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Carpeta local para capturas subidas
const UPLOADS_DIR = path.resolve("uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
app.use("/uploads", express.static(UPLOADS_DIR));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || ".png";
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, unique);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // Máximo 5 MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Solo se permiten imágenes"));
  },
});

const JWT_SECRET = process.env.JWT_SECRET;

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
    const { rows: portfolioRows } = await pool.query(
      `SELECT brand_name, name, role, headline, subheadline, theme, email, socials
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

// Actualizar mi portafolio (desde Modo Estudio)
app.put("/api/portfolios/me", requireAuth, async (req, res) => {
  const { name, role, headline, subheadline, theme, email, socials } = req.body;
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
           updated_at = NOW()
       WHERE user_id = $8
       RETURNING *`,
      [name, role, headline, subheadline, theme, email, socials, req.user.id]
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

// Subir captura de proyecto
app.post(
  "/api/upload",
  requireAuth,
  upload.single("image"),
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "No se recibió ninguna imagen" });
    }
    const baseUrl = `${req.protocol}://${req.get("host")}`;
    const url = `${baseUrl}/uploads/${req.file.filename}`;
    res.status(201).json({ ok: true, url });
  }
);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Valhalla API corriendo en http://localhost:${PORT}`);
});