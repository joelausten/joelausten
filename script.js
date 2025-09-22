/* =========================
   NAV + SCROLL BEHAVIOR
   ========================= */

// Always start at the top on refresh (prevents “stuck mid page”)
if ("scrollRestoration" in history) history.scrollRestoration = "manual";

// If the page comes from bfcache (Safari/Firefox back/forward), still force top
window.addEventListener("pageshow", (e) => {
  if (e.persisted) window.scrollTo(0, 0);
});

// Also ensure top right after DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  window.scrollTo(0, 0);
});

let lastScrollY = window.scrollY;
const navbar = document.querySelector(".navbar");

// Guard so navbar logic ignores our own smooth scrolls
let programmaticScroll = false;
const NAV_GUARD_MS = 500;

window.addEventListener(
  "scroll",
  () => {
    const currentScroll = window.scrollY;

    // Ignore our own scrolls and Safari bounce edges
    if (programmaticScroll) return;
    if (currentScroll <= 0 || currentScroll + window.innerHeight >= document.body.scrollHeight) return;

    if (currentScroll > lastScrollY) {
      // scrolling down → hide navbar
      navbar.style.transform = "translateY(-100%)";
      navbar.style.opacity = "0";
    } else {
      // scrolling up → show navbar
      navbar.style.transform = "translateY(0)";
      navbar.style.opacity = "1";
    }
    lastScrollY = currentScroll;
  },
  { passive: true }
);

// “Get Started” → smooth scroll to #guarantee (no hash in URL)
const getStartedBtn = document.getElementById("get-started");
if (getStartedBtn) {
  getStartedBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const target = document.getElementById("guarantee");
    if (!target) return;

    programmaticScroll = true;
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => {
      programmaticScroll = false;
    }, NAV_GUARD_MS);
  });
}

// If you later wire navbar links to in-page sections (e.g. #skills), smooth-scroll them too.
// External pages will continue to work normally.
document.querySelectorAll('.navbar a[href^="#"]').forEach((a) => {
  a.addEventListener("click", (e) => {
    const id = a.getAttribute("href").slice(1);
    const section = document.getElementById(id);
    if (!section) return; // not an in-page link → let browser handle it
    e.preventDefault();
    programmaticScroll = true;
    section.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => {
      programmaticScroll = false;
    }, NAV_GUARD_MS);
  });
});

// Help anchor scrolling with a fixed header
document.documentElement.style.scrollPaddingTop =
  getComputedStyle(document.documentElement).getPropertyValue("--nav-h") || "80px";

/* =========================
   HERO CANVAS ANIMATION
   ========================= */

class HeroAnimation {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.particles = [];
    this.mouse = { x: 0, y: 0 };
    this.animationId = null;

    // Theme colors (read from CSS variables with fallbacks)
    const css = getComputedStyle(document.documentElement);
    this.BG = (css.getPropertyValue("--bg-dark") || "#0d0d0f").trim();

    // Keep fixed RGB so behavior is identical; values match your CSS palette
    this.ACCENT_RGB = "0, 240, 255"; // --accent (#00f0ff)
    this.GLOW_RGB = "0, 245, 160";   // --accent-glow (#00f5a0)

