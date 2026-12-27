import { useState, useEffect } from "react";
import {
  Globe,
  Smartphone,
  Share2,
  Check,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  FileDown,
  Briefcase,
  GraduationCap,
  ExternalLink,
  Play,
} from "lucide-react";
import { initialProfile } from "./data/profile";
import HeroCanvas from "./components/HeroCanvas";
import XRayMockup from "./components/XRayMockup";
import StudioDrawer from "./components/StudioDrawer";
import { api } from "./api";
import AuthModal from "./components/AuthModal";

const GithubIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

const LinkedinIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

const InstagramIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

function getVideoEmbedUrl(url) {
  if (!url) return null;
  try {
    const u = new URL(url.trim());
    if (u.hostname.includes("youtu.be")) {
      return `https://www.youtube.com/embed/${u.pathname.replace("/", "")}`;
    }
    if (u.hostname.includes("youtube.com")) {
      const id = u.searchParams.get("v");
      if (id) return `https://www.youtube.com/embed/${id}`;
      if (u.pathname.includes("/embed/")) return url;
    }
    if (u.hostname.includes("loom.com") && u.pathname.includes("/share/")) {
      return url.replace("/share/", "/embed/");
    }
  } catch {
    return null;
  }
  return null;
}

export default function App() {
  const [profile, setProfile] = useState(initialProfile);
  const [studioOpen, setStudioOpen] = useState(false);
  const [activeFeature, setActiveFeature] = useState(
    initialProfile.projects[0].features[0].id
  );

  const [token, setToken] = useState(() => localStorage.getItem("valhalla_token"));
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("valhalla_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [authOpen, setAuthOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [toast, setToast] = useState(null); // { message, type: 'success' | 'error' }

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  const [loadingPortfolio, setLoadingPortfolio] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [activeProjectIndex, setActiveProjectIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  // Si la URL es "/", carga tu portafolio por defecto ("ianvega")
  const rawPath = window.location.pathname
    .replace(/^\/+|\/+$/g, "")
    .toLowerCase();
  const pathUsername = rawPath || "ianvega";

  useEffect(() => {
    if (!pathUsername) return;

    setLoadingPortfolio(true);
    setNotFound(false);

    api
      .getPortfolio(pathUsername)
      .then((data) => {
        setProfile((prev) => ({
          ...prev,
          brandName: data.brand_name || prev.brandName,
          name: data.name || prev.name,
          role: data.role || prev.role,
          headline: data.headline || prev.headline,
          subheadline: data.subheadline || prev.subheadline,
          theme: data.theme || prev.theme,
          email: data.email || prev.email,
          socials: data.socials || prev.socials,
          cvUrl: data.cv_url || "",
          videoUrl: data.video_url || "",
          experience: Array.isArray(data.experience) ? data.experience : [],
          education: Array.isArray(data.education) ? data.education : [],
          extraLinks: Array.isArray(data.extra_links) ? data.extra_links : [],
          views: data.views || 0,
          cvDownloads: data.cv_downloads || 0,
          // Si el usuario aún no tiene proyectos en DB, mantenemos el de ejemplo para que el mockup no quede vacío
          projects:
            data.projects && data.projects.length > 0
              ? data.projects.map((p) => ({
                  ...p,
                  codeSnippet: p.code_snippet || prev.projects[0].codeSnippet,
                  storeLinks: p.store_links || {},
                  screenshots: Array.isArray(p.screenshots)
                    ? p.screenshots
                    : typeof p.screenshots === "string"
                    ? JSON.parse(p.screenshots || "[]")
                    : [],
                  mockup: prev.projects[0].mockup,
                }))
              : prev.projects,
        }));
      })
      .catch(() => {
        setNotFound(true);
      })
      .finally(() => {
        setLoadingPortfolio(false);
      });
  }, [pathUsername]);

  const handleAuthSuccess = (data) => {
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem("valhalla_token", data.token);
    localStorage.setItem("valhalla_user", JSON.stringify(data.user));
    setAuthOpen(false);

    // Si estás en "/" o en otro usuario, te lleva automático a /:username
    if (data.user?.username && pathUsername !== data.user.username) {
      window.location.href = `/${data.user.username}`;
    }
  };

  const handleUpdateUsername = async (newUsername) => {
    if (!token) return;
    try {
      const data = await api.updateUsername(token, newUsername);
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem("valhalla_token", data.token);
      localStorage.setItem("valhalla_user", JSON.stringify(data.user));
      showToast(`Tu URL ahora es /${data.user.username}`);
      window.location.href = `/${data.user.username}`;
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("valhalla_token");
    localStorage.removeItem("valhalla_user");
  };

  const handleUploadImage = async (file) => {
    if (!token) throw new Error("Inicia sesión para subir capturas");
    return await api.uploadImage(token, file);
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/${pathUsername}`;

    // 1. En celulares compatibles, abre el menú nativo de compartir
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${profile.name} | Valhalla`,
          url,
        });
        return;
      } catch {
        // Si el usuario cancela, no mostramos error
      }
    }

    // 2. Copiado moderno al portapapeles
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        return;
      } catch {
        // Continúa al fallback clásico
      }
    }

    // 3. Fallback clásico (siempre funciona)
    const input = document.createElement("textarea");
    input.value = url;
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.appendChild(input);
    input.select();
    document.execCommand("copy");
    document.body.removeChild(input);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDeleteProject = async (index) => {
    const target = profile.projects[index];
    if (!target) return;

    if (!window.confirm(`¿Eliminar el proyecto "${target.title || "sin título"}"?`)) {
      return;
    }

    try {
      // Si ya existe en PostgreSQL (id numérico), lo borra del backend
      if (token && typeof target.id === "number") {
        await api.deleteProject(token, target.id);
      }

      setProfile((prev) => {
        const remaining = prev.projects.filter((_, i) => i !== index);
        return {
          ...prev,
          projects: remaining.length > 0 ? remaining : [prev.projects[0]],
        };
      });
      setActiveProjectIndex(0);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleMoveProject = async (index, direction) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= profile.projects.length) return;

    const updated = [...profile.projects];
    const [moved] = updated.splice(index, 1);
    updated.splice(newIndex, 0, moved);

    setProfile((prev) => ({ ...prev, projects: updated }));
    setActiveProjectIndex(newIndex);

    // Si ya están guardados en Neon, sincroniza el nuevo orden
    const savedIds = updated
      .filter((p) => typeof p.id === "number")
      .map((p) => p.id);

    if (token && savedIds.length > 1) {
      try {
        await api.reorderProjects(token, savedIds);
        showToast("Orden de proyectos actualizado");
      } catch (err) {
        showToast(err.message, "error");
      }
    }
  };
  
  const handleAddProject = () => {
    const newProject = {
      id: `temp-${Date.now()}`,
      badge: "Nuevo proyecto",
      title: "Proyecto sin título",
      summary: "Describe tu proyecto aquí.",
      codeSnippet: "// Código destacado\nconsole.log('Valhalla');",
      storeLinks: {},
      screenshots: [],
      features: [
        {
          id: `feat-${Date.now()}`,
          title: "Característica principal",
          desc: "Explica qué hace este módulo.",
        },
      ],
      mockup: profile.projects[0]?.mockup,
    };
    setProfile((prev) => ({
      ...prev,
      projects: [...prev.projects, newProject],
    }));
    setActiveProjectIndex(profile.projects.length);
  };
  
  const handleSave = async () => {
    if (!token) return setAuthOpen(true);
    setSaving(true);
    try {
      await api.savePortfolio(token, {
        name: profile.name,
        role: profile.role,
        headline: profile.headline,
        subheadline: profile.subheadline,
        theme: profile.theme,
        email: profile.email,
        socials: profile.socials,
        cv_url: profile.cvUrl || "",
        video_url: profile.videoUrl || "",
        experience: profile.experience || [],
        education: profile.education || [],
        extra_links: profile.extraLinks || [],
      });

      const current = profile.projects[activeProjectIndex];
      if (current) {
        const projectPayload = {
          title: current.title,
          badge: current.badge,
          summary: current.summary,
          code_snippet: current.codeSnippet,
          store_links: current.storeLinks,
          // Por ahora guardamos solo URLs permanentes (no blob: locales)
          screenshots: (current.screenshots || []).filter(
            (url) => !url.startsWith("blob:")
          ),
          features: current.features,
        };

        if (typeof current.id === "number") {
          await api.updateProject(token, current.id, projectPayload);
        } else {
          const { project: created } = await api.createProject(
            token,
            projectPayload
          );
          setProfile((prev) => ({
            ...prev,
            projects: prev.projects.map((p, i) =>
              i === activeProjectIndex
                ? { ...current, id: created.id, slug: created.slug }
                : p
            ),
          }));
        }
      }

      showToast("Portafolio y proyecto guardados en Valhalla");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  // Aplica el tema activo al elemento raíz
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", profile.theme);
  }, [profile.theme]);

  const updateProfile = (patch) =>
    setProfile((prev) => ({ ...prev, ...patch }));

  const project = profile.projects[activeProjectIndex] || profile.projects[0];

  if (loadingPortfolio) {
    return (
      <div className="min-h-screen bg-[#09090b] text-[#f4f4f0] flex items-center justify-center">
        <p className="font-mono text-sm text-[var(--accent)] animate-pulse">
          Cargando portafolio de @{pathUsername}...
        </p>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-[#09090b] text-[#f4f4f0] flex flex-col items-center justify-center gap-4 px-6 text-center">
        <span className="font-mono text-xs text-[var(--accent)]">404</span>
        <h1 className="text-3xl font-bold">Portafolio no encontrado</h1>
        <p className="text-zinc-400 text-sm max-w-md">
          El usuario <span className="text-white">@{pathUsername}</span> aún no
          ha creado su espacio en Valhalla.
        </p>
        <a
          href="/"
          className="mt-2 px-5 py-2.5 rounded-full bg-[var(--accent)] text-black font-semibold text-sm hover:opacity-90 transition"
        >
          Volver al inicio
        </a>
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-grid text-[#f4f4f0] selection:bg-[var(--accent)] selection:text-black">
      {/* Navbar */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-[#09090b]/70 border-b border-white/5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <svg
              width="24"
              height="24"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="shrink-0"
            >
              <path
                d="M5 7L16 25L27 7"
                stroke="var(--accent)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M11 7L16 15.5L21 7"
                stroke="var(--accent)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.45"
              />
            </svg>
            <span className="font-bold tracking-widest text-sm text-[var(--accent)]">
              {profile.brandName}
            </span>
            <span className="hidden sm:inline text-white/20">/</span>
            <span className="hidden sm:inline text-sm text-zinc-300 truncate">
              {profile.name}
            </span>
          </div>
          <nav className="flex items-center gap-2.5 sm:gap-5 text-xs sm:text-sm text-zinc-400 shrink-0">
            <a
              href="#proyectos"
              className="hidden sm:inline hover:text-white transition"
            >
              Proyectos
            </a>
            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full bg-white/5 border border-white/10 hover:border-[var(--accent)] text-zinc-200 transition cursor-pointer"
              title="Copiar enlace del portafolio"
            >
              {copied ? (
                <>
                  <Check size={13} className="text-[var(--accent)]" /> Copiado
                </>
              ) : (
                <>
                  <Share2 size={13} /> Compartir
                </>
              )}
            </button>
            {user && (
              <a
                href={`/${user.username}`}
                className="hidden md:inline text-xs font-mono px-3 py-1 rounded-full bg-white/5 border border-white/10 hover:border-[var(--accent)] text-zinc-200 transition"
              >
                /{user.username}
              </a>
            )}
            {(!user || user.username === pathUsername) && (
              <button
                onClick={() => setStudioOpen(true)}
                className="hover:text-[var(--accent)] transition cursor-pointer"
              >
                {user ? "Editar" : "Iniciar sesión"}
              </button>
            )}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16 md:py-24 grid md:grid-cols-2 gap-8 md:gap-12 items-center">
        <div>
          <span className="inline-block px-3 py-1 rounded-full text-[11px] sm:text-xs font-mono border border-white/10 bg-white/[0.03] text-[var(--accent)] mb-4 sm:mb-6">
            {profile.role}
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight leading-[1.05] whitespace-pre-line mb-4 sm:mb-6">
            {profile.headline}
          </h1>
          <p className="text-zinc-400 text-base sm:text-lg leading-relaxed max-w-lg mb-6 sm:mb-8">
            {profile.subheadline}
          </p>
          <div className="flex flex-wrap gap-4">
            <a
              href="#proyectos"
              className="px-6 py-3 rounded-full bg-[var(--accent)] text-black font-semibold text-sm hover:opacity-90 transition"
            >
              {profile.ctaPrimary}
            </a>
            <a
              href={`mailto:${profile.email}`}
              className="px-6 py-3 rounded-full border border-white/15 text-sm font-medium hover:bg-white/5 transition"
            >
              {profile.ctaSecondary}
            </a>
            {profile.socials?.whatsapp && (
              <a
                href={`https://wa.me/${profile.socials.whatsapp.replace(/\D/g, "")}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[var(--accent)]/40 text-sm font-medium text-[var(--accent)] hover:bg-[var(--accent)]/10 transition"
              >
                <MessageCircle size={16} />
                WhatsApp
              </a>
            )}
          </div>

          {/* Redes sociales opcionales */}
          <div className="flex items-center gap-4 mt-8">
            {profile.socials?.github && (
              <a
                href={profile.socials.github}
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-full bg-white/5 border border-white/10 text-zinc-300 hover:text-[var(--accent)] hover:border-[var(--accent)] transition"
                aria-label="GitHub"
              >
                <GithubIcon/>
              </a>
            )}
            {profile.socials?.linkedin && (
              <a
                href={profile.socials.linkedin}
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-full bg-white/5 border border-white/10 text-zinc-300 hover:text-[var(--accent)] hover:border-[var(--accent)] transition"
                aria-label="LinkedIn"
              >
                <LinkedinIcon/>
              </a>
            )}
            {profile.socials?.instagram && (
              <a
                href={profile.socials.instagram}
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-full bg-white/5 border border-white/10 text-zinc-300 hover:text-[var(--accent)] hover:border-[var(--accent)] transition"
                aria-label="Instagram"
              >
                <InstagramIcon/>
              </a>
            )}
            {profile.socials?.website && (
              <a
                href={profile.socials.website}
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-full bg-white/5 border border-white/10 text-zinc-300 hover:text-[var(--accent)] hover:border-[var(--accent)] transition"
                aria-label="Sitio web"
              >
                <Globe size={18} />
              </a>
            )}
          </div>
        </div>

        <HeroCanvas theme={profile.theme} />
      </section>

      {/* Showcase Proyecto con Lente de Rayos X */}
      <section
        id="proyectos"
        className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20 border-t border-white/5"
      >
        {profile.projects.length > 1 && (
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2">
              {profile.projects.map((p, i) => (
                <button
                  key={p.id || i}
                  onClick={() => setActiveProjectIndex(i)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    i === activeProjectIndex
                      ? "w-8 bg-[var(--accent)]"
                      : "w-2 bg-white/20 hover:bg-white/40"
                  }`}
                  aria-label={`Ver proyecto ${i + 1}`}
                />
              ))}
              <span className="ml-2 text-xs font-mono text-zinc-500">
                {activeProjectIndex + 1} / {profile.projects.length}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  setActiveProjectIndex((prev) =>
                    prev === 0 ? profile.projects.length - 1 : prev - 1
                  )
                }
                className="p-2 rounded-full bg-white/5 border border-white/10 hover:border-[var(--accent)] text-zinc-300 hover:text-[var(--accent)] transition cursor-pointer"
                aria-label="Proyecto anterior"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={() =>
                  setActiveProjectIndex((prev) =>
                    prev === profile.projects.length - 1 ? 0 : prev + 1
                  )
                }
                className="p-2 rounded-full bg-white/5 border border-white/10 hover:border-[var(--accent)] text-zinc-300 hover:text-[var(--accent)] transition cursor-pointer"
                aria-label="Siguiente proyecto"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-10 md:gap-16 items-center">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-[var(--accent)]">
              {project.badge}
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold mt-2 mb-3 sm:mb-4">
              {project.title}
            </h2>
            <p className="text-zinc-400 text-base sm:text-lg mb-6 sm:mb-8">
              {project.summary}
            </p>

            {/* Botones opcionales de tiendas */}
            {(project.storeLinks?.playStore || project.storeLinks?.appStore) && (
              <div className="flex flex-wrap gap-3 mb-8">
                {project.storeLinks?.playStore && (
                  <a
                    href={project.storeLinks.playStore}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/15 hover:border-[var(--accent)] text-sm font-medium transition"
                  >
                    <Smartphone size={16} className="text-[var(--accent)]" />
                    Google Play
                  </a>
                )}
                {project.storeLinks?.appStore && (
                  <a
                    href={project.storeLinks.appStore}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/15 hover:border-[var(--accent)] text-sm font-medium transition"
                  >
                    <Smartphone size={16} className="text-[var(--accent)]" />
                    App Store
                  </a>
                )}
              </div>
            )}

            <div className="space-y-3">
              {project.features.map((feat) => {
                const isActive = activeFeature === feat.id;
                return (
                  <button
                    key={feat.id}
                    onClick={() => setActiveFeature(feat.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition cursor-pointer ${
                      isActive
                        ? "border-[var(--accent)]/50 bg-white/[0.04]"
                        : "border-transparent hover:bg-white/[0.02]"
                    }`}
                  >
                    <h3
                      className={`font-semibold text-sm ${
                        isActive ? "text-[var(--accent)]" : "text-zinc-200"
                      }`}
                    >
                      {feat.title}
                    </h3>
                    {isActive && (
                      <p className="text-sm text-zinc-400 mt-1.5 leading-relaxed">
                        {feat.desc}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <XRayMockup project={project} />
        </div>
      </section>

      {/* Video de presentación (solo si hay URL válida) */}
      {getVideoEmbedUrl(profile.videoUrl) && (
        <section className="max-w-4xl mx-auto px-6 py-16 border-t border-white/5">
          <div className="flex items-center gap-2 mb-6">
            <Play size={16} className="text-[var(--accent)]" />
            <span className="text-xs font-mono uppercase tracking-widest text-[var(--accent)]">
              Video de presentación
            </span>
          </div>
          <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-white/10 bg-black shadow-2xl">
            <iframe
              src={getVideoEmbedUrl(profile.videoUrl)}
              title={`Presentación de ${profile.name}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full"
            />
          </div>
        </section>
      )}

      {/* Footer tipo CV */}
      <footer className="border-t border-white/10 bg-[#070709]/80 mt-12">
        <div className="max-w-6xl mx-auto px-6 py-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Columna 1: Marca + CV */}
          <div className="space-y-4">
            <div>
              <span className="font-bold tracking-widest text-sm text-[var(--accent)]">
                {profile.brandName}
              </span>
              <p className="text-sm text-zinc-300 mt-1">{profile.name}</p>
              <p className="text-xs text-zinc-500 mt-0.5">{profile.email}</p>
            </div>
            {profile.cvUrl && (
              <a
                href={profile.cvUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => {
                  api.trackCvDownload(pathUsername);
                  setProfile((prev) => ({
                    ...prev,
                    cvDownloads: (prev.cvDownloads || 0) + 1,
                  }));
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--accent)] text-black font-semibold text-xs hover:opacity-90 transition"
              >
                <FileDown size={14} />
                Descargar CV
              </a>
            )}
          </div>

          {/* Columna 2: Experiencia */}
          <div className="space-y-3">
            <h4 className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-zinc-400">
              <Briefcase size={13} className="text-[var(--accent)]" />
              Experiencia
            </h4>
            {(profile.experience || []).length > 0 ? (
              <ul className="space-y-2.5">
                {profile.experience.map((item, i) => (
                  <li key={i} className="text-xs">
                    <p className="text-zinc-200 font-medium">{item.role}</p>
                    <p className="text-zinc-500">
                      {item.company}
                      {item.period ? ` · ${item.period}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-zinc-600">Sin registros aún.</p>
            )}
          </div>

          {/* Columna 3: Estudios */}
          <div className="space-y-3">
            <h4 className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-zinc-400">
              <GraduationCap size={13} className="text-[var(--accent)]" />
              Estudios
            </h4>
            {(profile.education || []).length > 0 ? (
              <ul className="space-y-2.5">
                {profile.education.map((item, i) => (
                  <li key={i} className="text-xs">
                    <p className="text-zinc-200 font-medium">{item.title}</p>
                    <p className="text-zinc-500">
                      {item.institution}
                      {item.year ? ` · ${item.year}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-zinc-600">Sin registros aún.</p>
            )}
          </div>

          {/* Columna 4: Referencias y vínculos */}
          <div className="space-y-3">
            <h4 className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-zinc-400">
              <ExternalLink size={13} className="text-[var(--accent)]" />
              Vínculos y referencias
            </h4>
            {(profile.extraLinks || []).length > 0 ? (
              <ul className="space-y-2">
                {profile.extraLinks.map((item, i) => (
                  <li key={i}>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-zinc-300 hover:text-[var(--accent)] transition inline-flex items-center gap-1.5"
                    >
                      {item.label}
                      <ExternalLink size={11} />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-zinc-600">Sin vínculos adicionales.</p>
            )}
          </div>
        </div>

        <div className="border-t border-white/5 py-5 text-center text-[11px] text-zinc-600">
          Hecho en{" "}
          <span className="text-[var(--accent)] font-medium">Valhalla</span> ·{" "}
          {new Date().getFullYear()}
        </div>
      </footer>

      {(!user || user.username === pathUsername) && (
      <StudioDrawer
        isOpen={studioOpen}
        onToggle={() => setStudioOpen((v) => !v)}
        profile={profile}
        onUpdate={updateProfile}
        activeProjectIndex={activeProjectIndex}
        onSelectProject={setActiveProjectIndex}
        onAddProject={handleAddProject}
        onDeleteProject={handleDeleteProject}
        onMoveProject={handleMoveProject}
        onUpdateUsername={handleUpdateUsername}
        onShowToast={showToast}
        user={user}
        onOpenAuth={() => setAuthOpen(true)}
        onSave={handleSave}
        onLogout={handleLogout}
        saving={saving}
        onUploadImage={handleUploadImage}
      />
      )}

      {toast && (
        <div
          className={`fixed bottom-6 left-6 z-[70] px-4 py-2.5 rounded-xl border text-xs font-medium shadow-2xl backdrop-blur-md transition ${
            toast.type === "error"
              ? "bg-red-500/15 border-red-500/30 text-red-300"
              : "bg-[#121215]/95 border-[var(--accent)]/40 text-[var(--accent)]"
          }`}
        >
          {toast.message}
        </div>
      )}

      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}