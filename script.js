/* MODO — landing page interactions */

/* ---------- sticky nav ---------- */
const nav = document.getElementById("nav");
const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 24);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ---------- reveal on scroll ---------- */
const revealObserver = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        revealObserver.unobserve(e.target);
      }
    }
  },
  { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
);
document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

/* dashboards animate their charts when scrolled into view */
const dashObserver = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add("in-view");
        dashObserver.unobserve(e.target);
      }
    }
  },
  { threshold: 0.35 }
);
document.querySelectorAll(".dash").forEach((el) => dashObserver.observe(el));

/* ---------- subtle tilt on hover ---------- */
const fine = window.matchMedia("(pointer: fine)").matches;
const noMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (fine && !noMotion) {
  document.querySelectorAll(".tilt").forEach((card) => {
    const depth = Number(card.dataset.depth || 14);
    card.addEventListener("mousemove", (ev) => {
      const r = card.getBoundingClientRect();
      const x = (ev.clientX - r.left) / r.width - 0.5;
      const y = (ev.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(700px) rotateY(${x * depth * 0.6}deg) rotateX(${-y * depth * 0.6}deg)`;
    });
    card.addEventListener("mouseleave", () => {
      card.style.transform = "";
    });
  });
}

/* ---------- hero attention field (canvas) ----------
   Drifting particles representing scattered signals; particles
   near the pointer (or an idle orbit) get pulled toward it and
   glow yellow — attention made visible. */
const canvas = document.getElementById("attention-field");
if (canvas && !noMotion) {
  const ctx = canvas.getContext("2d");
  let w, h, dpr;
  let particles = [];
  const pointer = { x: 0.5, y: 0.42, active: false };
  let t = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(150, Math.floor((w * h) / 12000));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      r: 0.7 + Math.random() * 1.6,
    }));
  }

  window.addEventListener("resize", resize);
  resize();

  const hero = document.getElementById("hero");
  hero.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = (e.clientX - rect.left) / w;
    pointer.y = (e.clientY - rect.top) / h;
    pointer.active = true;
  });
  hero.addEventListener("mouseleave", () => (pointer.active = false));

  function frame() {
    t += 0.004;
    // idle focus point orbits gently around the center
    const fx = pointer.active ? pointer.x * w : w * (0.5 + 0.13 * Math.cos(t * 1.6));
    const fy = pointer.active ? pointer.y * h : h * (0.44 + 0.1 * Math.sin(t * 2.1));

    ctx.clearRect(0, 0, w, h);

    for (const p of particles) {
      const dx = fx - p.x;
      const dy = fy - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      const reach = Math.min(w, h) * 0.32;
      const pull = Math.max(0, 1 - dist / reach);

      p.vx += (dx / dist) * pull * 0.016;
      p.vy += (dy / dist) * pull * 0.016;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < -20) p.x = w + 20;
      if (p.x > w + 20) p.x = -20;
      if (p.y < -20) p.y = h + 20;
      if (p.y > h + 20) p.y = -20;

      const glow = pull * pull;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + glow * 1.4, 0, Math.PI * 2);
      if (glow > 0.08) {
        ctx.fillStyle = `rgba(255, 212, 0, ${0.18 + glow * 0.6})`;
        ctx.shadowColor = "rgba(255, 212, 0, 0.9)";
        ctx.shadowBlur = 10 * glow;
      } else {
        ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
        ctx.shadowBlur = 0;
      }
      ctx.fill();
      ctx.shadowBlur = 0;

      // faint connective threads near the focus
      if (glow > 0.4) {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(fx, fy);
        ctx.strokeStyle = `rgba(255, 212, 0, ${glow * 0.07})`;
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
    }

    requestAnimationFrame(frame);
  }
  frame();
}

/* ---------- origin section: scattered signals -> focused beam ---------- */
(function buildBeam() {
  const signalsGroup = document.querySelector(".beam-signals");
  const linesGroup = document.querySelector(".beam-lines");
  if (!signalsGroup || !linesGroup) return;

  const NS = "http://www.w3.org/2000/svg";
  const target = { x: 380, y: 260 };

  for (let i = 0; i < 26; i++) {
    const x = 30 + Math.random() * 190;
    const y = 40 + Math.random() * 440;

    const line = document.createElementNS(NS, "path");
    const mx = (x + target.x) / 2 + (Math.random() - 0.5) * 60;
    const my = (y + target.y) / 2 + (Math.random() - 0.5) * 60;
    line.setAttribute("d", `M${x} ${y} Q${mx} ${my} ${target.x} ${target.y}`);
    line.setAttribute("stroke", "url(#beamLine)");
    line.setAttribute("stroke-width", "1");
    line.setAttribute("fill", "none");
    line.setAttribute("opacity", String(0.12 + Math.random() * 0.3));
    linesGroup.appendChild(line);

    const dot = document.createElementNS(NS, "circle");
    dot.setAttribute("cx", x);
    dot.setAttribute("cy", y);
    dot.setAttribute("r", String(1.5 + Math.random() * 2.4));
    dot.setAttribute("fill", "rgba(255,255,255,0.5)");
    dot.style.animation = `heatPulse ${2.5 + Math.random() * 3}s ease-in-out ${-Math.random() * 3}s infinite`;
    signalsGroup.appendChild(dot);
  }
})();
