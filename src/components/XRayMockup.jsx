import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function XRayMockup({ project }) {
  const [pos, setPos] = useState({ x: 50, y: 35, active: false });
  const [currentIdx, setCurrentIdx] = useState(0);

  const screenshots = project.screenshots || [];
  const hasScreenshots = screenshots.length > 0;

  const updatePos = (clientX, clientY, target) => {
    const rect = target.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;
    setPos({
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y)),
      active: true,
    });
  };

  const handleMouseMove = (e) => {
    updatePos(e.clientX, e.clientY, e.currentTarget);
  };

  const handleTouchMove = (e) => {
    const touch = e.touches[0];
    if (!touch) return;
    updatePos(touch.clientX, touch.clientY, e.currentTarget);
  };

  const prevImg = (e) => {
    e.stopPropagation();
    setCurrentIdx((i) => (i === 0 ? screenshots.length - 1 : i - 1));
  };

  const nextImg = (e) => {
    e.stopPropagation();
    setCurrentIdx((i) => (i === screenshots.length - 1 ? 0 : i + 1));
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative mx-auto w-full max-w-[300px] p-[10px] rounded-[3rem] bg-zinc-900 border-[3px] border-zinc-700/80 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8)] ring-1 ring-white/10">
        {/* Botones físicos laterales */}
        <div className="hidden sm:block absolute -left-[6px] top-24 w-[3px] h-7 bg-zinc-600 rounded-l-sm" />
        <div className="hidden sm:block absolute -left-[6px] top-36 w-[3px] h-12 bg-zinc-600 rounded-l-sm" />
        <div className="hidden sm:block absolute -left-[6px] top-52 w-[3px] h-12 bg-zinc-600 rounded-l-sm" />
        <div className="hidden sm:block absolute -right-[6px] top-36 w-[3px] h-16 bg-zinc-600 rounded-r-sm" />

        {/* Pantalla interior */}
        <div
          className="relative w-full h-[560px] rounded-[2.3rem] bg-[#0e0e11] overflow-hidden cursor-none select-none border border-black touch-none"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
          onTouchStart={handleTouchMove}
          onTouchMove={handleTouchMove}
          onTouchEnd={() => setPos((p) => ({ ...p, active: false }))}
        >
          {/* Dynamic Island */}
          <div className="absolute top-3 left-1/2 -translate-x-1/2 w-24 h-6 bg-black rounded-full z-20 pointer-events-none flex items-center justify-end pr-2 border border-white/10">
            <span className="w-2.5 h-2.5 rounded-full bg-zinc-900 border border-zinc-700/80" />
          </div>

        {/* CAPA 1: Captura real o tarjetas de ejemplo */}
        {hasScreenshots ? (
          <img
            src={screenshots[currentIdx]}
            alt={`Captura ${currentIdx + 1} de ${project.title}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="p-6 pt-10 h-full flex flex-col justify-between bg-gradient-to-b from-[#151519] to-[#0a0a0c]">
            <div>
              <p className="text-xs uppercase tracking-widest text-[var(--accent)] mb-1">
                {project.title}
              </p>
              <h4 className="text-xl font-semibold text-[#f4f4f0] mb-5">
                {project.mockup.header}
              </h4>

              <div className="space-y-3">
                {project.mockup.cards.map((card, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-2xl bg-white/[0.04] border border-white/10"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-sm text-[#f4f4f0]">
                        {card.title}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--accent-glow)] text-[var(--accent)]">
                        {card.tag}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400">{card.meta}</p>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-[11px] text-center text-zinc-500">
              Desliza el cursor para ver el código
            </p>
          </div>
        )}

        {/* CAPA 2: Rayos X de Código */}
        <div
          className="absolute inset-0 bg-[#050507]/95 p-5 flex items-center transition-opacity duration-200 pointer-events-none z-10"
          style={{
            clipPath: pos.active
              ? `circle(60px at ${pos.x}% ${pos.y}%)`
              : `circle(55px at 50% 28%)`,
          }}
        >
          <pre className="text-[10px] leading-relaxed font-mono text-[var(--accent)] whitespace-pre-wrap break-words opacity-95">
            {project.codeSnippet}
          </pre>
        </div>

        {/* Aro luminoso del lente */}
        <div
          className="absolute w-[120px] h-[120px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--accent)]/60 pointer-events-none shadow-[0_0_25px_var(--accent-glow)] z-10"
          style={{
            left: pos.active ? `${pos.x}%` : "50%",
            top: pos.active ? `${pos.y}%` : "28%",
          }}
        />

          {/* Barra inferior (home indicator) */}
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-28 h-1 bg-white/30 rounded-full z-20 pointer-events-none" />
        </div>
      </div>

      {/* Controles de galería si hay más de 1 captura */}
      {screenshots.length > 1 && (
        <div className="flex items-center gap-3">
          <button
            onClick={prevImg}
            className="p-2 rounded-full bg-white/5 border border-white/10 hover:border-[var(--accent)] transition cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-xs font-mono text-zinc-400">
            {currentIdx + 1} / {screenshots.length}
          </span>
          <button
            onClick={nextImg}
            className="p-2 rounded-full bg-white/5 border border-white/10 hover:border-[var(--accent)] transition cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}