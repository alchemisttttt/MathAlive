(function () {
  "use strict";

  const form = document.getElementById("ask-form");
  const input = document.getElementById("question-input");
  const submitBtn = document.getElementById("submit-btn");
  const chips = Array.from(document.querySelectorAll(".chip"));
  const banner = document.getElementById("status-banner");
  const loadingState = document.getElementById("loading-state");
  const resultSection = document.getElementById("result-section");
  const explanationText = document.getElementById("explanation-text");
  const exampleText = document.getElementById("example-text");
  const keyIdeaRow = document.getElementById("key-idea-row");
  const keyIdeaText = document.getElementById("key-idea-text");
  const animCard = document.getElementById("anim-card");
  const animTitle = document.getElementById("anim-title");
  const liveReadout = document.getElementById("live-readout");
  const replayBtn = document.getElementById("replay-btn");
  const regenBtn = document.getElementById("regen-btn");
  const animFrame = document.getElementById("anim-frame");
  const canvas = document.getElementById("math-canvas");
  const ctx = canvas.getContext("2d");
  const slider = document.getElementById("param-slider");
  const sliderLabel = document.getElementById("slider-label");
  const sliderValue = document.getElementById("slider-value");
  const sliderMin = document.getElementById("slider-min");
  const sliderMax = document.getElementById("slider-max");
  const tryThisText = document.getElementById("try-this-text");

  let lastQuestion = "";
  let activeSlider = null;
  let mode = "none"; // "realtime" | "fallback"
  let activeFallbackId = null;
  let activeFallbackTopic = null;
  let fallbackState = null;
  let rafId = null;
  let lastTs = 0;

  function formatSliderValue(val, unit) {
    if (!unit) return String(val);
    if (unit === "°") return `${val}°`;
    if (unit === "×") return `${val}×`;
    return `${val} ${unit}`;
  }

  function showBanner(message, kind) {
    if (!message) {
      banner.hidden = true;
      banner.textContent = "";
      banner.classList.remove("error", "info");
      return;
    }
    banner.textContent = message;
    banner.classList.toggle("error", kind === "error");
    banner.classList.toggle("info", kind === "info");
    banner.hidden = false;
  }

  function setActiveChip(topicId) {
    chips.forEach((chip) => {
      chip.classList.toggle("active", Boolean(topicId) && chip.dataset.topicId === topicId);
    });
  }

  function setReadout(text) {
    if (text && String(text).trim()) {
      liveReadout.textContent = String(text).trim();
      liveReadout.hidden = false;
    } else {
      liveReadout.textContent = "";
      liveReadout.hidden = true;
    }
  }

  function configureSlider(s) {
    activeSlider = s;
    sliderLabel.textContent = s.label;
    slider.min = String(s.min);
    slider.max = String(s.max);
    slider.step = String(s.step);
    slider.value = String(s.value);
    sliderValue.textContent = formatSliderValue(s.value, s.unit);
    sliderMin.textContent = formatSliderValue(s.min, s.unit);
    sliderMax.textContent = formatSliderValue(s.max, s.unit);
  }

  function stopFallbackLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    activeFallbackId = null;
    activeFallbackTopic = null;
    fallbackState = null;
  }

  function stopAll() {
    stopFallbackLoop();
    animFrame.srcdoc = "";
    mode = "none";
  }

  function resizeCanvasToDisplaySize() {
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(260, Math.round(rect.width));
    const cssH = Math.max(200, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    return { w: cssW, h: cssH, dpr };
  }

  function renderFallbackFrame(ts) {
    const registry = window.MathAliveAnimations || {};
    const anim = activeFallbackId ? registry[activeFallbackId] : null;
    if (!anim || !fallbackState) {
      rafId = null;
      return;
    }

    const dt = lastTs ? Math.min(0.05, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;
    const val = parseFloat(slider.value);
    anim.step(fallbackState, dt, val);

    const { w, h, dpr } = resizeCanvasToDisplaySize();
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const readout = anim.draw(ctx, w, h, fallbackState, val);
    ctx.restore();

    if (readout) {
      setReadout(readout);
    }
    rafId = requestAnimationFrame(renderFallbackFrame);
  }

  function startFallbackAnimation(animationId, topicPayload) {
    stopAll();
    mode = "fallback";
    animFrame.hidden = true;
    canvas.hidden = false;

    const registry = window.MathAliveAnimations || {};
    const resolvedId = registry[animationId] ? animationId : "explorer";
    const anim = registry[resolvedId];
    if (!anim) return;

    activeFallbackId = resolvedId;
    activeFallbackTopic = topicPayload || {
      id: "explorer",
      explorer: {
        mode: "linear",
        title: "Interactive Graph",
        x_label: "Input (x)",
        y_label: "Output (y)",
        unit: "",
        base: 2,
        factor: 2,
        slider_min: slider.min ? Number(slider.min) : 0,
        slider_max: slider.max ? Number(slider.max) : 10,
      },
    };
    fallbackState = anim.createState(activeFallbackTopic);
    animCard.hidden = false;
    lastTs = 0;
    rafId = requestAnimationFrame(renderFallbackFrame);
  }

  function buildSandboxedHtml(userCode, initialValue) {
    // Escape closing script tags safely if the LLM ever emits the literal sequence.
    const safeCode = String(userCode).replace(/<\/script/gi, "<\\/script");
    const initNum = Number.isFinite(Number(initialValue)) ? Number(initialValue) : 0;

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline';">
<style>
  html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #f4f8ff; }
  canvas { display: block; width: 100%; height: 100%; }
</style>
</head>
<body>
<canvas id="c"></canvas>
<script>
(function () {
  "use strict";
  const canvas = document.getElementById("c");
  const ctx = canvas.getContext("2d");
  let value = ${initNum};
  let elapsed = 0;
  let lastTs = 0;
  let lastReadoutTs = 0;
  let frameCount = 0;
  let blankChecked = false;
  let failed = false;

  function looksBlank() {
    try {
      const sample = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const step = Math.max(4, Math.floor(sample.length / 4000)) * 4;
      // Compare against the actual top-left corner pixel so both light and dark canvases work.
      const bgR = sample[0], bgG = sample[1], bgB = sample[2];
      let nonBg = 0;
      let checked = 0;
      for (let i = 0; i < sample.length; i += step) {
        checked++;
        const dr = Math.abs(sample[i] - bgR);
        const dg = Math.abs(sample[i + 1] - bgG);
        const db = Math.abs(sample[i + 2] - bgB);
        if (dr + dg + db > 18) nonBg++;
      }
      return checked > 0 && nonBg / checked < 0.004;
    } catch (_e) {
      return false;
    }
  }

  // Crisp drawing helpers available directly to generated animations.
  function clear(color) {
    ctx.fillStyle = color || "#f4f8ff";
    ctx.fillRect(0, 0, cssW, cssH);
  }
  function lerp(a, b, f) { return a + (b - a) * f; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function round(n, d) { const f = Math.pow(10, d || 0); return Math.round(n * f) / f; }
  function roundRect(x, y, rw, rh, r, fill, stroke) {
    const rad = Math.max(0, Math.min(r || 0, Math.abs(rw) / 2, Math.abs(rh) / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + rw, y, x + rw, y + rh, rad);
    ctx.arcTo(x + rw, y + rh, x, y + rh, rad);
    ctx.arcTo(x, y + rh, x, y, rad);
    ctx.arcTo(x, y, x + rw, y, rad);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  function circle(x, y, r, fill, stroke) {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  function line(x1, y1, x2, y2, color, width, dash) {
    ctx.save();
    ctx.strokeStyle = color || "#334155";
    ctx.lineWidth = width || 2;
    ctx.lineCap = "round";
    if (Array.isArray(dash)) ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }
  function text(str, x, y, size, color, align, weight) {
    ctx.fillStyle = color || "#1e293b";
    ctx.font = (weight || "600") + " " + (size || 13) + "px system-ui, -apple-system, sans-serif";
    ctx.textAlign = align || "left";
    ctx.fillText(String(str), x, y);
  }
  function arrow(x1, y1, x2, y2, color, width, label) {
    const col = color || "#2563eb";
    const lw = width || 3;
    const ang = Math.atan2(y2 - y1, x2 - x1);
    line(x1, y1, x2, y2, col, lw);
    const head = 8 + lw * 0.6;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(ang - 0.42), y2 - head * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - head * Math.cos(ang + 0.42), y2 - head * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    if (label) text(label, (x1 + x2) / 2, (y1 + y2) / 2 - 8, 11, col, "center", "700");
  }
  function axes(gx, gy, gw, gh, xLabel, yLabel) {
    if (gy + gh > cssH + 10 && gy - gh >= -10) gy = gy - gh;
    for (let i = 1; i <= 4; i++) {
      const py = gy + (gh * i) / 4;
      line(gx, py, gx + gw, py, "rgba(148,163,184,0.35)", 1);
    }
    line(gx, gy, gx, gy + gh, "#64748b", 1.6);
    line(gx, gy + gh, gx + gw, gy + gh, "#64748b", 1.6);
    if (xLabel) text(xLabel, gx + gw / 2, gy + gh + 18, 11, "#64748b", "center", "600");
    if (yLabel) text(yLabel, gx, gy - 8, 11, "#64748b", "left", "700");
  }
  function plot(fn, xMin, xMax, yMin, yMax, gx, gy, gw, gh, color, width) {
    if (typeof fn !== "function" || xMax <= xMin || yMax <= yMin) return;
    if (gy + gh > cssH + 10 && gy - gh >= -10) gy = gy - gh;
    ctx.save();
    ctx.strokeStyle = color || "#2563eb";
    ctx.lineWidth = width || 2.8;
    ctx.lineJoin = "round";
    ctx.beginPath();
    const steps = 64;
    let started = false;
    for (let i = 0; i <= steps; i++) {
      const x = xMin + ((xMax - xMin) * i) / steps;
      const y = fn(x);
      if (!Number.isFinite(y)) continue;
      const px = gx + ((x - xMin) / (xMax - xMin)) * gw;
      const py = gy + gh - clamp((y - yMin) / (yMax - yMin), -0.05, 1.05) * gh;
      if (!started) { ctx.moveTo(px, py); started = true; }
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  let cssW = 760;
  let cssH = 320;
  function resize() {
    const rect = document.body.getBoundingClientRect();
    cssW = Math.max(260, Math.round(rect.width));
    cssH = Math.max(200, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const tw = Math.round(cssW * dpr);
    const th = Math.round(cssH * dpr);
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function reportError(err) {
    if (failed) return;
    failed = true;
    parent.postMessage({ type: "anim_error", message: String(err && err.message || err) }, "*");
  }

  window.addEventListener("message", function (ev) {
    const d = ev.data || {};
    if (d.type === "value" && Number.isFinite(Number(d.value))) {
      value = Number(d.value);
    } else if (d.type === "replay") {
      elapsed = 0;
    }
  });

  let userDraw = null;
  try {
    ${safeCode}
    if (typeof draw === "function") {
      userDraw = draw;
    } else {
      throw new Error("draw function not defined");
    }
  } catch (err) {
    reportError(err);
    return;
  }

  function frame(ts) {
    if (failed) return;
    const dt = lastTs ? Math.min(0.05, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;
    elapsed += dt;
    resize();
    try {
      clear("#f4f8ff");
      const out = userDraw(ctx, cssW, cssH, elapsed, value);
      frameCount++;
      if (!blankChecked && frameCount >= 5) {
        blankChecked = true;
        if (looksBlank()) {
          reportError("Animation appeared blank");
          return;
        }
      }
      if (out !== undefined && out !== null && ts - lastReadoutTs > 80) {
        lastReadoutTs = ts;
        parent.postMessage({ type: "readout", text: String(out).slice(0, 80) }, "*");
      }
    } catch (err) {
      reportError(err);
      return;
    }
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
</script>
</body>
</html>`;
  }

  function startRealtimeAnimation(code, sliderCfg) {
    stopAll();
    mode = "realtime";
    canvas.hidden = true;
    animFrame.hidden = false;
    setReadout("");
    animFrame.srcdoc = buildSandboxedHtml(code, sliderCfg.value);
    animCard.hidden = false;
  }

  // Listen to messages from the strictly sandboxed iframe only.
  window.addEventListener("message", (event) => {
    if (mode !== "realtime" || event.source !== animFrame.contentWindow) return;
    const d = event.data || {};
    if (d.type === "readout" && typeof d.text === "string") {
      setReadout(d.text);
    } else if (d.type === "anim_error") {
      // Seamlessly fall back to a safe interactive graph so the student never sees a blank box.
      showBanner("Adjusted this visual to a safe interactive graph.", "info");
      startFallbackAnimation("explorer", {
        id: "explorer",
        explorer: {
          mode: "linear",
          title: animTitle.textContent || "Interactive Graph",
          x_label: (activeSlider && activeSlider.label) || "Input",
          y_label: "Output",
          unit: (activeSlider && activeSlider.unit) || "",
          base: 2,
          factor: 2,
          slider_min: activeSlider ? activeSlider.min : 0,
          slider_max: activeSlider ? activeSlider.max : 10,
        },
      });
    }
  });

  slider.addEventListener("input", () => {
    if (!activeSlider) return;
    const val = parseFloat(slider.value);
    sliderValue.textContent = formatSliderValue(val, activeSlider.unit);

    if (mode === "realtime" && animFrame.contentWindow) {
      animFrame.contentWindow.postMessage({ type: "value", value: val }, "*");
    } else if (mode === "fallback") {
      const registry = window.MathAliveAnimations || {};
      const anim = activeFallbackId ? registry[activeFallbackId] : null;
      if (anim && fallbackState && typeof anim.onSliderChange === "function") {
        anim.onSliderChange(fallbackState, val);
      }
    }
  });

  replayBtn.addEventListener("click", () => {
    if (mode === "realtime" && animFrame.contentWindow) {
      animFrame.contentWindow.postMessage({ type: "replay" }, "*");
    } else if (mode === "fallback") {
      const registry = window.MathAliveAnimations || {};
      const anim = activeFallbackId ? registry[activeFallbackId] : null;
      if (anim) fallbackState = anim.createState(activeFallbackTopic);
    }
  });

  regenBtn.addEventListener("click", () => {
    if (lastQuestion) askQuestion(lastQuestion, true);
  });

  async function askQuestion(question, regenerate) {
    const trimmed = question.trim();
    if (!trimmed) return;
    lastQuestion = trimmed;

    showBanner("", null);
    loadingState.hidden = false;
    resultSection.hidden = true;
    submitBtn.disabled = true;
    regenBtn.disabled = true;
    stopAll();

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed, regenerate: Boolean(regenerate) }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Something went wrong. Please try again.");
      }

      explanationText.textContent = data.explanation;
      exampleText.textContent = data.real_life_example;

      if (data.key_idea) {
        keyIdeaText.textContent = data.key_idea;
        keyIdeaRow.hidden = false;
      } else {
        keyIdeaRow.hidden = true;
      }

      animTitle.textContent = data.title || "Live Visual";
      tryThisText.textContent = data.try_this || "Predict what happens before moving the slider.";
      configureSlider(data.slider || { label: "Value", min: 1, max: 10, step: 1, value: 5, unit: "" });

      resultSection.hidden = false;

      if (data.warning) {
        showBanner(data.warning, "warning");
      }

      if (data.mode === "realtime" && data.code) {
        setActiveChip(null);
        startRealtimeAnimation(data.code, data.slider);
      } else {
        setActiveChip(data.animation_id || null);
        startFallbackAnimation(data.animation_id || "explorer", {
          id: data.animation_id || "explorer",
          explorer: data.explorer || null,
        });
      }
    } catch (err) {
      showBanner(err.message || "Could not reach the MathAlive server.", "error");
    } finally {
      loadingState.hidden = true;
      submitBtn.disabled = false;
      regenBtn.disabled = false;
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    askQuestion(input.value, false);
  });

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const q = chip.dataset.question || "";
      input.value = q;
      setActiveChip(chip.dataset.topicId || null);
      askQuestion(q, false);
    });
  });

  window.addEventListener("resize", () => {
    if (mode === "fallback" && fallbackState) {
      resizeCanvasToDisplaySize();
    }
  });
})();
