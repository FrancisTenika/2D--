"use strict";

// Pressure & Percussion
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const screen = document.getElementById("screen");
const hud = document.getElementById("hud");
const nodeHud = document.getElementById("nodeHud");
const levelName = document.getElementById("levelName");
const objectiveText = document.getElementById("objectiveText");

const LEVELS = [
	{ name: "STEAM APPRENTICE", nodes: 2, trays: 1, beams: 1, crystals: 1, dampeners: false, time: 75 },
	{ name: "RHYTHMIC INSTABILITY", nodes: 3, trays: 1, beams: 1, crystals: 1, dampeners: true, time: 85 },
	{ name: "RESONANCE CORE", nodes: 4, trays: 2, beams: 2, crystals: 2, dampeners: true, time: 105 }
];

const game = {
	mode: "menu", level: 0, time: 0, last: 0, selected: 0, elapsed: 0,
	shake: 0, muted: false, volume: .35, particles: [], ripples: [], floating: [],
	nodes: [], beams: [], crystals: [], trays: [], keys: {}, w: 0, h: 0, dpr: 1,
	mallet: { phase: 0, cooldown: 0 }, dampenerTimer: 0, resonance: 0,
	mouseBalance: 0, pointer: null
};

function resize() {
	const r = canvas.getBoundingClientRect(); game.dpr = Math.min(devicePixelRatio || 1, 2);
	game.w = r.width; game.h = r.height; canvas.width = r.width * game.dpr; canvas.height = r.height * game.dpr;
	ctx.setTransform(game.dpr, 0, 0, game.dpr, 0, 0);
}
addEventListener("resize", resize); resize();

function rng(a, b) { return a + Math.random() * (b - a); }

function initLevel(index) {
	game.level = index; const cfg = LEVELS[index]; game.elapsed = 0; game.resonance = 0;
	game.dampenerTimer = cfg.dampeners ? 3.5 : 0;
	game.selected = 0; game.shake = 0; game.particles = []; game.ripples = []; game.floating = [];
	game.nodes = []; game.beams = []; game.crystals = []; game.trays = [];
	const cx = game.w * .5, cy = game.h * .58;
	const nodeY = game.h * (index === 2 ? .46 : .50);
	for (let i = 0; i < cfg.nodes; i++) {
		const spread = Math.min(game.w * .68, cfg.nodes === 4 ? game.w * .62 : game.w * .56);
		const x = cfg.nodes === 1 ? cx : cx - spread / 2 + i * (spread / (cfg.nodes - 1));
		game.nodes.push({ x, y: nodeY, p: .46 + i * .04, valve: .52, leak: .018 + (i % 2) * .012, hit: 0, number: i });
	}
	for (let i = 0; i < cfg.trays; i++) {
		const x = cfg.trays === 1 ? cx : cx + (i ? game.w * .22 : -game.w * .22);
		game.trays.push({ x, y: game.h * .82, w: Math.min(210, game.w * .23), progress: 0, done: false });
	}
	for (let i = 0; i < cfg.beams; i++) {
		const x = cfg.beams === 1 ? cx : cx + (i ? game.w * .22 : -game.w * .22);
		game.beams.push({ x, y: game.h * (index === 0 ? .71 : .68), angle: 0, vel: 0, width: Math.min(230, game.w * .24) });
	}
	for (let i = 0; i < cfg.crystals; i++) {
		const beam = game.beams[i];
		game.crystals.push({ beam: i, x: beam.x, y: beam.y - 42, vx: 0, vy: 0, stability: 100, held: true, angle: 0, rot: 0 });
	}
	levelName.textContent = cfg.name;
	buildNodeHud();
}

function buildNodeHud() {
	nodeHud.innerHTML = "";
	game.nodes.forEach((n, i) => {
		const el = document.createElement("div"); el.className = "node-card" + (i === game.selected ? " active" : "");
		el.innerHTML = `<small>NODE 0${i + 1}</small><strong><span class="pct">58</span>%</strong><div class="node-bar"><i></i></div>`;
		el.addEventListener("pointerdown", () => { game.selected = i; buildNodeHud() }); nodeHud.appendChild(el);
	});
}

