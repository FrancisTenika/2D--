"use strict";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const state = {
  mode: "running",
  time: 0,
  lastTime: 0,
  pressure: 0.58,
  targetPressure: 0.58,
  pulse: 0,
  particles: [],
  width: 0,
  height: 0,
  dpr: 1
};

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  state.dpr = Math.min(window.devicePixelRatio || 1, 2);
  state.width = rect.width;
  state.height = rect.height;
  canvas.width = Math.round(rect.width * state.dpr);
  canvas.height = Math.round(rect.height * state.dpr);
  ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
}

function createDust(count) {
  state.particles = [];
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.2 + 0.2,
      speed: Math.random() * 0.012 + 0.003,
      alpha: Math.random() * 0.34 + 0.08
    });
  }
}

function update(dt) {
  state.time += dt;
  state.pressure += (state.targetPressure - state.pressure) * Math.min(dt * 2.2, 1);
  state.pulse = Math.max(0, state.pulse - dt * 1.8);

  for (const particle of state.particles) {
    particle.y -= particle.speed * dt;
    particle.x += Math.sin(state.time * 0.35 + particle.y * 8) * 0.0008;
    if (particle.y < -0.03) {
      particle.y = 1.03;
      particle.x = Math.random();
    }
  }
}

function roundedRectPath(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(w, h) {
  const gradient = ctx.createRadialGradient(w * 0.5, h * 0.62, 20, w * 0.5, h * 0.62, w * 0.72);
  gradient.addColorStop(0, "#292127");
  gradient.addColorStop(0.42, "#17151b");
  gradient.addColorStop(1, "#08080b");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(210, 194, 164, 0.035)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 18; i += 1) {
    const y = h * (0.18 + i * 0.035);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(2, 2, 4, 0.72)";
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.62);
  ctx.quadraticCurveTo(w * 0.5, h * 0.43, w, h * 0.62);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = "#0a090d";
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.67, w * 0.34, h * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = "rgba(173, 150, 119, 0.12)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.67, w * 0.34, h * 0.13, 0, 0, Math.PI * 2);
  ctx.stroke();

  drawOrnamentalLines(w, h);
}

