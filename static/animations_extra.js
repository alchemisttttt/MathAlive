/* Additional hand-crafted offline HTML5 Canvas animations for MathAlive.
 * Extends window.MathAliveAnimations with:
 *   7. pythagorean  - Ladder leaning on a wall (a^2 + b^2 = 13^2)
 *   8. probability  - Spinning chance wheel + live experimental vs theoretical chart
 *   9. fractions    - Sliced pizza + fraction/decimal/percent converter bar
 *  10. logarithm    - Seismograph & shaking building (Richter 10^m scale)
 *  11. prime        - Factor tile rectangle (PRIME 1xN vs composite r x c)
 *  12. vectors      - Sailboat + crosswind parallelogram resultant
 *  13. explorer     - Safe data-driven visualizer for any other math topic
 */
(function () {
  "use strict";

  const registry = (window.MathAliveAnimations = window.MathAliveAnimations || {});

  function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function drawSplitFrame(ctx, w, h, ratio) {
    ctx.fillStyle = "#f4f8ff";
    ctx.fillRect(0, 0, w, h);
    const splitX = Math.round(w * ratio);
    ctx.strokeStyle = "#dce4f2";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(splitX, 14);
    ctx.lineTo(splitX, h - 14);
    ctx.stroke();
    return splitX;
  }

  function gcd(a, b) {
    let x = Math.abs(Math.round(a));
    let y = Math.abs(Math.round(b));
    while (y) {
      const t = y;
      y = x % y;
      x = t;
    }
    return x || 1;
  }

  // =========================================================
  // 7. PYTHAGOREAN THEOREM: Ladder on a wall (c = 13 m)
  // =========================================================
  const LADDER_LEN = 13;

  function drawPythagorean(ctx, w, h, state, baseTarget) {
    const compact = w < 520;
    const splitX = drawSplitFrame(ctx, w, h, compact ? 0.56 : 0.58);

    const a = state.displayA;
    const b = Math.sqrt(Math.max(0, LADDER_LEN * LADDER_LEN - a * a));
    const a2 = a * a;
    const b2 = b * b;
    const c2 = LADDER_LEN * LADDER_LEN;

    // Sky & ground on left pane
    const groundY = h - 48;
    const wallX = compact ? 54 : 84;
    ctx.fillStyle = "#eff6ff";
    ctx.fillRect(0, 0, splitX - 1, groundY);
    ctx.fillStyle = "#86efac";
    ctx.fillRect(0, groundY, splitX - 1, h - groundY);

    // Building wall
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(wallX - 24, 24, 24, groundY - 24);
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 1.5;
    for (let by = 40; by < groundY; by += 18) {
      ctx.beginPath();
      ctx.moveTo(wallX - 24, by);
      ctx.lineTo(wallX, by);
      ctx.stroke();
    }

    const maxDrawW = splitX - wallX - 28;
    const maxDrawH = groundY - 36;
    const scale = Math.min(maxDrawW / 13.5, maxDrawH / 13.5);

    const footX = wallX + a * scale;
    const topY = groundY - b * scale;

    // Shaded right triangle
    ctx.fillStyle = "rgba(37, 99, 235, 0.14)";
    ctx.beginPath();
    ctx.moveTo(wallX, groundY);
    ctx.lineTo(footX, groundY);
    ctx.lineTo(wallX, topY);
    ctx.closePath();
    ctx.fill();

    // Right-angle marker
    const sq = 12;
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1.8;
    ctx.strokeRect(wallX, groundY - sq, sq, sq);

    // Side a (base)
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(wallX, groundY);
    ctx.lineTo(footX, groundY);
    ctx.stroke();

    // Side b (wall height)
    ctx.strokeStyle = "#059669";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(wallX, groundY);
    ctx.lineTo(wallX, topY);
    ctx.stroke();

    // Ladder (hypotenuse c)
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(footX, groundY);
    ctx.lineTo(wallX, topY);
    ctx.stroke();

    // Ladder rungs
    ctx.strokeStyle = "#fef3c7";
    ctx.lineWidth = 2;
    const dx = wallX - footX;
    const dy = topY - groundY;
    const lenPx = Math.hypot(dx, dy) || 1;
    const nx = (-dy / lenPx) * 4;
    const ny = (dx / lenPx) * 4;
    for (let i = 1; i <= 7; i++) {
      const f = i / 8;
      const rx = footX + dx * f;
      const ry = groundY + dy * f;
      ctx.beginPath();
      ctx.moveTo(rx - nx, ry - ny);
      ctx.lineTo(rx + nx, ry + ny);
      ctx.stroke();
    }

    // Side labels
    ctx.font = `700 ${compact ? 10 : 12}px system-ui, sans-serif`;
    ctx.fillStyle = "#1d4ed8";
    ctx.textAlign = "center";
    ctx.fillText(`a = ${a.toFixed(1)} m`, (wallX + footX) / 2, groundY + 19);

    ctx.fillStyle = "#047857";
    ctx.textAlign = "right";
    ctx.fillText(`b = ${b.toFixed(1)}m`, wallX - 28, (groundY + topY) / 2 + 4);

    ctx.fillStyle = "#b45309";
    ctx.textAlign = "left";
    ctx.fillText("c = 13 m", (wallX + footX) / 2 + 10, (groundY + topY) / 2 - 8);

    // --- RIGHT: Live Area Balance Bars (a² + b² = c²) ---
    const rLeft = splitX + 20;
    const rRight = w - 20;
    const rW = rRight - rLeft;

    ctx.fillStyle = "#1e293b";
    ctx.font = `700 ${compact ? 11 : 13}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText("Area Check: a² + b² = c²", rLeft, 28);

    const barTop = 58;
    const barH = 34;
    const gap = 30;

    // Stacked a² + b² bar
    ctx.fillStyle = "#e2e8f0";
    roundRect(ctx, rLeft, barTop, rW, barH, 8);
    ctx.fill();

    const aW = (a2 / c2) * rW;
    const bW = Math.max(0, rW - aW);
    ctx.fillStyle = "#2563eb";
    roundRect(ctx, rLeft, barTop, aW, barH, 8);
    ctx.fill();
    ctx.fillStyle = "#10b981";
    roundRect(ctx, rLeft + aW, barTop, bW, barH, 8);
    ctx.fill();

    ctx.fillStyle = "#1e293b";
    ctx.font = `600 ${compact ? 10 : 11}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(`a² = ${a2.toFixed(1)}`, rLeft, barTop + barH + 16);
    ctx.textAlign = "right";
    ctx.fillText(`b² = ${b2.toFixed(1)}`, rRight, barTop + barH + 16);

    // Total c² bar
    const bar2Y = barTop + barH + gap + 12;
    ctx.fillStyle = "#f59e0b";
    roundRect(ctx, rLeft, bar2Y, rW, barH, 8);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = `700 ${compact ? 11 : 13}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(`c² = 13² = 169`, rLeft + rW / 2, bar2Y + 22);

    // Exact triple highlight
    const isTriple = Math.abs(baseTarget - 5) < 0.01 || Math.abs(baseTarget - 12) < 0.01;
    const badgeY = bar2Y + barH + 34;
    ctx.fillStyle = isTriple ? "#dcfce7" : "#eef2ff";
    roundRect(ctx, rLeft, badgeY, rW, 38, 10);
    ctx.fill();
    ctx.fillStyle = isTriple ? "#166534" : "#1e40af";
    ctx.font = `700 ${compact ? 10 : 12}px system-ui, sans-serif`;
    ctx.fillText(
      isTriple ? "Exact 5-12-13 right triangle!" : `${a2.toFixed(0)} + ${b2.toFixed(0)} = 169`,
      rLeft + rW / 2,
      badgeY + 23
    );

    return `${a.toFixed(1)}² + ${b.toFixed(1)}² = 13² (169)`;
  }

  // =========================================================
  // 8. PROBABILITY: Spinning Wheel + Live Convergence Chart
  // =========================================================
  const SPINNER_PALETTE = [
    "#60a5fa", "#34d399", "#a78bfa", "#38bdf8", "#f472b6",
    "#fb923c", "#818cf8", "#2dd4bf", "#94a3b8",
  ];

  function drawProbability(ctx, w, h, state, slices) {
    const compact = w < 520;
    const splitX = drawSplitFrame(ctx, w, h, compact ? 0.48 : 0.48);

    const n = Math.max(2, Math.round(slices));
    const theo = 1 / n;
    const actual = state.total > 0 ? state.hits / state.total : 0;

    // --- LEFT: Spinner Wheel ---
    const cx = splitX * 0.5;
    const cy = h * 0.5;
    const radius = Math.min(compact ? 64 : 98, splitX * 0.37, h * 0.36);
    const sliceArc = (Math.PI * 2) / n;

    for (let i = 0; i < n; i++) {
      const start = state.angle + i * sliceArc;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, start + sliceArc);
      ctx.closePath();
      ctx.fillStyle = i === 0 ? "#facc15" : SPINNER_PALETTE[(i - 1) % SPINNER_PALETTE.length];
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label golden slice
      if (i === 0) {
        const mid = start + sliceArc / 2;
        ctx.fillStyle = "#713f12";
        ctx.font = `800 ${compact ? 9 : 11}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText("WIN", cx + Math.cos(mid) * radius * 0.62, cy + Math.sin(mid) * radius * 0.62 + 4);
      }
    }

    // Wheel border
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Pointer at top
    ctx.fillStyle = state.flash > 0 ? "#ca8a04" : "#dc2626";
    ctx.beginPath();
    ctx.moveTo(cx, cy - radius + 12);
    ctx.lineTo(cx - 10, cy - radius - 10);
    ctx.lineTo(cx + 10, cy - radius - 10);
    ctx.closePath();
    ctx.fill();

    // Center hub
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();

    // Spin counter
    ctx.fillStyle = "#334155";
    ctx.font = `700 ${compact ? 11 : 12}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(`Spins: ${state.total}  ·  Gold hits: ${state.hits}`, cx, Math.min(h - 16, cy + radius + 28));

    // --- RIGHT: Actual vs Expected % Bar Comparison ---
    const gLeft = splitX + 24;
    const gRight = w - 22;
    const gTop = 52;
    const gBottom = h - 48;
    const gW = gRight - gLeft;
    const gH = gBottom - gTop;

    ctx.fillStyle = "#1e293b";
    ctx.font = `700 ${compact ? 11 : 13}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText("Actual vs. Expected Chance", gLeft, 28);

    // Axis
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    [0.25, 0.5, 0.75, 1.0].forEach((p) => {
      const gy = gBottom - p * gH;
      ctx.beginPath();
      ctx.moveTo(gLeft, gy);
      ctx.lineTo(gRight, gy);
      ctx.stroke();
    });

    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gLeft, gTop);
    ctx.lineTo(gLeft, gBottom);
    ctx.lineTo(gRight, gBottom);
    ctx.stroke();

    const barW = Math.min(72, gW * 0.28);
    const theoX = gLeft + gW * 0.26 - barW / 2;
    const actX = gLeft + gW * 0.72 - barW / 2;

    // Theoretical bar
    const theoH = theo * gH;
    ctx.fillStyle = "#facc15";
    roundRect(ctx, theoX, gBottom - theoH, barW, theoH, 6);
    ctx.fill();
    ctx.strokeStyle = "#ca8a04";
    ctx.lineWidth = 1.5;
    roundRect(ctx, theoX, gBottom - theoH, barW, theoH, 6);
    ctx.stroke();

    // Experimental bar
    const actH = actual * gH;
    ctx.fillStyle = "#2563eb";
    roundRect(ctx, actX, gBottom - actH, barW, actH, 6);
    ctx.fill();

    // Dashed expected line across
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gLeft, gBottom - theoH);
    ctx.lineTo(gRight, gBottom - theoH);
    ctx.stroke();
    ctx.setLineDash([]);

    // Value labels above bars
    ctx.font = `700 ${compact ? 11 : 12}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = "#854d0e";
    ctx.fillText(`${(theo * 100).toFixed(0)}%`, theoX + barW / 2, gBottom - theoH - 7);
    ctx.fillStyle = "#1d4ed8";
    ctx.fillText(`${(actual * 100).toFixed(0)}%`, actX + barW / 2, gBottom - actH - 7);

    // X labels
    ctx.fillStyle = "#475569";
    ctx.font = `600 ${compact ? 10 : 11}px system-ui, sans-serif`;
    ctx.fillText(`Expected (1/${n})`, theoX + barW / 2, gBottom + 18);
    ctx.fillText("Your Spins", actX + barW / 2, gBottom + 18);

    return `Actual: ${(actual * 100).toFixed(0)}% · Expected: ${(theo * 100).toFixed(0)}% (1/${n})`;
  }

  // =========================================================
  // 9. FRACTIONS & PERCENTS: Sliced Pizza + Equivalence Bars
  // =========================================================
  function drawFractions(ctx, w, h, state, slicesTaken) {
    const compact = w < 520;
    const splitX = drawSplitFrame(ctx, w, h, compact ? 0.48 : 0.48);

    const den = 8;
    const num = Math.max(0, Math.min(den, Math.round(slicesTaken)));
    const frac = num / den;
    const d = gcd(num, den);
    const simpText = num === 0 ? "0" : num === den ? "1 whole" : `${num / d}/${den / d}`;

    // --- LEFT: Pizza ---
    const cx = splitX * 0.5;
    const cy = h * 0.5;
    const radius = Math.min(compact ? 64 : 102, splitX * 0.37, h * 0.38);
    const sliceArc = (Math.PI * 2) / den;

    for (let i = 0; i < den; i++) {
      const taken = i < num;
      const start = -Math.PI / 2 + i * sliceArc;
      const mid = start + sliceArc / 2;
      const pop = taken ? Math.sin(state.elapsed * 2 + i * 0.5) * 1.5 + 8 : 0;
      const ox = Math.cos(mid) * pop;
      const oy = Math.sin(mid) * pop;

      ctx.save();
      ctx.translate(ox, oy);

      // Crust
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start + 0.02, start + sliceArc - 0.02);
      ctx.closePath();
      ctx.fillStyle = taken ? "#d97706" : "#e2e8f0";
      ctx.fill();

      // Cheese
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius * 0.85, start + 0.025, start + sliceArc - 0.025);
      ctx.closePath();
      ctx.fillStyle = taken ? "#fde047" : "#f1f5f9";
      ctx.fill();

      // Pepperoni dots on taken slices
      if (taken) {
        ctx.fillStyle = "#dc2626";
        ctx.beginPath();
        ctx.arc(cx + Math.cos(mid) * radius * 0.52, cy + Math.sin(mid) * radius * 0.52, Math.max(4, radius * 0.085), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start + 0.02, start + sliceArc - 0.02);
      ctx.closePath();
      ctx.stroke();

      ctx.restore();
    }

    ctx.fillStyle = "#334155";
    ctx.font = `700 ${compact ? 11 : 13}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(`${num} of ${den} slices`, cx, Math.min(h - 14, cy + radius + 28));

    // --- RIGHT: Fraction, Decimal & Percent Equivalence ---
    const rLeft = splitX + 22;
    const rRight = w - 22;
    const rW = rRight - rLeft;

    ctx.fillStyle = "#1e293b";
    ctx.font = `700 ${compact ? 11 : 13}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText("Same Amount, 3 Ways", rLeft, 30);

    // Big equivalence cards
    const cardGap = 10;
    const cardW = (rW - cardGap * 2) / 3;
    const cards = [
      { label: "Fraction", val: simpText, color: "#2563eb", bg: "#eff6ff" },
      { label: "Decimal", val: frac.toFixed(2), color: "#059669", bg: "#ecfdf5" },
      { label: "Percent", val: `${Math.round(frac * 100)}%`, color: "#d97706", bg: "#fffbeb" },
    ];
    cards.forEach((c, idx) => {
      const bx = rLeft + idx * (cardW + cardGap);
      ctx.fillStyle = c.bg;
      roundRect(ctx, bx, 48, cardW, 74, 12);
      ctx.fill();
      ctx.fillStyle = "#64748b";
      ctx.font = `700 ${compact ? 9 : 10}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(c.label.toUpperCase(), bx + cardW / 2, 70);
      ctx.fillStyle = c.color;
      ctx.font = `800 ${compact ? 14 : 19}px system-ui, sans-serif`;
      ctx.fillText(c.val, bx + cardW / 2, 102);
    });

    // Percentage bar visual
    const barY = 152;
    const barH = 38;
    ctx.fillStyle = "#e2e8f0";
    roundRect(ctx, rLeft, barY, rW, barH, 10);
    ctx.fill();

    if (frac > 0) {
      const grad = ctx.createLinearGradient(rLeft, 0, rLeft + rW, 0);
      grad.addColorStop(0, "#f59e0b");
      grad.addColorStop(1, "#ea580c");
      ctx.fillStyle = grad;
      roundRect(ctx, rLeft, barY, rW * frac, barH, 10);
      ctx.fill();
    }

    // Eight tick dividers on bar
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 1.5;
    for (let i = 1; i < den; i++) {
      const tx = rLeft + (rW * i) / den;
      ctx.beginPath();
      ctx.moveTo(tx, barY);
      ctx.lineTo(tx, barY + barH);
      ctx.stroke();
    }

    ctx.fillStyle = "#475569";
    ctx.font = `600 ${compact ? 10 : 11}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText("0%", rLeft, barY + barH + 18);
    ctx.textAlign = "center";
    ctx.fillText("50%", rLeft + rW / 2, barY + barH + 18);
    ctx.textAlign = "right";
    ctx.fillText("100%", rRight, barY + barH + 18);

    ctx.fillStyle = "#1e293b";
    ctx.font = `700 ${compact ? 11 : 12}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(`${num}/8 = ${simpText} = ${frac.toFixed(2)} = ${Math.round(frac * 100)}%`, rLeft + rW / 2, h - 28);

    return `${num}/${den} = ${simpText} = ${Math.round(frac * 100)}%`;
  }

  // =========================================================
  // 10. LOGARITHM: Richter Earthquake Scale (10^m)
  // =========================================================
  function drawLogarithm(ctx, w, h, state, magVal) {
    const compact = w < 520;
    const splitX = drawSplitFrame(ctx, w, h, compact ? 0.46 : 0.46);

    const m = Math.max(1, Math.min(6, Math.round(magVal)));
    const ampRatio = Math.pow(10, m - 1);

    // --- LEFT: Shaking Building + Seismograph ---
    const groundY = h - 78;
    const shakeAmp = m <= 1 ? 0.6 : Math.min(12, Math.pow(m, 1.55) * 0.72);
    const shakeX = Math.sin(state.elapsed * (10 + m * 5)) * shakeAmp;

    // Sky
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(0, 0, splitX - 1, groundY);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(0, groundY, splitX - 1, 8);

    // Building
    const bW = compact ? 58 : 74;
    const bH = Math.min(115, groundY - 38);
    const bX = splitX * 0.5 - bW / 2 + shakeX;
    const bY = groundY - bH;

    ctx.fillStyle = m >= 5 ? "#ef4444" : m >= 4 ? "#f59e0b" : "#3b82f6";
    roundRect(ctx, bX, bY, bW, bH, 6);
    ctx.fill();

    // Windows
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 3; col++) {
        ctx.fillRect(bX + 10 + col * ((bW - 20) / 3), bY + 14 + row * 22, (bW - 26) / 3, 12);
      }
    }

    // Seismograph strip below ground
    const sTop = groundY + 18;
    const sH = h - sTop - 16;
    ctx.fillStyle = "#0f172a";
    roundRect(ctx, 14, sTop, splitX - 28, sH, 8);
    ctx.fill();

    const sMid = sTop + sH / 2;
    ctx.strokeStyle = "#34d399";
    ctx.lineWidth = 2;
    ctx.beginPath();
    const sW = splitX - 44;
    for (let i = 0; i <= 60; i++) {
      const f = i / 60;
      const sx = 22 + f * sW;
      const env = Math.sin(f * Math.PI);
      const wave = Math.sin(f * 26 - state.elapsed * (8 + m * 3)) * env * Math.min(sH * 0.42, shakeAmp * 2.1);
      if (i === 0) ctx.moveTo(sx, sMid + wave);
      else ctx.lineTo(sx, sMid + wave);
    }
    ctx.stroke();

    // --- RIGHT: Linear Log Score vs 10× Shaking Bars ---
    const rLeft = splitX + 22;
    const rRight = w - 20;
    const rTop = 50;
    const rBottom = h - 46;
    const rW = rRight - rLeft;
    const rH = rBottom - rTop;

    ctx.fillStyle = "#1e293b";
    ctx.font = `700 ${compact ? 11 : 13}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText("Each +1 = 10× Bigger Wave", rLeft, 28);

    const barGap = 8;
    const barW = (rW - barGap * 5) / 6;

    for (let lv = 1; lv <= 6; lv++) {
      const bx = rLeft + (lv - 1) * (barW + barGap);
      // Visual height uses gentle power so lv=1..6 are all visible while clearly exploding!
      const frac = Math.pow(lv / 6, 3.1);
      const bh = Math.max(8, frac * rH);
      const active = lv === m;

      ctx.fillStyle = active ? (lv >= 5 ? "#dc2626" : "#2563eb") : lv < m ? "#93c5fd" : "#e2e8f0";
      roundRect(ctx, bx, rBottom - bh, barW, bh, 5);
      ctx.fill();

      ctx.fillStyle = active ? "#1e293b" : "#64748b";
      ctx.font = `700 ${compact ? 9 : 10}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(`M${lv}`, bx + barW / 2, rBottom + 15);
      if (active) {
        const label = lv <= 3 ? `${Math.pow(10, lv - 1)}×` : `10^${lv - 1}×`;
        ctx.fillText(label, bx + barW / 2, Math.max(rTop, rBottom - bh - 6));
      }
    }

    ctx.fillStyle = "#475569";
    ctx.font = `600 ${compact ? 10 : 11}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(`log₁₀(${ampRatio.toLocaleString()}) = ${m - 1}`, rLeft + rW / 2, h - 10);

    return `Magnitude ${m} = ${ampRatio.toLocaleString()}× shaking`;
  }

  // =========================================================
  // 11. PRIME NUMBERS: Factor Tile Rectangle (2..36)
  // =========================================================
  function getFactorPairs(n) {
    const pairs = [];
    for (let r = 1; r * r <= n; r++) {
      if (n % r === 0) pairs.push([r, n / r]);
    }
    return pairs;
  }

  function drawPrime(ctx, w, h, state, nVal) {
    const compact = w < 520;
    const splitX = drawSplitFrame(ctx, w, h, compact ? 0.56 : 0.6);

    const n = Math.max(2, Math.min(36, Math.round(nVal)));
    const pairs = getFactorPairs(n);
    const isPrime = pairs.length === 1;
    const best = pairs[pairs.length - 1]; // closest to a square!
    const rows = best[0];
    const cols = best[1];

    // --- LEFT: Tile Rectangle ---
    const pad = 22;
    const areaW = splitX - pad * 2;
    const areaH = h - 78;
    const gap = cols > 14 ? 2 : 4;
    const tileSize = Math.max(
      7,
      Math.min(44, (areaW - (cols - 1) * gap) / cols, (areaH - (rows - 1) * gap) / rows)
    );

    const gridW = cols * tileSize + (cols - 1) * gap;
    const gridH = rows * tileSize + (rows - 1) * gap;
    const startX = (splitX - gridW) / 2;
    const startY = 48 + (areaH - gridH) / 2;

    ctx.fillStyle = "#1e293b";
    ctx.font = `700 ${compact ? 11 : 13}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(`Arrange ${n} tiles into a rectangle`, 18, 28);

    const pulse = Math.min(1, state.pulse);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tx = startX + c * (tileSize + gap);
        const ty = startY + r * (tileSize + gap);
        const s = 0.7 + 0.3 * pulse;
        const size = tileSize * s;
        ctx.fillStyle = isPrime ? "#f59e0b" : "#10b981";
        roundRect(ctx, tx + (tileSize - size) / 2, ty + (tileSize - size) / 2, size, size, Math.min(6, size * 0.2));
        ctx.fill();
        ctx.strokeStyle = isPrime ? "#b45309" : "#047857";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    ctx.fillStyle = isPrime ? "#b45309" : "#047857";
    ctx.font = `700 ${compact ? 11 : 13}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(
      isPrime ? `Only 1 × ${n} fits — PRIME!` : `${rows} rows × ${cols} columns = ${n}`,
      splitX / 2,
      h - 18
    );

    // --- RIGHT: Factor List Card ---
    const rLeft = splitX + 20;
    const rRight = w - 20;
    const rW = rRight - rLeft;

    const badgeBg = isPrime ? "#fef3c7" : "#d1fae5";
    const badgeFg = isPrime ? "#92400e" : "#065f46";
    ctx.fillStyle = badgeBg;
    roundRect(ctx, rLeft, 44, rW, 56, 12);
    ctx.fill();

    ctx.fillStyle = badgeFg;
    ctx.font = `800 ${compact ? 15 : 20}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(isPrime ? `${n} is PRIME` : `${n} is COMPOSITE`, rLeft + rW / 2, 78);

    ctx.fillStyle = "#1e293b";
    ctx.font = `700 ${compact ? 11 : 12}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText("Factor pairs:", rLeft, 126);

    pairs.forEach((p, idx) => {
      const py = 148 + idx * 24;
      if (py > h - 18) return;
      ctx.fillStyle = "#eff6ff";
      roundRect(ctx, rLeft, py - 14, rW, 20, 6);
      ctx.fill();
      ctx.fillStyle = "#1e40af";
      ctx.font = `600 ${compact ? 10 : 12}px system-ui, sans-serif`;
      ctx.fillText(`${p[0]} × ${p[1]} = ${n}`, rLeft + 10, py);
    });

    return isPrime ? `${n} → PRIME (1 × ${n})` : `${n} = ${rows} × ${cols} (composite)`;
  }

  // =========================================================
  // 12. VECTORS: Boat + Crosswind Parallelogram Resultant
  // =========================================================
  function drawArrow(ctx, x1, y1, x2, y2, color, width, label) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const ang = Math.atan2(dy, dx);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    const head = 9 + width * 0.5;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(ang - 0.42), y2 - head * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - head * Math.cos(ang + 0.42), y2 - head * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();

    if (label) {
      ctx.font = "700 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(label, (x1 + x2) / 2, (y1 + y2) / 2 - 9);
    }
  }

  function drawVectors(ctx, w, h, state, windDeg) {
    const compact = w < 520;
    const splitX = drawSplitFrame(ctx, w, h, compact ? 0.62 : 0.64);

    const vBoat = 10;
    const vWind = 6;
    const rad = (windDeg * Math.PI) / 180;
    const bx = vBoat;
    const by = 0;
    const wx = vWind * Math.cos(rad);
    const wy = -vWind * Math.sin(rad); // up on canvas
    const rx = bx + wx;
    const ry = by + wy;
    const resSpeed = Math.hypot(rx, ry);
    const resDeg = (-Math.atan2(ry, rx) * 180) / Math.PI;

    // Water grid background on left
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(0, 0, splitX - 1, h);

    ctx.strokeStyle = "rgba(14, 165, 233, 0.22)";
    ctx.lineWidth = 1;
    const grid = 28;
    const driftX = (state.elapsed * rx * 2.5) % grid;
    const driftY = (state.elapsed * ry * 2.5) % grid;
    for (let x = -grid; x < splitX + grid; x += grid) {
      ctx.beginPath();
      ctx.moveTo(x - driftX, 0);
      ctx.lineTo(x - driftX, h);
      ctx.stroke();
    }
    for (let y = -grid; y < h + grid; y += grid) {
      ctx.beginPath();
      ctx.moveTo(0, y - driftY);
      ctx.lineTo(splitX, y - driftY);
      ctx.stroke();
    }

    const originX = splitX * 0.34;
    const originY = h * 0.66;
    const scale = Math.min(compact ? 8 : 11.5, splitX * 0.032);

    const bTipX = originX + bx * scale;
    const bTipY = originY + by * scale;
    const wTipX = originX + wx * scale;
    const wTipY = originY + wy * scale;
    const rTipX = originX + rx * scale;
    const rTipY = originY + ry * scale;

    // Parallelogram guide lines
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = "rgba(51, 65, 85, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bTipX, bTipY);
    ctx.lineTo(rTipX, rTipY);
    ctx.lineTo(wTipX, wTipY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Vectors
    drawArrow(ctx, originX, originY, bTipX, bTipY, "#2563eb", 3.5, "Boat");
    drawArrow(ctx, originX, originY, wTipX, wTipY, "#10b981", 3.5, "Wind");
    drawArrow(ctx, originX, originY, rTipX, rTipY, "#dc2626", 4.5, "Result");

    // Sailboat dot
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(originX, originY, 6, 0, Math.PI * 2);
    ctx.fill();

    // --- RIGHT: Speed Readout Cards ---
    const rLeft = splitX + 18;
    const rRight = w - 18;
    const rW = rRight - rLeft;

    ctx.fillStyle = "#1e293b";
    ctx.font = `700 ${compact ? 11 : 13}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText("Vector Sum", rLeft, 28);

    const items = [
      { label: "Boat velocity", val: `${vBoat} m/s →`, color: "#2563eb", bg: "#eff6ff" },
      { label: "Wind velocity", val: `${vWind} m/s @ ${windDeg}°`, color: "#059669", bg: "#ecfdf5" },
      { label: "Combined speed", val: `${resSpeed.toFixed(1)} m/s`, color: "#dc2626", bg: "#fef2f2" },
    ];
    items.forEach((it, idx) => {
      const y = 48 + idx * 66;
      ctx.fillStyle = it.bg;
      roundRect(ctx, rLeft, y, rW, 54, 10);
      ctx.fill();
      ctx.fillStyle = "#64748b";
      ctx.font = `700 ${compact ? 9 : 10}px system-ui, sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText(it.label.toUpperCase(), rLeft + 12, y + 20);
      ctx.fillStyle = it.color;
      ctx.font = `800 ${compact ? 14 : 18}px system-ui, sans-serif`;
      ctx.fillText(it.val, rLeft + 12, y + 43);
    });

    ctx.fillStyle = "#475569";
    ctx.font = `600 ${compact ? 10 : 11}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(`Heading: ${resDeg.toFixed(0)}°`, rLeft + rW / 2, h - 18);

    return `Resultant: ${resSpeed.toFixed(1)} m/s @ ${resDeg.toFixed(0)}°`;
  }

  // =========================================================
  // 13. EXPLORER: Safe Data-Driven Visualizer for Any Topic
  // =========================================================
  function evalExplorer(spec, x) {
    const base = Number(spec.base) || 0;
    const factor = Number(spec.factor) || 1;
    switch (spec.mode) {
      case "power":
        return base * Math.pow(Math.max(1.05, Math.min(3, factor)), x);
      case "inverse":
        return (Math.max(1, base) * Math.max(1, factor)) / Math.max(0.5, x);
      case "wave":
        return base + Math.max(1, factor) * Math.sin(x * 1.15);
      case "percent":
        return Math.max(1, base) * (x / 100);
      case "linear":
      default:
        return base + factor * x;
    }
  }

  function drawExplorer(ctx, w, h, state, xVal) {
    const spec = state.spec || {
      mode: "linear",
      x_label: "Input",
      y_label: "Output",
      unit: "",
      base: 2,
      factor: 2,
      slider_min: 0,
      slider_max: 10,
    };
    const compact = w < 520;
    const splitX = drawSplitFrame(ctx, w, h, compact ? 0.42 : 0.4);

    const xMin = Number(spec.slider_min);
    const xMax = Math.max(xMin + 1, Number(spec.slider_max));
    const curY = evalExplorer(spec, xVal);

    // Sample curve to auto-scale y axis
    let yMin = Infinity;
    let yMax = -Infinity;
    const samples = 48;
    for (let i = 0; i <= samples; i++) {
      const sx = xMin + ((xMax - xMin) * i) / samples;
      const sy = evalExplorer(spec, sx);
      if (sy < yMin) yMin = sy;
      if (sy > yMax) yMax = sy;
    }
    if (yMin > 0 && spec.mode !== "wave") yMin = 0;
    if (Math.abs(yMax - yMin) < 1e-4) yMax = yMin + 1;
    const norm = Math.max(0, Math.min(1, (curY - yMin) / (yMax - yMin)));

    // --- LEFT: Live Animated Visual Gauge / Pulse ---
    const cx = splitX * 0.5;
    const cy = h * 0.48;
    const r = Math.min(compact ? 50 : 74, splitX * 0.34, h * 0.3);

    // Background ring
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = compact ? 10 : 14;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Animated value arc
    const startA = -Math.PI / 2;
    const endA = startA + norm * Math.PI * 2;
    ctx.strokeStyle = "#2563eb";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, r, startA, endA);
    ctx.stroke();

    // Breathing inner orb scaled to value
    const pulse = 1 + Math.sin(state.elapsed * 3.2) * 0.04;
    ctx.fillStyle = "rgba(37, 99, 235, 0.14)";
    ctx.beginPath();
    ctx.arc(cx, cy, r * (0.28 + 0.42 * norm) * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Readout inside ring
    ctx.fillStyle = "#0f172a";
    ctx.font = `800 ${compact ? 15 : 20}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    const fmtY = Math.abs(curY) >= 100 ? Math.round(curY) : curY.toFixed(1);
    ctx.fillText(`${fmtY}${spec.unit ? " " + spec.unit : ""}`, cx, cy + 6);

    ctx.fillStyle = "#64748b";
    ctx.font = `600 ${compact ? 10 : 11}px system-ui, sans-serif`;
    ctx.fillText(spec.y_label || "Output", cx, Math.min(h - 18, cy + r + 28));

    // --- RIGHT: Live Graph Curve ---
    const gLeft = splitX + (compact ? 30 : 46);
    const gRight = w - 20;
    const gTop = 48;
    const gBottom = h - 44;
    const gW = gRight - gLeft;
    const gH = gBottom - gTop;

    ctx.fillStyle = "#1e293b";
    ctx.font = `700 ${compact ? 11 : 13}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(`${spec.y_label || "Output"} vs. ${spec.x_label || "Input"}`, gLeft - (compact ? 10 : 0), 26);

    // Grid
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const gy = gBottom - (gH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(gLeft, gy);
      ctx.lineTo(gRight, gy);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gLeft, gTop);
    ctx.lineTo(gLeft, gBottom);
    ctx.lineTo(gRight, gBottom);
    ctx.stroke();

    // Shaded area under curve up to current xVal
    const toGX = (v) => gLeft + ((v - xMin) / (xMax - xMin)) * gW;
    const toGY = (v) => gBottom - ((v - yMin) / (yMax - yMin)) * gH;

    ctx.fillStyle = "rgba(37, 99, 235, 0.14)";
    ctx.beginPath();
    ctx.moveTo(gLeft, gBottom);
    for (let i = 0; i <= 32; i++) {
      const sx = xMin + ((xVal - xMin) * i) / 32;
      ctx.lineTo(toGX(sx), toGY(evalExplorer(spec, sx)));
    }
    ctx.lineTo(toGX(xVal), gBottom);
    ctx.closePath();
    ctx.fill();

    // Full curve
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= samples; i++) {
      const sx = xMin + ((xMax - xMin) * i) / samples;
      const px = toGX(sx);
      const py = toGY(evalExplorer(spec, sx));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Active dot
    const dx = toGX(xVal);
    const dy = toGY(curY);
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(dx, dy, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#475569";
    ctx.font = `600 ${compact ? 10 : 11}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(`${spec.x_label || "Input"} (${xMin} → ${xMax})`, gLeft + gW / 2, h - 16);

    return `${spec.x_label || "x"} = ${xVal} → ${fmtY}${spec.unit ? " " + spec.unit : ""}`;
  }

  // Register new animations + universal explorer
  Object.assign(registry, {
    pythagorean: {
      needsReplay: false,
      createState: () => ({ displayA: 5 }),
      step(state, dt, targetA) {
        state.displayA += (targetA - state.displayA) * Math.min(1, dt * 10);
        if (Math.abs(targetA - state.displayA) < 0.02) state.displayA = targetA;
      },
      draw: drawPythagorean,
    },
    probability: {
      needsReplay: true,
      createState: () => ({ angle: 0, speed: 9.5, timer: 0, total: 0, hits: 0, flash: 0, lastSlices: 4 }),
      onSliderChange(state, val) {
        if (Math.round(val) !== state.lastSlices) {
          state.lastSlices = Math.round(val);
          state.total = 0;
          state.hits = 0;
          state.flash = 0;
        }
      },
      step(state, dt, slices) {
        const n = Math.max(2, Math.round(slices));
        if (n !== state.lastSlices) {
          state.lastSlices = n;
          state.total = 0;
          state.hits = 0;
        }
        state.angle += dt * (2.6 + (n % 3) * 0.4);
        state.flash = Math.max(0, state.flash - dt * 2.5);
        state.timer += dt;
        if (state.timer >= 0.48) {
          state.timer -= 0.48;
          state.total += 1;
          // Land randomly on one of the n equal slices.
          if (Math.floor(Math.random() * n) === 0) {
            state.hits += 1;
            state.flash = 1;
          }
        }
      },
      draw: drawProbability,
    },
    fractions: {
      needsReplay: false,
      createState: () => ({ elapsed: 0 }),
      step(state, dt) {
        state.elapsed += dt;
      },
      draw: drawFractions,
    },
    logarithm: {
      needsReplay: false,
      createState: () => ({ elapsed: 0 }),
      step(state, dt) {
        state.elapsed += dt;
      },
      draw: drawLogarithm,
    },
    prime: {
      needsReplay: false,
      createState: () => ({ pulse: 1, lastN: 12 }),
      onSliderChange(state, val) {
        if (Math.round(val) !== state.lastN) {
          state.lastN = Math.round(val);
          state.pulse = 0;
        }
      },
      step(state, dt, val) {
        const n = Math.round(val);
        if (n !== state.lastN) {
          state.lastN = n;
          state.pulse = 0;
        }
        state.pulse = Math.min(1, state.pulse + dt * 4);
      },
      draw: drawPrime,
    },
    vectors: {
      needsReplay: false,
      createState: () => ({ elapsed: 0 }),
      step(state, dt) {
        state.elapsed += dt;
      },
      draw: drawVectors,
    },
    explorer: {
      needsReplay: false,
      createState: (topic) => ({ elapsed: 0, spec: (topic && topic.explorer) || null }),
      step(state, dt) {
        state.elapsed += dt;
      },
      draw: drawExplorer,
    },
  });
})();
