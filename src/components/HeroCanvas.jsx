import { useEffect, useRef } from "react";

const CHARS = ["{", "}", "<", ">", "/", "0", "1", "=", ";", "λ", "Δ", "▪"];

export default function HeroCanvas({ theme }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let animationFrameId;

    const accentMap = {
      esmeralda: "#34d399",
      ambar: "#f59e0b",
      cian: "#38bdf8",
    };
    const accent = accentMap[theme] || accentMap.esmeralda;

    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);

    const mouse = { x: -9999, y: -9999 };
    const handleMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };
    const handleLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };

    const handleResize = () => {
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };

    canvas.addEventListener("mousemove", handleMove);
    canvas.addEventListener("mouseleave", handleLeave);
    window.addEventListener("resize", handleResize);

    // Creamos puntos en una cuadrícula recortada en forma circular
    const spacing = 22;
    const particles = [];
    const radius = Math.min(width, height) * 0.42;
    const cx = width / 2;
    const cy = height / 2;

    for (let y = 0; y < height; y += spacing) {
      for (let x = 0; x < width; x += spacing) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < radius) {
          particles.push({
            baseX: x,
            baseY: y,
            x,
            y,
            char: CHARS[Math.floor(Math.random() * CHARS.length)],
            alpha: Math.max(0.15, 1 - dist / radius),
          });
        }
      }
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.font = "13px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let p of particles) {
        const dx = mouse.x - p.x;
        const dy = mouse.y - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const maxDist = 110;

        if (dist < maxDist) {
          const force = (maxDist - dist) / maxDist;
          p.x -= (dx / dist) * force * 6;
          p.y -= (dy / dist) * force * 6;
          ctx.fillStyle = "#f4f4f0";
          ctx.globalAlpha = 1;
        } else {
          p.x += (p.baseX - p.x) * 0.08;
          p.y += (p.baseY - p.y) * 0.08;
          ctx.fillStyle = accent;
          ctx.globalAlpha = p.alpha * 0.85;
        }

        ctx.fillText(p.char, p.x, p.y);
      }

      ctx.globalAlpha = 1;
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      canvas.removeEventListener("mousemove", handleMove);
      canvas.removeEventListener("mouseleave", handleLeave);
      window.removeEventListener("resize", handleResize);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-[380px] md:h-[460px] cursor-crosshair select-none"
    />
  );
}