function showMenuView(id) {
	document.querySelectorAll(".menu-view").forEach(v => v.classList.add("hidden"));
	if (id) document.getElementById(id).classList.remove("hidden");
	screen.classList.add("active"); hud.classList.add("hidden-ui"); nodeHud.style.display = "none";
}

function startLevel(index) {
	initLevel(index); game.mode = "playing"; game.last = performance.now(); game.keys = {}; game.mouseBalance = 0; game.pointer = null;
	screen.classList.remove("active"); hud.classList.remove("hidden-ui"); nodeHud.style.display = "flex";
	canvas.focus({ preventScroll: true });
}

function pauseGame() {
	if (game.mode !== "playing") return;
	game.mode = "paused"; game.keys = {}; game.mouseBalance = 0; game.pointer = null;
	showMenuView("pauseView");
}
function resume() {
	game.mode = "playing"; game.last = performance.now();
	game.keys = {};
	screen.classList.remove("active"); hud.classList.remove("hidden-ui"); nodeHud.style.display = "flex";
	canvas.focus({ preventScroll: true });
}
function finish(won) {
	if (game.mode === "finished") return; game.mode = "finished";
	const result = document.getElementById("resultView");
	document.querySelectorAll(".menu-view").forEach(v => v.classList.add("hidden")); result.classList.remove("hidden");
	document.getElementById("resultEyebrow").textContent = won ? "PROCESS COMPLETE" : "PROCESS FAILED";
	document.getElementById("resultTitle").textContent = won ? (game.level === 2 ? "CORE RESONANCE STABILIZED" : "CHAMBER STABLE") : "RESONANCE COLLAPSE";
	document.getElementById("resultText").textContent = won ? `All sterilization criteria satisfied in ${Math.ceil(game.elapsed)} seconds.` : "A crystal shattered or the pressure escaped its safe band.";
	document.getElementById("nextButton").classList.toggle("hidden", !won || game.level === 2);
	screen.classList.add("active"); hud.classList.add("hidden-ui"); nodeHud.style.display = "none";
}

function action(name) {
	if (name === "show-main") showMenuView("mainMenu");
	if (name === "show-levels") showMenuView("levelsView");
	if (name === "show-instructions") showMenuView("instructionsView");
	if (name === "show-settings") showMenuView("settingsView");
	if (name === "resume") resume();
	if (name === "restart") startLevel(game.level);
	if (name === "next") startLevel(Math.min(game.level + 1, 2));
}

document.addEventListener("click", e => {
	const b = e.target.closest("button"); if (!b) return;
	if (b.dataset.action) action(b.dataset.action);
	if (b.dataset.level !== undefined) startLevel(Number(b.dataset.level));
});

document.getElementById("pauseBtn").addEventListener("click", pauseGame);
document.getElementById("soundBtn").addEventListener("click", () => {
	game.muted = !game.muted;
	document.getElementById("soundBtn").textContent = game.muted ? "×" : "♫";
});

document.getElementById("volumeRange").addEventListener("input", e => game.volume = Number(e.target.value) / 100);
document.getElementById("shakeToggle").addEventListener("change", e => game.shakeEnabled = e.target.checked);

addEventListener("keydown", e => {
	const k = e.key.toLowerCase();
	if (["w", "a", "s", "d", " ", "escape", "1", "2", "3", "4", "r"].includes(k)) {
		e.preventDefault();
	}

	if (k === "escape") {
		if (game.mode === "playing") pauseGame();
		else if (game.mode === "paused") resume();
		return;
	}
	if (k === "r") {
		if (game.mode !== "menu") startLevel(game.level);
		return;
	}
	if (game.mode !== "playing") return;

	game.keys[k] = true;
	if (/^[1-4]$/.test(k)) {
		const index = Number(k) - 1;
		if (index < game.nodes.length) {
			game.selected = index;
			buildNodeHud();
		}
	}
	if (k === " ") strike();
});

