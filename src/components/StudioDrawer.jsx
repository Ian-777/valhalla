import { useState, useEffect, useRef } from "react";

import { QRCodeCanvas } from "qrcode.react";

import {
  SlidersHorizontal,
  X,
  Upload,
  Trash2,
  Save,
  LogOut,
  Plus,
  ArrowLeft,
  ArrowRight,
  Copy,
  QrCode,
  Download,
} from "lucide-react";

const THEMES = [
  { id: "esmeralda", label: "Esmeralda", color: "#34d399" },
  { id: "ambar", label: "Ámbar", color: "#f59e0b" },
  { id: "cian", label: "Cian", color: "#38bdf8" },
];

export default function StudioDrawer({
  isOpen,
  onToggle,
  profile,
  onUpdate,
  activeProjectIndex,
  onSelectProject,
  onAddProject,
  onDeleteProject,
  onMoveProject,
  onUpdateUsername,
  onShowToast,
  user,
  onOpenAuth,
  onSave,
  onLogout,
  saving,
  onUploadImage,
}) {
  const project = profile.projects[activeProjectIndex] || profile.projects[0];

  const [newUsername, setNewUsername] = useState(user?.username || "");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [showQr, setShowQr] = useState(false);
  const qrRef = useRef(null);

  const handleDownloadQr = () => {
    const canvas = qrRef.current?.querySelector("canvas");
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = url;
    link.download = `valhalla-qr-${user.username}.png`;
    link.click();
    onShowToast?.("QR descargado en PNG");
  };

  useEffect(() => {
    setNewUsername(user?.username || "");
  }, [user?.username]);

  // Si cambias de proyecto, se reinicia la confirmación
  useEffect(() => {
    setConfirmDelete(false);
  }, [activeProjectIndex]);

  const updateProject = (patch) => {
    const updated = profile.projects.map((p, i) =>
      i === activeProjectIndex ? { ...p, ...patch } : p
    );
    onUpdate({ projects: updated });
  };

  const updateFeature = (index, patch) => {
    const features = (project.features || []).map((f, i) =>
      i === index ? { ...f, ...patch } : f
    );
    updateProject({ features });
  };

  const addFeature = () => {
    const next = [
      ...(project.features || []),
      {
        id: `feat-${Date.now()}`,
        title: "Nueva característica",
        desc: "Describe qué hace esta funcionalidad.",
      },
    ];
    updateProject({ features: next });
  };

  const removeFeature = (index) => {
    const next = (project.features || []).filter((_, i) => i !== index);
    updateProject({ features: next });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (user && onUploadImage) {
      try {
        const url = await onUploadImage(file);
        updateProject({ screenshots: [...(project.screenshots || []), url] });
      } catch (err) {
        alert(err.message);
      }
    } else {
      const url = URL.createObjectURL(file);
      updateProject({ screenshots: [...(project.screenshots || []), url] });
    }
  };

  return (
    <>
      {/* Subido a bottom-16 para que no lo tape el badge de Netlify */}
      <button
        onClick={onToggle}
        className="fixed bottom-16 right-6 z-40 flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#121215]/90 backdrop-blur-md border border-white/15 text-sm text-[#f4f4f0] hover:border-[var(--accent)] transition cursor-pointer shadow-xl"
      >
        <SlidersHorizontal size={16} className="text-[var(--accent)]" />
        Modo Estudio
      </button>

      {isOpen && (
        <aside className="fixed top-0 right-0 z-50 w-96 max-w-full h-full bg-[#0e0e11]/95 backdrop-blur-xl border-l border-white/10 p-6 flex flex-col gap-5 shadow-2xl overflow-y-auto">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold tracking-wide text-sm uppercase text-[var(--accent)]">
              Valhalla Studio
            </h3>
            <button
              onClick={onToggle}
              className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* PERFIL */}
          <div className="space-y-2">
            <label className="text-xs text-zinc-400">Nombre visible</label>
            <input
              type="text"
              value={profile.name}
              onChange={(e) => onUpdate({ name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm focus:outline-none focus:border-[var(--accent)]"
            />
            <label className="text-xs text-zinc-400 block pt-1">Rol / Etiqueta</label>
            <input
              type="text"
              value={profile.role || ""}
              onChange={(e) => onUpdate({ role: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-[var(--accent)]"
            />
            <label className="text-xs text-zinc-400 block pt-1">Título principal (Hero)</label>
            <textarea
              rows={2}
              value={profile.headline || ""}
              onChange={(e) => onUpdate({ headline: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-[var(--accent)] resize-none"
            />
            <label className="text-xs text-zinc-400 block pt-1">Descripción (Hero)</label>
            <textarea
              rows={3}
              value={profile.subheadline || ""}
              onChange={(e) => onUpdate({ subheadline: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-[var(--accent)] resize-none"
            />
            <label className="text-xs text-zinc-400 block pt-1">Correo de contacto</label>
            <input
              type="email"
              value={profile.email || ""}
              onChange={(e) => onUpdate({ email: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          {/* TEMA */}
          <div className="space-y-2 pt-3 border-t border-white/10">
            <label className="text-xs text-zinc-400">Paleta de acento</label>
            <div className="grid grid-cols-3 gap-2">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => onUpdate({ theme: t.id })}
                  className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border text-xs cursor-pointer transition ${
                    profile.theme === t.id
                      ? "border-[var(--accent)] bg-white/10"
                      : "border-white/10 bg-white/[0.02] hover:bg-white/5"
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: t.color }}
                  />
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* SELECTOR Y CREACIÓN DE PROYECTOS */}
          <div className="space-y-2 pt-3 border-t border-white/10">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[var(--accent)] uppercase">
                Proyectos ({profile.projects.length})
              </label>
              <button
                onClick={onAddProject}
                className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <Plus size={12} /> Nuevo
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {profile.projects.map((p, i) => (
                <button
                  key={p.id || i}
                  onClick={() => onSelectProject(i)}
                  className={`text-xs px-2.5 py-1 rounded-lg border cursor-pointer transition ${
                    i === activeProjectIndex
                      ? "border-[var(--accent)] bg-white/10 text-white"
                      : "border-white/10 text-zinc-400 hover:bg-white/5"
                  }`}
                >
                  {p.title || `Proyecto ${i + 1}`}
                </button>
              ))}
            </div>
          </div>

          {/* DETALLES DEL PROYECTO ACTIVO */}
          <div className="space-y-2 pt-2">
            {profile.projects.length > 1 && (
              <div className="flex items-center justify-between gap-2 pb-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={activeProjectIndex === 0}
                    onClick={() => onMoveProject(activeProjectIndex, -1)}
                    className="flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg bg-white/5 border border-white/10 hover:border-[var(--accent)] disabled:opacity-30 cursor-pointer"
                    title="Mover antes"
                  >
                    <ArrowLeft size={12} /> Antes
                  </button>
                  <button
                    type="button"
                    disabled={activeProjectIndex === profile.projects.length - 1}
                    onClick={() => onMoveProject(activeProjectIndex, 1)}
                    className="flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg bg-white/5 border border-white/10 hover:border-[var(--accent)] disabled:opacity-30 cursor-pointer"
                    title="Mover después"
                  >
                    Después <ArrowRight size={12} />
                  </button>
                </div>
                {confirmDelete ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteProject(activeProjectIndex);
                        setConfirmDelete(false);
                      }}
                      className="px-2 py-1 rounded-lg bg-red-500 text-white text-[11px] font-medium hover:bg-red-600 transition cursor-pointer"
                    >
                      ¿Confirmar?
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2 py-1 rounded-lg bg-white/10 text-zinc-300 text-[11px] hover:bg-white/20 transition cursor-pointer"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 size={12} /> Eliminar
                  </button>
                )}
              </div>
            )}
            <label className="text-xs text-zinc-400">Etiqueta del proyecto</label>
            <input
              type="text"
              value={project.badge || ""}
              onChange={(e) => updateProject({ badge: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-[var(--accent)]"
            />
            <label className="text-xs text-zinc-400 block pt-1">Título del proyecto</label>
            <input
              type="text"
              value={project.title || ""}
              onChange={(e) => updateProject({ title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-[var(--accent)]"
            />
            <label className="text-xs text-zinc-400 block pt-1">Descripción del proyecto</label>
            <textarea
              rows={3}
              value={project.summary || ""}
              onChange={(e) => updateProject({ summary: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-[var(--accent)] resize-none"
            />
            <label className="text-xs text-zinc-400 block pt-1">Código (Lente Rayos X)</label>
            <textarea
              rows={4}
              value={project.codeSnippet || ""}
              onChange={(e) => updateProject({ codeSnippet: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-[11px] font-mono focus:outline-none focus:border-[var(--accent)] resize-none"
            />
          </div>

          {/* BOTONES DE FUNCIONAMIENTO (FEATURES) */}
          <div className="space-y-2 pt-3 border-t border-white/10">
            <div className="flex items-center justify-between">
              <label className="text-xs text-zinc-400">
                Botones de funcionamiento ({project.features?.length || 0})
              </label>
              <button
                onClick={addFeature}
                className="flex items-center gap-1 text-[11px] text-[var(--accent)] hover:underline cursor-pointer"
              >
                <Plus size={12} /> Agregar
              </button>
            </div>
            {(project.features || []).map((feat, idx) => (
              <div
                key={feat.id || idx}
                className="p-2.5 rounded-lg bg-white/[0.03] border border-white/10 space-y-1.5"
              >
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    placeholder="Título del botón"
                    value={feat.title}
                    onChange={(e) => updateFeature(idx, { title: e.target.value })}
                    className="flex-1 px-2 py-1 rounded bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    onClick={() => removeFeature(idx)}
                    className="p-1 text-red-400 hover:text-red-300 cursor-pointer"
                    title="Eliminar"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <textarea
                  rows={2}
                  placeholder="Descripción del funcionamiento"
                  value={feat.desc}
                  onChange={(e) => updateFeature(idx, { desc: e.target.value })}
                  className="w-full px-2 py-1 rounded bg-white/5 border border-white/10 text-[11px] focus:outline-none focus:border-[var(--accent)] resize-none"
                />
              </div>
            ))}
          </div>

          {/* Capturas del mockup */}
          <div className="space-y-2 pt-3 border-t border-white/10">
            <label className="text-xs text-zinc-400">
              Capturas del proyecto ({project.screenshots?.length || 0})
            </label>
            <label className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-lg border border-dashed border-white/20 hover:border-[var(--accent)] text-xs cursor-pointer transition">
              <Upload size={14} className="text-[var(--accent)]" />
              Subir captura al mockup
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
            {project.screenshots?.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="grid grid-cols-3 gap-2">
                  {project.screenshots.map((url, idx) => (
                    <div
                      key={idx}
                      className="relative group rounded-lg overflow-hidden border border-white/10 aspect-square bg-black/40"
                    >
                      <img
                        src={url}
                        alt={`Captura ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateProject({
                            screenshots: project.screenshots.filter(
                              (_, i) => i !== idx
                            ),
                          })
                        }
                        className="absolute top-1 right-1 p-1 rounded-full bg-black/75 text-white hover:bg-red-500 transition cursor-pointer"
                        title="Eliminar captura"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => updateProject({ screenshots: [] })}
                  className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 cursor-pointer"
                >
                  <Trash2 size={12} /> Limpiar capturas
                </button>
              </div>
            )}
          </div>

          {/* Enlaces de tiendas */}
          <div className="space-y-2 pt-3 border-t border-white/10">
            <label className="text-xs text-zinc-400">Google Play (opcional)</label>
            <input
              type="url"
              placeholder="https://play.google.com/..."
              value={project.storeLinks?.playStore || ""}
              onChange={(e) =>
                updateProject({
                  storeLinks: { ...project.storeLinks, playStore: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-[var(--accent)]"
            />
            <label className="text-xs text-zinc-400 block pt-1">
              App Store (opcional)
            </label>
            <input
              type="url"
              placeholder="https://apps.apple.com/..."
              value={project.storeLinks?.appStore || ""}
              onChange={(e) =>
                updateProject({
                  storeLinks: { ...project.storeLinks, appStore: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          {/* Redes sociales */}
          <div className="space-y-2 pt-3 border-t border-white/10">
            <label className="text-xs text-zinc-400">GitHub</label>
            <input
              type="url"
              placeholder="https://github.com/usuario"
              value={profile.socials?.github || ""}
              onChange={(e) =>
                onUpdate({ socials: { ...profile.socials, github: e.target.value } })
              }
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-[var(--accent)]"
            />
            <label className="text-xs text-zinc-400 block pt-1">LinkedIn</label>
            <input
              type="url"
              placeholder="https://linkedin.com/in/usuario"
              value={profile.socials?.linkedin || ""}
              onChange={(e) =>
                onUpdate({
                  socials: { ...profile.socials, linkedin: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-[var(--accent)]"
            />
            <label className="text-xs text-zinc-400 block pt-1">Instagram</label>
            <input
              type="url"
              placeholder="https://instagram.com/usuario"
              value={profile.socials?.instagram || ""}
              onChange={(e) =>
                onUpdate({
                  socials: { ...profile.socials, instagram: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-[var(--accent)]"
            />
            <label className="text-xs text-zinc-400 block pt-1">Sitio web</label>
            <input
              type="url"
              placeholder="https://tudominio.com"
              value={profile.socials?.website || ""}
              onChange={(e) =>
                onUpdate({
                  socials: { ...profile.socials, website: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-[var(--accent)]"
            />
            <label className="text-xs text-zinc-400 block pt-1">
              WhatsApp (con código de país, ej. 573001234567)
            </label>
            <input
              type="tel"
              placeholder="573001234567"
              value={profile.socials?.whatsapp || ""}
              onChange={(e) =>
                onUpdate({
                  socials: { ...profile.socials, whatsapp: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          {/* CV y Video de presentación */}
          <div className="space-y-2 pt-3 border-t border-white/10">
            <label className="text-xs font-semibold text-[var(--accent)] uppercase">
              CV y Video de presentación
            </label>
            <label className="text-xs text-zinc-400 block pt-1">
              Enlace para descargar CV (PDF / Drive)
            </label>
            <input
              type="url"
              placeholder="https://drive.google.com/..."
              value={profile.cvUrl || ""}
              onChange={(e) => onUpdate({ cvUrl: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-[var(--accent)]"
            />
            <label className="text-xs text-zinc-400 block pt-1">
              Video de presentación (YouTube o Loom)
            </label>
            <input
              type="url"
              placeholder="https://youtu.be/... o https://www.loom.com/share/..."
              value={profile.videoUrl || ""}
              onChange={(e) => onUpdate({ videoUrl: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          {/* Experiencia */}
          <div className="space-y-2 pt-3 border-t border-white/10">
            <div className="flex items-center justify-between">
              <label className="text-xs text-zinc-400">
                Experiencia ({profile.experience?.length || 0})
              </label>
              <button
                onClick={() =>
                  onUpdate({
                    experience: [
                      ...(profile.experience || []),
                      { role: "Cargo", company: "Empresa", period: "2024" },
                    ],
                  })
                }
                className="flex items-center gap-1 text-[11px] text-[var(--accent)] hover:underline cursor-pointer"
              >
                <Plus size={12} /> Agregar
              </button>
            </div>
            {(profile.experience || []).map((item, idx) => (
              <div
                key={idx}
                className="p-2 rounded-lg bg-white/[0.03] border border-white/10 space-y-1.5"
              >
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    placeholder="Cargo"
                    value={item.role}
                    onChange={(e) =>
                      onUpdate({
                        experience: profile.experience.map((x, i) =>
                          i === idx ? { ...x, role: e.target.value } : x
                        ),
                      })
                    }
                    className="flex-1 px-2 py-1 rounded bg-white/5 border border-white/10 text-xs focus:outline-none"
                  />
                  <button
                    onClick={() =>
                      onUpdate({
                        experience: profile.experience.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="p-1 text-red-400 cursor-pointer"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    placeholder="Empresa"
                    value={item.company}
                    onChange={(e) =>
                      onUpdate({
                        experience: profile.experience.map((x, i) =>
                          i === idx ? { ...x, company: e.target.value } : x
                        ),
                      })
                    }
                    className="px-2 py-1 rounded bg-white/5 border border-white/10 text-[11px] focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Periodo"
                    value={item.period}
                    onChange={(e) =>
                      onUpdate({
                        experience: profile.experience.map((x, i) =>
                          i === idx ? { ...x, period: e.target.value } : x
                        ),
                      })
                    }
                    className="px-2 py-1 rounded bg-white/5 border border-white/10 text-[11px] focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Estudios */}
          <div className="space-y-2 pt-3 border-t border-white/10">
            <div className="flex items-center justify-between">
              <label className="text-xs text-zinc-400">
                Estudios ({profile.education?.length || 0})
              </label>
              <button
                onClick={() =>
                  onUpdate({
                    education: [
                      ...(profile.education || []),
                      { title: "Título / Curso", institution: "Institución", year: "2024" },
                    ],
                  })
                }
                className="flex items-center gap-1 text-[11px] text-[var(--accent)] hover:underline cursor-pointer"
              >
                <Plus size={12} /> Agregar
              </button>
            </div>
            {(profile.education || []).map((item, idx) => (
              <div
                key={idx}
                className="p-2 rounded-lg bg-white/[0.03] border border-white/10 space-y-1.5"
              >
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    placeholder="Título o curso"
                    value={item.title}
                    onChange={(e) =>
                      onUpdate({
                        education: profile.education.map((x, i) =>
                          i === idx ? { ...x, title: e.target.value } : x
                        ),
                      })
                    }
                    className="flex-1 px-2 py-1 rounded bg-white/5 border border-white/10 text-xs focus:outline-none"
                  />
                  <button
                    onClick={() =>
                      onUpdate({
                        education: profile.education.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="p-1 text-red-400 cursor-pointer"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    placeholder="Institución"
                    value={item.institution}
                    onChange={(e) =>
                      onUpdate({
                        education: profile.education.map((x, i) =>
                          i === idx ? { ...x, institution: e.target.value } : x
                        ),
                      })
                    }
                    className="px-2 py-1 rounded bg-white/5 border border-white/10 text-[11px] focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Año"
                    value={item.year}
                    onChange={(e) =>
                      onUpdate({
                        education: profile.education.map((x, i) =>
                          i === idx ? { ...x, year: e.target.value } : x
                        ),
                      })
                    }
                    className="px-2 py-1 rounded bg-white/5 border border-white/10 text-[11px] focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Vínculos adicionales / Referencias */}
          <div className="space-y-2 pt-3 border-t border-white/10">
            <div className="flex items-center justify-between">
              <label className="text-xs text-zinc-400">
                Vínculos y referencias ({profile.extraLinks?.length || 0})
              </label>
              <button
                onClick={() =>
                  onUpdate({
                    extraLinks: [
                      ...(profile.extraLinks || []),
                      { label: "Nuevo vínculo", url: "https://" },
                    ],
                  })
                }
                className="flex items-center gap-1 text-[11px] text-[var(--accent)] hover:underline cursor-pointer"
              >
                <Plus size={12} /> Agregar
              </button>
            </div>
            {(profile.extraLinks || []).map((item, idx) => (
              <div
                key={idx}
                className="p-2 rounded-lg bg-white/[0.03] border border-white/10 space-y-1.5"
              >
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    placeholder="Nombre del enlace"
                    value={item.label}
                    onChange={(e) =>
                      onUpdate({
                        extraLinks: profile.extraLinks.map((x, i) =>
                          i === idx ? { ...x, label: e.target.value } : x
                        ),
                      })
                    }
                    className="flex-1 px-2 py-1 rounded bg-white/5 border border-white/10 text-xs focus:outline-none"
                  />
                  <button
                    onClick={() =>
                      onUpdate({
                        extraLinks: profile.extraLinks.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="p-1 text-red-400 cursor-pointer"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <input
                  type="url"
                  placeholder="https://..."
                  value={item.url}
                  onChange={(e) =>
                    onUpdate({
                      extraLinks: profile.extraLinks.map((x, i) =>
                        i === idx ? { ...x, url: e.target.value } : x
                      ),
                    })
                  }
                  className="w-full px-2 py-1 rounded bg-white/5 border border-white/10 text-[11px] focus:outline-none"
                />
              </div>
            ))}
          </div>

          {/* Sesión y guardado en PostgreSQL */}
          <div className="mt-auto pt-4 border-t border-white/10 space-y-2.5">
            {user ? (
              <>
              <div className="grid grid-cols-2 gap-2 pb-2">
                  <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/10 text-center">
                    <p className="text-lg font-bold text-[var(--accent)]">
                      {profile.views ?? 0}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-zinc-400">
                      Visitas
                    </p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/10 text-center">
                    <p className="text-lg font-bold text-[var(--accent)]">
                      {profile.cvDownloads ?? 0}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-zinc-400">
                      Descargas CV
                    </p>
                  </div>
                </div>
                <div className="space-y-1.5 pb-2">
                  <label className="text-[11px] text-zinc-400">
                    Tu URL pública (valhalla-studio-app.netlify.app/...)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      placeholder="tu-usuario"
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs font-mono focus:outline-none focus:border-[var(--accent)]"
                    />
                    <button
                      type="button"
                      disabled={
                        !newUsername.trim() ||
                        newUsername.trim().toLowerCase() === user.username
                      }
                      onClick={() => onUpdateUsername(newUsername)}
                      className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-medium disabled:opacity-30 cursor-pointer"
                    >
                      Cambiar
                    </button>
                  </div>
                </div>
                <button
                  onClick={onSave}
                  disabled={saving}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[var(--accent)] text-black font-semibold text-xs hover:opacity-90 transition cursor-pointer disabled:opacity-50"
                >
                  <Save size={14} />
                  {saving ? "Guardando..." : "Guardar cambios"}
                </button>
                <div className="flex items-center justify-between text-[11px] text-zinc-400 px-1">
                  <div className="flex items-center gap-2">
                    <a
                      href={`/${user.username}`}
                      className="hover:text-[var(--accent)] transition font-mono"
                      title="Abrir mi URL pública"
                    >
                      /{user.username}
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        const url = `${window.location.origin}/${user.username}`;
                        navigator.clipboard.writeText(url);
                        onShowToast?.("Enlace copiado al portapapeles");
                      }}
                      className="p-1 rounded hover:bg-white/10 hover:text-[var(--accent)] transition cursor-pointer"
                      title="Copiar mi enlace"
                    >
                      <Copy size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowQr((v) => !v)}
                      className={`p-1 rounded hover:bg-white/10 transition cursor-pointer ${
                        showQr
                          ? "text-[var(--accent)] bg-white/10"
                          : "hover:text-[var(--accent)]"
                      }`}
                      title="Ver / Descargar QR"
                    >
                      <QrCode size={12} />
                    </button>
                  </div>

                  {showQr && (
                  <div className="mt-2 p-3 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col items-center gap-3">
                    <div
                      ref={qrRef}
                      className="p-2.5 bg-white rounded-xl shadow-md"
                    >
                      <QRCodeCanvas
                        value={`${window.location.origin}/${user.username}`}
                        size={140}
                        bgColor="#ffffff"
                        fgColor="#09090b"
                        level="H"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadQr}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-black font-semibold text-xs hover:opacity-90 transition cursor-pointer"
                    >
                      <Download size={13} />
                      Descargar QR (PNG)
                    </button>
                  </div>
                )}
                
                  <button
                    onClick={onLogout}
                    className="flex items-center gap-1 hover:text-red-400 transition cursor-pointer"
                  >
                    <LogOut size={12} /> Salir
                  </button>
                </div>
              </>
            ) : (
              <button
                onClick={onOpenAuth}
                className="w-full py-2.5 rounded-xl bg-[var(--accent)] text-black font-semibold text-xs hover:opacity-90 transition cursor-pointer"
              >
                Iniciar sesión para guardar
              </button>
            )}
          </div>
        </aside>
      )}
    </>
  );
}