import { SlidersHorizontal, X, Upload, Trash2, Save, LogOut } from "lucide-react";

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
  user,
  onOpenAuth,
  onSave,
  onLogout,
  saving,
  onUploadImage,
}) {
  const project = profile.projects[0];

  const updateProject = (patch) => {
    const updated = profile.projects.map((p, i) =>
      i === 0 ? { ...p, ...patch } : p
    );
    onUpdate({ projects: updated });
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
      <button
        onClick={onToggle}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#121215]/80 backdrop-blur-md border border-white/15 text-sm text-[#f4f4f0] hover:border-[var(--accent)] transition cursor-pointer shadow-xl"
      >
        <SlidersHorizontal size={16} className="text-[var(--accent)]" />
        Modo Estudio
      </button>

      {isOpen && (
        <aside className="fixed top-0 right-0 z-50 w-80 h-full bg-[#0e0e11]/95 backdrop-blur-xl border-l border-white/10 p-6 flex flex-col gap-5 shadow-2xl overflow-y-auto">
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

          <div className="space-y-2">
            <label className="text-xs text-zinc-400">Nombre visible</label>
            <input
              type="text"
              value={profile.name}
              onChange={(e) => onUpdate({ name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="space-y-2">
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
              <button
                onClick={() => updateProject({ screenshots: [] })}
                className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 cursor-pointer"
              >
                <Trash2 size={12} /> Limpiar capturas
              </button>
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
          </div>

          {/* Sesión y guardado en PostgreSQL */}
          <div className="mt-auto pt-4 border-t border-white/10 space-y-2.5">
            {user ? (
              <>
                <button
                  onClick={onSave}
                  disabled={saving}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[var(--accent)] text-black font-semibold text-xs hover:opacity-90 transition cursor-pointer disabled:opacity-50"
                >
                  <Save size={14} />
                  {saving ? "Guardando..." : "Guardar cambios"}
                </button>
                <div className="flex items-center justify-between text-[11px] text-zinc-400 px-1">
                  <span>@{user.username}</span>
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