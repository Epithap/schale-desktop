// Ambient sunlit dust motes + smooth mouse parallax + authentic Blue Archive click ripple FX
export function initStageFX({ canvas, parallaxEl }) {
  const ctx = canvas.getContext('2d');
  let enabled = true;
  let targetX = 0;
  let targetY = 0;
  let curX = 0;
  let curY = 0;
  let width = 0;
  let height = 0;

  const resize = () => {
    width = canvas.width = canvas.clientWidth || window.innerWidth;
    height = canvas.height = canvas.clientHeight || window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);

  const motes = Array.from({ length: 26 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: 1.5 + Math.random() * 3.0,
    vx: 0.12 + Math.random() * 0.22,
    vy: -0.16 - Math.random() * 0.24,
    alpha: 0.20 + Math.random() * 0.42,
    phase: Math.random() * Math.PI * 2,
  }));

  const ripples = [];

  window.addEventListener('pointermove', (e) => {
    if (!enabled) return;
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    targetX = -nx * 12;
    targetY = -ny * 8;
  }, { passive: true });

  window.addEventListener('pointerdown', (e) => {
    if (!enabled) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (y > rect.height) return;

    const shards = Array.from({ length: 5 }, (_, i) => {
      const ang = (Math.PI * 2 * i) / 5 + (Math.random() - 0.5) * 0.5;
      const spd = 2.0 + Math.random() * 1.8;
      return {
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 3.5 + Math.random() * 2.5,
        rot: Math.random() * Math.PI,
      };
    });

    ripples.push({ x, y, born: performance.now(), shards });
  }, { passive: true });

  const tick = (t) => {
    if (enabled) {
      curX += (targetX - curX) * 0.06;
      curY += (targetY - curY) * 0.06;
      parallaxEl.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0) scale(1.03)`;

      ctx.clearRect(0, 0, width, height);

      // Sunlit dust motes
      for (const m of motes) {
        m.x += m.vx + Math.sin(t * 0.0005 + m.phase) * 0.14;
        m.y += m.vy;
        if (m.y < -10) m.y = height + 10;
        if (m.x > width + 10) m.x = -10;
        const glow = m.alpha * (0.7 + 0.3 * Math.sin(t * 0.0014 + m.phase));
        ctx.beginPath();
        ctx.fillStyle = `rgba(255, 252, 232, ${glow.toFixed(3)})`;
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Authentic BA geometric click ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        const age = (t - rp.born) / 460;
        if (age >= 1) {
          ripples.splice(i, 1);
          continue;
        }
        const ease = 1 - Math.pow(1 - age, 3);
        const alpha = (1 - age) * 0.85;

        // Expanding sky-cyan ring
        ctx.save();
        ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 2.4 * (1 - age * 0.6);
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, 8 + ease * 28, 0, Math.PI * 2);
        ctx.stroke();

        // Inner rotated cyan diamond
        ctx.translate(rp.x, rp.y);
        ctx.rotate(Math.PI / 4 + ease * 0.5);
        const ds = 6 + ease * 14;
        ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.9).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(-ds / 2, -ds / 2, ds, ds);
        ctx.restore();

        // Tiny floating cyan/white triangles
        for (const s of rp.shards) {
          s.x += s.vx * (1 - age * 0.55);
          s.y += s.vy * (1 - age * 0.55);
          s.rot += 0.08;
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rot);
          ctx.fillStyle = `rgba(126, 225, 255, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(0, -s.size);
          ctx.lineTo(s.size * 0.85, s.size * 0.7);
          ctx.lineTo(-s.size * 0.85, s.size * 0.7);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  return {
    setEnabled(val) {
      enabled = Boolean(val);
      if (!enabled) {
        parallaxEl.style.transform = 'translate3d(0, 0, 0) scale(1.02)';
        ripples.length = 0;
        ctx.clearRect(0, 0, width, height);
      }
    },
  };
}