addEventListener("keyup", e => {
	game.keys[e.key.toLowerCase()] = false;
});

addEventListener("blur", () => {
	game.keys = {};
});

canvas.addEventListener("pointerdown", e => {
	if (game.mode !== "playing") return;
	canvas.focus({ preventScroll: true });
	const rect = canvas.getBoundingClientRect();
	const x = (e.clientX - rect.left) * game.w / rect.width;
	const y = (e.clientY - rect.top) * game.h / rect.height;

	let nearest = 0, distance = Infinity;
	game.nodes.forEach((n, i) => {
		const d = Math.hypot(n.x - x, n.y - y);
		if (d < distance) { distance = d; nearest = i; }
	});
	if (distance < Math.max(55, game.w * .12)) {
		game.selected = nearest;
		buildNodeHud();
		if (e.button === 2) {
			game.nodes[nearest].valve = Math.max(0, game.nodes[nearest].valve - .08);
		} else {
			strike();
		}
	} else if (e.button === 0) {
		game.mouseBalance = x < game.w * .5 ? -1 : 1;
	}

	game.pointer = { id: e.pointerId, x, y, active: true };
	canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener("pointermove", e => {
	if (!game.pointer || !game.pointer.active || game.mode !== "playing") return;
	const rect = canvas.getBoundingClientRect();
	const x = (e.clientX - rect.left) * game.w / rect.width;
	const y = (e.clientY - rect.top) * game.h / rect.height;
	const dx = x - game.pointer.x;
	const dy = y - game.pointer.y;

	if (Math.abs(dx) > 2) game.mouseBalance = dx > 0 ? 1 : -1;
	if (Math.abs(dy) > 3) {
		const n = game.nodes[game.selected];
		n.valve = Math.max(0, Math.min(1, n.valve - dy * .004));
	}
	game.pointer.x = x;
	game.pointer.y = y;
});

canvas.addEventListener("pointerup", e => {
	game.pointer = null;
	game.mouseBalance = 0;
	if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
});

canvas.addEventListener("pointercancel", () => {
	game.pointer = null;
	game.mouseBalance = 0;
});

canvas.addEventListener("wheel", e => {
	if (game.mode !== "playing") return;
	e.preventDefault();
	const n = game.nodes[game.selected];
	n.valve = Math.max(0, Math.min(1, n.valve + (e.deltaY < 0 ? .05 : -.05)));
}, { passive: false });

canvas.addEventListener("contextmenu", e => e.preventDefault());

function tone(freq, duration = .08) {
	if (game.muted) return;
	try {
		const AudioCtor = window.AudioContext || window.webkitAudioContext;
		if (!AudioCtor) return;
		const ac = tone.ac || (tone.ac = new AudioCtor());
		const o = ac.createOscillator(), g = ac.createGain();
		o.type = "triangle"; o.frequency.value = freq;
		g.gain.setValueAtTime(game.volume * .12, ac.currentTime);
		g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + duration);
		o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + duration);
	} catch (e) { }
}

function strike() {
	if (game.mallet.cooldown > 0) return;
	game.mallet.cooldown = .38; game.mallet.phase = 1; tone(110 + game.selected * 32, .12);
	const n = game.nodes[game.selected]; n.p += .055 + (n.valve - .5) * .06; n.hit = 1;
	n.p = Math.max(.05, Math.min(1, n.p));
	game.ripples.push({ x: n.x, y: n.y, r: 4, life: 1 });
	for (let i = 0; i < 14; i++) game.particles.push({ x: n.x, y: n.y, vx: (Math.random() - .5) * 130, vy: (Math.random() - .5) * 130, r: 1 + Math.random() * 3, life: 1, color: "#74cfc7" });
}

