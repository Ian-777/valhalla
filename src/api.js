const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:4000/api";

export const api = {
  async register({ username, email, password, name }) {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password, name }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Error al registrarse");
    return data;
  },

  async login({ email, password }) {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Error al iniciar sesión");
    return data;
  },

  async updateUsername(token, username) {
    const res = await fetch(`${API_URL}/auth/username`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ username }),
    });
    const data = await res.json();
    if (!res.ok)
      throw new Error(data.error || "Error al actualizar el nombre de usuario");
    return data;
  },

  async loginWithGoogle(credential) {
    const res = await fetch(`${API_URL}/auth/google`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credential }),
    });
    const data = await res.json();
    if (!res.ok)
      throw new Error(data.error || "Error al iniciar sesión con Google");
    return data;
  },

  async trackCvDownload(username) {
    try {
      await fetch(`${API_URL}/portfolios/${username}/cv-download`, {
        method: "POST",
      });
    } catch {
      // No bloquear la descarga si falla el conteo
    }
  },

  async getPortfolio(username) {
    const res = await fetch(`${API_URL}/portfolios/${username}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Portafolio no encontrado");
    return data;
  },

  async savePortfolio(token, payload) {
    const res = await fetch(`${API_URL}/portfolios/me`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Error al guardar");
    return data;
  },

  async createProject(token, payload) {
    const res = await fetch(`${API_URL}/projects`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Error al crear proyecto");
    return data;
  },

  async updateProject(token, id, payload) {
    const res = await fetch(`${API_URL}/projects/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Error al actualizar proyecto");
    return data;
  },

  async reorderProjects(token, orderedIds) {
    const res = await fetch(`${API_URL}/projects/reorder`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ orderedIds }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Error al reordenar proyectos");
    return data;
  },

  async deleteProject(token, id) {
    const res = await fetch(`${API_URL}/projects/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Error al eliminar proyecto");
    return data;
  },

  async uploadImage(token, file) {
    const formData = new FormData();
    formData.append("image", file);
    const res = await fetch(`${API_URL}/upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Error al subir imagen");
    return data.url;
  },

};