function drawOrnamentalLines(w, h) {
  const cx = w * 0.5;
  ctx.strokeStyle = "rgba(208, 189, 156, 0.09)";
  ctx.lineWidth = 1;

  for (let i = -4; i <= 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(cx + i * w * 0.055, h * 0.63);
    ctx.lineTo(cx + i * w * 0.105, h * 0.47);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(w * 0.1, h * 0.35);
  ctx.lineTo(w * 0.1, h * 0.7);
  ctx.moveTo(w * 0.9, h * 0.35);
  ctx.lineTo(w * 0.9, h * 0.7);
  ctx.stroke();
}

function drawTitle(w, h) {
  const titleSize = Math.max(25, Math.min(w * 0.052, 68));
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ded4c2";
  ctx.shadowColor = "rgba(210, 118, 75, 0.22)";
  ctx.shadowBlur = 18;
  ctx.font = `700 ${titleSize}px Georgia, serif`;
  ctx.fillText("IRON REVERBERATION", w * 0.5, h * 0.25);
  ctx.shadowBlur = 0;

  ctx.fillStyle = "#a16e58";
  ctx.font = `600 ${Math.max(9, titleSize * 0.16)}px Arial, sans-serif`;
  ctx.letterSpacing = "0.5em";
  ctx.fillText("THE PRESSURE ORCHESTRA", w * 0.5, h * 0.25 + titleSize * 0.72);
  ctx.restore();

  ctx.strokeStyle = "rgba(213, 179, 137, 0.24)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(w * 0.38, h * 0.29);
  ctx.lineTo(w * 0.62, h * 0.29);
  ctx.stroke();
}

function drawPressureGauge(w, h) {
  const cx = w * 0.5;
  const cy = h * 0.67;
  const radius = Math.min(w, h) * 0.075;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-Math.PI * 0.5);
  ctx.lineWidth = Math.max(5, radius * 0.11);
  ctx.strokeStyle = "rgba(224, 205, 175, 0.12)";
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#c66c43";
  ctx.shadowColor = "rgba(198, 108, 67, 0.7)";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2 * state.pressure);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "#d7cbb7";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${Math.max(14, radius * 0.38)}px Georgia, serif`;
  ctx.fillText(`${Math.round(state.pressure * 100)}%`, cx, cy - 2);
  ctx.fillStyle = "rgba(215, 203, 183, 0.48)";
  ctx.font = `700 ${Math.max(7, radius * 0.16)}px Arial, sans-serif`;
  ctx.fillText("PRESSURE", cx, cy + radius * 0.48);
}

function drawPercussionPads(w, h) {
  const positions = [
    [0.31, 0.69], [0.39, 0.62], [0.61, 0.62], [0.69, 0.69]
  ];
  const padRadius = Math.max(18, Math.min(w, h) * 0.038);

  positions.forEach(([px, py], index) => {
    const x = w * px;
    const y = h * py;
    const glow = state.pulse > 0 ? Math.sin(state.pulse * Math.PI) * 8 : 0;

    ctx.save();
    ctx.shadowColor = "rgba(193, 92, 54, 0.38)";
    ctx.shadowBlur = 12 + glow;
    ctx.fillStyle = "#171318";
    ctx.strokeStyle = "rgba(215, 190, 153, 0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, padRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(206, 112, 72, 0.42)";
    ctx.beginPath();
    ctx.arc(x, y, padRadius * 0.58, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "rgba(220, 205, 177, 0.48)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${Math.max(8, padRadius * 0.28)}px Arial, sans-serif`;
    ctx.fillText(String(index + 1).padStart(2, "0"), x, y);
    ctx.restore();
  });
}

function drawParticles(w, h) {
  ctx.save();
  for (const particle of state.particles) {
    ctx.fillStyle = `rgba(224, 188, 137, ${particle.alpha})`;
    ctx.beginPath();
    ctx.arc(particle.x * w, particle.y * h, particle.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function render() {
  const w = state.width;
  const h = state.height;
  ctx.clearRect(0, 0, w, h);
  drawBackground(w, h);
  drawTitle(w, h);
  drawPercussionPads(w, h);
  drawPressureGauge(w, h);
  drawParticles(w, h);

  ctx.fillStyle = "rgba(215, 203, 183, 0.26)";
  ctx.textAlign = "center";
  ctx.font = "700 9px Arial, sans-serif";
  ctx.fillText("CANVAS SYSTEM ONLINE", w * 0.5, h * 0.91);
}

function frame(timestamp) {
  if (!state.lastTime) state.lastTime = timestamp;
  const dt = Math.min((timestamp - state.lastTime) / 1000, 0.05);
  state.lastTime = timestamp;

  if (state.mode === "running") update(dt);
  render();
  requestAnimationFrame(frame);
}

canvas.addEventListener("pointermove", (event) => {
  const rect = canvas.getBoundingClientRect();
  const normalizedX = (event.clientX - rect.left) / rect.width;
  state.targetPressure = Math.max(0.08, Math.min(0.96, normalizedX));
});

canvas.addEventListener("pointerdown", (event) => {
  const rect = canvas.getBoundingClientRect();
  const normalizedX = (event.clientX - rect.left) / rect.width;
  state.targetPressure = Math.max(0.08, Math.min(0.96, normalizedX));
  state.pulse = 1;
});

window.addEventListener("resize", resizeCanvas);
window.addEventListener("keydown", (event) => {
  if (event.key === " ") {
    event.preventDefault();
    state.mode = state.mode === "running" ? "paused" : "running";
  }
});

resizeCanvas();
createDust(Math.max(36, Math.round(state.width / 24)));
requestAnimationFrame(frame);