function disturbPressure(dt) {
	const cfg = LEVELS[game.level];
	if (!cfg.dampeners) return;
	game.dampenerTimer -= dt;
	if (game.dampenerTimer <= 0) {
		game.dampenerTimer = 3.7 + Math.random() * 2.5;
		const n = game.nodes[Math.floor(Math.random() * game.nodes.length)];
		n.p += game.level === 2 ? .12 * (Math.random() - .35) : -.09 * (Math.random() + .4);
		n.hit = 1;
		game.resonance = 1;
		game.shake = 8;
		game.floating.push({ x: n.x, y: n.y - 50, text: "OFF-BEAT", life: 1, color: "#cf7650" });
		tone(62, .18);
	}
}

function update(dt) {
	if (game.mode !== "playing") return;
	game.elapsed += dt;
	game.mallet.cooldown -= dt;
	game.mallet.phase = Math.max(0, game.mallet.phase - dt * 4);
	game.resonance = Math.max(0, game.resonance - dt * .8);
	game.shake = Math.max(0, game.shake - dt * 16);
	const cfg = LEVELS[game.level];
	disturbPressure(dt);

	const balance = (game.keys.a ? -.9 : 0) + (game.keys.d ? .9 : 0) + game.mouseBalance;
	const selected = game.nodes[game.selected];
	if (game.keys.w) selected.valve = Math.min(1, selected.valve + dt * .55);
	if (game.keys.s) selected.valve = Math.max(0, selected.valve - dt * .55);

	let allDone = true;
	game.nodes.forEach((n, i) => {
		// Mallet strikes add pressure; the valve controls inflow and the leak bleeds it.
		const flow = (n.valve - .42) * dt * .105;
		n.p += flow - n.leak * dt;
		n.p -= n.hit * dt * .35;
		n.hit = Math.max(0, n.hit - dt * 2);
		if (game.resonance > 0) n.p += Math.sin(game.elapsed * 5 + i) * dt * .018;

		// Cascading resonance spreads pressure from unstable nodes into neighbouring nodes.
		if (game.level === 2 && n.p > .78 && i + 1 < game.nodes.length) {
			game.nodes[i + 1].p += dt * .006;
		}
		if (n.p < .29) n.p += dt * .002;
		n.p = Math.max(.02, Math.min(1, n.p));
	});

	game.beams.forEach((b, i) => {
		const crystal = game.crystals[i];
		let force = (i === 0 ? balance : -balance) * .45;
		if (game.level === 2) force += Math.sin(game.elapsed * 1.35 + i * 1.8) * .035;
		if (crystal && crystal.held) force += crystal.x < b.x ? -.012 : .012;
		b.vel += (force - b.angle * 2.4) * dt * 2.8;
		b.vel *= Math.pow(.965, dt * 60);
		b.angle += b.vel * dt;
		b.angle = Math.max(-.26, Math.min(.26, b.angle));
	});

	game.crystals.forEach((c, i) => {
		const b = game.beams[c.beam];
		if (c.held) {
			c.angle = b.angle;
			c.x = b.x + Math.cos(b.angle) * (i % 2 ? -20 : 20);
			c.y = b.y - 38 - Math.sin(b.angle) * 20;
			c.vx = b.angle * 60 + balance * 18;
			c.vy = -Math.cos(b.angle) * 8;
			c.stability = Math.min(100, c.stability + dt * 2);
			if (Math.abs(b.angle) > .18) c.stability -= dt * 12;
			if (c.stability < 18) {
				c.held = false;
				c.vx = b.angle * 120 + balance * 50;
				c.vy = -20;
				tone(48, .18);
			}
		} else {
			c.vy += 520 * dt;
			c.x += c.vx * dt;
			c.y += c.vy * dt;
			c.rot += c.vx * dt * .01;
			c.stability = Math.max(0, c.stability - dt * 22);
			for (const tray of game.trays) {
				if (Math.abs(c.x - tray.x) < tray.w * .5 && c.y > tray.y - 30 && c.y < tray.y + 18) {
					c.y = tray.y - 30;
					c.vy *= -.18;
					c.vx *= .72;
					c.stability = Math.min(100, c.stability + dt * 18);
				}
			}
			if (c.y > game.h * .91) {
				c.y = game.h * .91;
				c.vy = -Math.abs(c.vy) * .25;
				c.vx *= .65;
				c.stability -= dt * 38;
			}
		}
		if (c.stability <= 0) finish(false);
	});

	game.trays.forEach((t, i) => {
		const node = game.nodes[i % game.nodes.length];
		const safe = node.p >= .42 && node.p <= .68;
		const crystal = game.crystals[i];
		if (safe && crystal && crystal.held) t.progress += dt * (1.35 - Math.abs(node.p - .55) * .28);
		if (!safe) t.progress -= dt * .18;
		t.progress = Math.max(0, Math.min(100, t.progress));
		t.done = t.progress >= 100;
		if (!t.done) allDone = false;
	});
	const allNodesSafe = game.nodes.every(n => n.p >= .42 && n.p <= .68);
	if (allDone && allNodesSafe) finish(true);
	if (game.elapsed >= cfg.time) finish(false);

	const remaining = Math.max(0, cfg.time - game.elapsed);
	const timerText = document.getElementById("timerText");
	if (timerText) timerText.textContent = `${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(Math.floor(remaining % 60)).padStart(2, "0")}`;
}