    this.init();
  }

  init() {
    // Create canvas
    this.canvas = document.createElement("canvas");
    Object.assign(this.canvas.style, {
      position: "absolute",
      top: "0",
      left: "0",
      width: "100%",
      height: "100%",
      zIndex: "0",
      pointerEvents: "none",
    });

    const heroSection = document.getElementById("hero");
    heroSection.insertBefore(this.canvas, heroSection.firstChild);

    this.ctx = this.canvas.getContext("2d");

    // Size + particles
    this.resize();
    this.createParticles();

    // Events
    window.addEventListener("resize", () => this.resize());
    heroSection.addEventListener("mousemove", (e) => this.updateMouse(e));
    heroSection.addEventListener("mouseleave", () => this.resetMouse());

    // Go!
    this.animate();
  }

    resize() {
        const heroSection = document.getElementById("hero");
        this.canvas.width = heroSection.offsetWidth;
        this.canvas.height = heroSection.offsetHeight; // fill hero height
        this.createParticles();
    }

  createParticles() {
    this.particles = [];
    const numParticles = Math.floor((this.canvas.width * this.canvas.height) / 8000);

    for (let i = 0; i < numParticles; i++) {
      this.particles.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        radius: Math.random() * 2 + 1,
        alpha: Math.random() * 0.5 + 0.3,
        originalX: 0,
        originalY: 0,
        pulse: Math.random() * Math.PI * 2,
      });

      this.particles[i].originalX = this.particles[i].x;
      this.particles[i].originalY = this.particles[i].y;
    }
  }

  updateMouse(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = e.clientX - rect.left;
    this.mouse.y = e.clientY - rect.top;
  }

  resetMouse() {
    this.mouse.x = -999;
    this.mouse.y = -999;
  }

  animate() {
    // Background
    this.ctx.fillStyle = this.BG;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const time = Date.now() * 0.001;

    // Particles
    this.particles.forEach((p, idx) => {
      p.x += p.vx;
      p.y += p.vy;

      // wave motion
      p.x += Math.sin(time + idx * 0.1) * 0.3;
      p.y += Math.cos(time + idx * 0.15) * 0.2;

      // mouse repulsion
      if (this.mouse.x > -999) {
        const dx = this.mouse.x - p.x;
        const dy = this.mouse.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 100) {
          const f = (100 - dist) / 100;
          p.x -= dx * f * 0.02;
          p.y -= dy * f * 0.02;
        }
      }

      // wrap
      if (p.x < -10) p.x = this.canvas.width + 10;
      if (p.x > this.canvas.width + 10) p.x = -10;
      if (p.y < -10) p.y = this.canvas.height + 10;
      if (p.y > this.canvas.height + 10) p.y = -10;

      // pulse
      p.pulse += 0.02;
      const a = p.alpha + Math.sin(p.pulse) * 0.2;

      // dot
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(${this.ACCENT_RGB}, ${a})`;
      this.ctx.fill();

      // glow
      const g = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 3);
      g.addColorStop(0, `rgba(${this.ACCENT_RGB}, ${a * 0.3})`);
      g.addColorStop(1, `rgba(${this.ACCENT_RGB}, 0)`);
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.radius * 3, 0, Math.PI * 2);
      this.ctx.fillStyle = g;
      this.ctx.fill();
    });

    this.drawConnections();
    this.drawFloatingShapes(time);

    this.animationId = requestAnimationFrame(() => this.animate());
  }

  drawConnections() {
    for (let i = 0; i < this.particles.length; i++) {
      for (let j = i + 1; j < this.particles.length; j++) {
        const dx = this.particles[i].x - this.particles[j].x;
        const dy = this.particles[i].y - this.particles[j].y;
        const d = Math.hypot(dx, dy);
        if (d < 80) {
          const a = ((80 - d) / 80) * 0.3;
          this.ctx.strokeStyle = `rgba(${this.GLOW_RGB}, ${a})`;
          this.ctx.lineWidth = 0.5;
          this.ctx.beginPath();
          this.ctx.moveTo(this.particles[i].x, this.particles[i].y);
          this.ctx.lineTo(this.particles[j].x, this.particles[j].y);
          this.ctx.stroke();
        }
      }
    }
  }

  drawFloatingShapes(time) {
    // triangles (accent)
    for (let i = 0; i < 3; i++) {
      const x = this.canvas.width * (0.2 + i * 0.3) + Math.sin(time * 0.3 + i) * 50;
      const y = this.canvas.height * (0.3 + i * 0.2) + Math.cos(time * 0.4 + i) * 30;
      const size = 20 + Math.sin(time + i * 2) * 5;
      const a = 0.1 + Math.sin(time * 0.5 + i) * 0.05;

      this.ctx.save();
      this.ctx.translate(x, y);
      this.ctx.rotate(time * 0.2 + i);

      this.ctx.beginPath();
      this.ctx.moveTo(0, -size);
      this.ctx.lineTo(-size * 0.866, size * 0.5);
      this.ctx.lineTo(size * 0.866, size * 0.5);
      this.ctx.closePath();

      this.ctx.strokeStyle = `rgba(${this.ACCENT_RGB}, ${a})`;
      this.ctx.lineWidth = 1;
      this.ctx.stroke();

      this.ctx.restore();
    }

    // circles (glow)
    for (let i = 0; i < 2; i++) {
      const x = this.canvas.width * (0.7 + i * 0.2) + Math.sin(time * 0.4 + i * 3) * 40;
      const y = this.canvas.height * (0.6 + i * 0.2) + Math.cos(time * 0.3 + i * 3) * 35;
      const r = 15 + Math.sin(time * 0.6 + i * 2) * 5;
      const a = 0.15 + Math.sin(time * 0.7 + i * 4) * 0.1;

      this.ctx.beginPath();
      this.ctx.arc(x, y, r, 0, Math.PI * 2);
      this.ctx.strokeStyle = `rgba(${this.GLOW_RGB}, ${a})`;
      this.ctx.lineWidth = 1.5;
      this.ctx.stroke();
    }
  }

  destroy() {
    if (this.animationId) cancelAnimationFrame(this.animationId);
    if (this.canvas && this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
  }
}

// Start animation once DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  new HeroAnimation();
});

// Visibility hook (keep for future pause/resume if desired)
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    // could pause animation
  } else {
    // could resume animation
  }
});