function roundedRect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r) }
function drawBackground() {
	const w = game.w, h = game.h;
	const g = ctx.createRadialGradient(w * .5, h * .58, 20, w * .5, h * .58, Math.max(w, h) * .72); g.addColorStop(0, "#28252a"); g.addColorStop(.5, "#17151b"); g.addColorStop(1, "#07070a"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
	ctx.save(); ctx.translate(w * .5, h * .62); ctx.scale(1, .38); ctx.strokeStyle = "rgba(206,186,151,.11)"; ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(0, 0, 70 + i * 55, 0, Math.PI * 2); ctx.stroke() } ctx.restore();
	ctx.fillStyle = "rgba(5,5,8,.38)"; ctx.beginPath(); ctx.moveTo(0, h *.86); ctx.quadraticCurveTo(w * .5, h * .68, w, h *.86); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
	ctx.strokeStyle = "rgba(221,200,164,.08)"; ctx.lineWidth = 1; for (let i = 0; i < 12; i++) { const y = h * (.12 + i * .055); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke() }
}

function drawPipes() {
	ctx.lineCap = "round"; ctx.lineJoin = "round";
	game.nodes.forEach((n, i) => {
		ctx.strokeStyle = "#34343a"; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(n.x, n.y + 12); ctx.lineTo(n.x, game.h * .82); ctx.stroke();
		ctx.strokeStyle = "rgba(116,207,199,.12)"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(n.x, n.y + 12); ctx.lineTo(n.x, game.h * .82); ctx.stroke();
	});
}

function drawNode(n, i) {
	ctx.save(); ctx.translate(n.x, n.y);
	ctx.fillStyle = n.hit ? "#5a3a31" : "#17181d"; ctx.strokeStyle = i === game.selected ? "#74cfc7" : "rgba(221,210,189,.24)"; ctx.lineWidth = 2;
	ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
	ctx.fillStyle = "rgba(116,207,199,.12)"; ctx.beginPath(); ctx.arc(0, 0, 31 + n.p * 7, 0, Math.PI * 2); ctx.fill();
	ctx.strokeStyle = n.p >= .42 && n.p <= .68 ? "#74cfc7" : "#cf7650"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 34, -Math.PI * .5, -Math.PI * .5 + Math.PI * 2 * n.p); ctx.stroke();
	ctx.fillStyle = "#ddd2bd"; ctx.textAlign = "center"; ctx.font = "700 11px Arial"; ctx.fillText(String(i + 1).padStart(2, "0"), 0, 4);
	ctx.fillStyle = "#8f8a80"; ctx.font = "700 7px Arial"; ctx.fillText("NODE", 0, 29);
	ctx.restore();
}

function drawBeam(b, i) {
	ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle);
	ctx.fillStyle = "#302a27"; ctx.strokeStyle = "#a98d62"; ctx.lineWidth = 3; roundedRect(-b.width / 2, -8, b.width, 16, 5); ctx.fill(); ctx.stroke();
	ctx.fillStyle = "#d1b57f"; for (let x = -b.width / 2 + 18; x < b.width / 2; x += 38) { ctx.fillRect(x, -5, 3, 10) }
	ctx.restore();
	ctx.fillStyle = "#28242a"; ctx.beginPath(); ctx.moveTo(b.x - 24, b.y + 8); ctx.lineTo(b.x, b.y - 38); ctx.lineTo(b.x + 24, b.y + 8); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "#75674f"; ctx.stroke();
}

function drawCrystal(c) {
	ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot || c.angle); ctx.shadowColor = "#74cfc7"; ctx.shadowBlur = 18;
	ctx.fillStyle = c.stability > 18 ? "rgba(116,207,199,.75)" : "rgba(207,118,80,.75)"; ctx.strokeStyle = "#dffaf4"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(18, -6); ctx.lineTo(12, 24); ctx.lineTo(-12, 24); ctx.lineTo(-18, -6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}

function drawTray(t, i) {
	ctx.save(); ctx.translate(t.x, t.y); ctx.fillStyle = "#17181d"; ctx.strokeStyle = "#a58f68"; ctx.lineWidth = 2; roundedRect(-t.w / 2, -18, t.w, 36, 4); ctx.fill(); ctx.stroke();
	ctx.fillStyle = "#4b4a48"; ctx.fillRect(-t.w * .38, -8, t.w * .76, 16);
	ctx.fillStyle = t.done ? "#74cfc7" : "#cf7650"; ctx.fillRect(-t.w * .38, -8, t.w * .76 * (t.progress / 100), 16);
	ctx.fillStyle = "#ddd2bd"; ctx.textAlign = "center"; ctx.font = "700 8px Arial"; ctx.fillText(t.done ? "STERILIZED" : `TRAY 0${i + 1} · ${Math.floor(t.progress)}%`, 0, 32); ctx.restore();
}

function drawDampener() {
	if (!LEVELS[game.level].dampeners) return;
	const phase = (game.elapsed * .55) % 1;
	ctx.save(); ctx.globalAlpha = .35; ctx.fillStyle = "#cf7650";
	for (let i = 0; i < (game.level === 2 ? 4 : 2); i++) { const x = game.w * (.12 + i * (game.level === 2 ? .25 : .76)); ctx.beginPath(); ctx.moveTo(x, game.h * .21); ctx.lineTo(x + 20, game.h * .21); ctx.lineTo(x + 10, game.h * .27); ctx.closePath(); ctx.fill(); } ctx.restore();
	ctx.strokeStyle = `rgba(207,118,80,${.12 + game.resonance * .3})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(game.w * .5, game.h * .58, game.w * (.25 + phase * .08), game.h * .18, 0, 0, Math.PI * 2); ctx.stroke();
}

function render() {
	const w = game.w, h = game.h; ctx.clearRect(0, 0, w, h); ctx.save(); if (game.shake > 0 && document.getElementById("shakeToggle").checked) {
		ctx.translate((Math.random() - .5) * game.shake, (Math.random() - .5) * game.shake);
	}
	drawBackground(); drawPipes(); drawDampener();
	game.nodes.forEach(drawNode); game.beams.forEach(drawBeam); game.trays.forEach(drawTray); game.crystals.forEach(drawCrystal);
	game.ripples.forEach(r => { ctx.strokeStyle = `rgba(116,207,199,${r.life})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke() });
	game.particles.forEach(p => { ctx.globalAlpha = p.life; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1 });
	game.floating.forEach(f => { ctx.globalAlpha = f.life; ctx.fillStyle = f.color; ctx.font = "700 9px Arial"; ctx.textAlign = "center"; ctx.fillText(f.text, f.x, f.y); ctx.globalAlpha = 1 });
	ctx.restore();
}

function loop(now) {
	const dt = Math.min((now - (game.last || now)) / 1000, .04); game.last = now; update(dt); render(); requestAnimationFrame(loop);
}
showMenuView("mainMenu"); initLevel(0); requestAnimationFrame(loop);
