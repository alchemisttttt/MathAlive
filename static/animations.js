/* Hand-crafted offline HTML5 Canvas animations for MathAlive.
 * All 6 topics are deterministic, responsive, and never LLM-generated:
 *   1. derivative  - Moving car with speedometer + distance/time slope
 *   2. integral    - Water filling a tank + shaded flow-rate area
 *   3. linear      - Taxi fare along a city road + y = 2x + 3 line
 *   4. quadratic   - Thrown ball tracing a parabolic arc
 *   5. exponential - Bacteria doubling in a petri dish + J-curve
 *   6. sine        - Spinning Ferris wheel projecting a sine wave
 */
(function () {
  "use strict";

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

  // =========================================================
  // 1. DERIVATIVE: Moving car + speedometer + distance graph
  // =========================================================
  function drawDerivative(ctx, w, h, state, speedKmh) {
    const compact = w < 520;
    const splitX = drawSplitFrame(ctx, w, h, compact ? 0.55 : 0.57);

    const roadTop = h * 0.67;
    const roadH = h * 0.23;

    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, roadTop);
    sky.addColorStop(0, "#dbeafe");
    sky.addColorStop(1, "#eff6ff");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, splitX - 1, roadTop);

    // Clouds
    ctx.fillStyle = "rgba(255, 255, 255, 0.86)";
    for (let i = 0; i < 3; i++) {
      const span = splitX + 100;
      const cx = (((i * 155 + 70 - state.roadOffset * 0.14) % span) + span) % span - 50;
      const cy = 36 + (i % 2) * 20;
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.arc(cx + 13, cy - 4, 16, 0, Math.PI * 2);
      ctx.arc(cx + 27, cy, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distance posts
    const postSpacing = compact ? 64 : 88;
    const postBase = -(state.roadOffset % postSpacing);
    for (let px = postBase; px < splitX; px += postSpacing) {
      if (px < 0) continue;
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(px, roadTop - 15, 3, 15);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(px - 2, roadTop - 17, 7, 4);
    }

    // Road
    ctx.fillStyle = "#334155";
    ctx.fillRect(0, roadTop, splitX - 1, roadH);
    ctx.fillStyle = "#64748b";
    ctx.fillRect(0, roadTop, splitX - 1, 3);

    // Scrolling center dashes
    ctx.fillStyle = "#facc15";
    const dashLen = compact ? 20 : 28;
    const dashGap = compact ? 22 : 30;
    const dashStep = dashLen + dashGap;
    const dashStart = -(state.roadOffset % dashStep);
    for (let dx = dashStart; dx < splitX; dx += dashStep) {
      ctx.fillRect(dx, roadTop + roadH * 0.5 - 2, dashLen, 4);
    }

    // Grass strip
    ctx.fillStyle = "#86efac";
    ctx.fillRect(0, roadTop + roadH, splitX - 1, h - (roadTop + roadH));

    // Speedometer dial
    const gaugeR = Math.min(compact ? 42 : 58, splitX * 0.2, h * 0.21);
    const gaugeX = splitX * 0.5;
    const gaugeY = Math.min(roadTop - gaugeR - 14, h * 0.32);

    ctx.save();
    ctx.beginPath();
    ctx.arc(gaugeX, gaugeY, gaugeR + 5, Math.PI * 0.8, Math.PI * 2.2);
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(15, 23, 42, 0.12)";
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(gaugeX, gaugeY, gaugeR + 5, Math.PI * 0.8, Math.PI * 2.2);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.stroke();

    const arcStart = Math.PI * 0.8;
    const arcSpan = Math.PI * 1.4;
    [
      { from: 0, to: 0.45, color: "#22c55e" },
      { from: 0.45, to: 0.75, color: "#f59e0b" },
      { from: 0.75, to: 1.0, color: "#ef4444" },
    ].forEach((b) => {
      ctx.beginPath();
      ctx.arc(gaugeX, gaugeY, gaugeR - 4, arcStart + b.from * arcSpan, arcStart + b.to * arcSpan);
      ctx.strokeStyle = b.color;
      ctx.lineWidth = compact ? 4.5 : 6;
      ctx.stroke();
    });

    for (let s = 0; s <= 160; s += 20) {
      const angle = arcStart + (s / 160) * arcSpan;
      const inner = gaugeR - (compact ? 11 : 14);
      const outer = gaugeR - 7;
      ctx.beginPath();
      ctx.moveTo(gaugeX + Math.cos(angle) * inner, gaugeY + Math.sin(angle) * inner);
      ctx.lineTo(gaugeX + Math.cos(angle) * outer, gaugeY + Math.sin(angle) * outer);
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = s % 40 === 0 ? 2 : 1;
      ctx.stroke();
    }

    const needleAngle = arcStart + Math.max(0, Math.min(1, speedKmh / 160)) * arcSpan;
    ctx.beginPath();
    ctx.moveTo(gaugeX, gaugeY);
    ctx.lineTo(gaugeX + Math.cos(needleAngle) * (gaugeR - 11), gaugeY + Math.sin(needleAngle) * (gaugeR - 11));
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(gaugeX, gaugeY, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = "#1e293b";
    ctx.fill();

    ctx.fillStyle = "#1e293b";
    ctx.font = `700 ${compact ? 11 : 14}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(`${Math.round(speedKmh)}`, gaugeX, gaugeY + gaugeR * 0.45);
    ctx.fillStyle = "#64748b";
    ctx.font = `600 ${compact ? 9 : 10}px system-ui, sans-serif`;
    ctx.fillText("km/h", gaugeX, gaugeY + gaugeR * 0.72);

    // Moving car
    const carW = Math.min(compact ? 78 : 112, splitX * 0.48);
    const carH = carW * 0.3;
    const carX = (splitX - carW) * 0.46;
    const bounce = Math.sin(state.elapsed * (6 + speedKmh * 0.08)) * 1;
    const carY = roadTop + roadH * 0.16 + bounce;

    if (speedKmh >= 70) {
      const count = speedKmh >= 110 ? 4 : 2;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
      ctx.lineWidth = 2;
      for (let i = 0; i < count; i++) {
        const lx = carX - 10 - ((state.elapsed * 190 + i * 31) % 34);
        const ly = carY + 6 + i * 7;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx - 14, ly);
        ctx.stroke();
      }
    }

    ctx.fillStyle = "rgba(15, 23, 42, 0.32)";
    ctx.beginPath();
    ctx.ellipse(carX + carW / 2, roadTop + roadH * 0.65, carW * 0.47, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#2563eb";
    roundRect(ctx, carX, carY, carW, carH, 8);
    ctx.fill();

    ctx.fillStyle = "#1d4ed8";
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.18, carY + 2);
    ctx.lineTo(carX + carW * 0.3, carY - carH * 0.62);
    ctx.lineTo(carX + carW * 0.7, carY - carH * 0.62);
    ctx.lineTo(carX + carW * 0.84, carY + 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#bae6fd";
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.24, carY);
    ctx.lineTo(carX + carW * 0.34, carY - carH * 0.48);
    ctx.lineTo(carX + carW * 0.52, carY - carH * 0.48);
    ctx.lineTo(carX + carW * 0.52, carY);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(carX + carW * 0.56, carY);
    ctx.lineTo(carX + carW * 0.56, carY - carH * 0.48);
    ctx.lineTo(carX + carW * 0.67, carY - carH * 0.48);
    ctx.lineTo(carX + carW * 0.78, carY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#fef08a";
    roundRect(ctx, carX + carW - 8, carY + carH * 0.28, 8, 7, 3);
    ctx.fill();

    const wheelR = Math.max(9, carW * 0.115);
    [carX + carW * 0.23, carX + carW * 0.77].forEach((wx) => {
      const wy = carY + carH - 2;
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(wx, wy, wheelR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.arc(wx, wy, wheelR * 0.46, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx - Math.cos(state.wheelAngle) * wheelR * 0.4, wy - Math.sin(state.wheelAngle) * wheelR * 0.4);
      ctx.lineTo(wx + Math.cos(state.wheelAngle) * wheelR * 0.4, wy + Math.sin(state.wheelAngle) * wheelR * 0.4);
      ctx.stroke();
    });

    // Right: Distance vs Time Graph
    const gLeft = splitX + (compact ? 30 : 46);
    const gRight = w - 16;
    const gTop = 44;
    const gBottom = h - 40;
    const gW = gRight - gLeft;
    const gH = gBottom - gTop;

    ctx.fillStyle = "#1e293b";
    ctx.font = `700 ${compact ? 11 : 13}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(compact ? "Distance/Time" : "Distance vs. Time", gLeft - (compact ? 10 : 0), 26);

    if (!compact) {
      ctx.fillStyle = "#64748b";
      ctx.font = "600 11px system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("Slope = speed", gRight, 26);
    }

    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const gy = gBottom - (gH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(gLeft, gy);
      ctx.lineTo(gRight, gy);
      ctx.stroke();
    }

    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gLeft, gTop);
    ctx.lineTo(gLeft, gBottom);
    ctx.lineTo(gRight, gBottom);
    ctx.stroke();

    const maxDist = 160;
    const triT1 = 0.25;
    const triT2 = 0.65;
    const x1 = gLeft + triT1 * gW;
    const y1 = gBottom - ((speedKmh * triT1) / maxDist) * gH;
    const x2 = gLeft + triT2 * gW;
    const y2 = gBottom - ((speedKmh * triT2) / maxDist) * gH;

    ctx.fillStyle = "rgba(37, 99, 235, 0.11)";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y1);
    ctx.lineTo(x2, y2);
    ctx.closePath();
    ctx.fill();

    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = "#60a5fa";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gLeft, gBottom);
    ctx.lineTo(gRight, gBottom - Math.min(1, speedKmh / maxDist) * gH);
    ctx.stroke();

    const tFrac = (state.elapsed * 0.22) % 1;
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(gLeft + tFrac * gW, gBottom - ((speedKmh * tFrac) / maxDist) * gH, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#475569";
    ctx.font = `600 ${compact ? 10 : 11}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("Time (0 → 1 hr)", gLeft + gW / 2, h - 16);

    if (!compact) {
      ctx.save();
      ctx.translate(splitX + 16, gTop + gH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center";
      ctx.fillText("Distance (km)", 0, 0);
      ctx.restore();
    }

    ctx.fillStyle = "#1d4ed8";
    ctx.font = `700 ${compact ? 10 : 11}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    const riseLabel = `+${Math.round(speedKmh * (triT2 - triT1))} km`;
    ctx.fillText(riseLabel, x2 + 4 > gRight - 44 ? x2 - 48 : x2 + 5, (y1 + y2) / 2 + 4);

    return `d(distance)/dt = ${Math.round(speedKmh)} km/h`;
  }

  // =========================================================
  // 2. INTEGRAL: Water filling a tank + shaded area graph
  // =========================================================
  const TANK_CAPACITY = 60;

  function drawIntegral(ctx, w, h, state, flowRate) {
    const compact = w < 520;
    const splitX = drawSplitFrame(ctx, w, h, compact ? 0.48 : 0.48);

    const fillFrac = Math.min(1, state.volume / TANK_CAPACITY);
    const isFull = state.volume >= TANK_CAPACITY - 0.01;

    // --- LEFT: Faucet & Graduated Water Tank ---
    const tankW = Math.min(compact ? 96 : 148, splitX * 0.56);
    const tankH = h * 0.58;
    const tankX = (splitX - tankW) * 0.52;
    const tankY = h * 0.28;

    // Pipe & faucet
    const spoutX = tankX + tankW * 0.5;
    const spoutY = tankY - 34;
    ctx.fillStyle = "#64748b";
    ctx.fillRect(0, spoutY - 14, spoutX + 8, 12);
    roundRect(ctx, spoutX - 9, spoutY - 16, 18, 22, 4);
    ctx.fill();
    ctx.fillStyle = "#475569";
    ctx.fillRect(spoutX - 7, spoutY + 4, 14, 7);

    // Valve knob (turns slightly with flowRate)
    ctx.fillStyle = "#dc2626";
    roundRect(ctx, spoutX - 13, spoutY - 26, 26, 7, 3);
    ctx.fill();
    ctx.fillRect(spoutX - 2, spoutY - 22, 4, 8);

    // Water inside tank
    const waterH = fillFrac * (tankH - 4);
    const waterTop = tankY + tankH - 2 - waterH;

    // Stream pouring while not full
    if (!isFull) {
      const streamW = 4 + flowRate * 1.9;
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(spoutX - streamW / 2, spoutY + 11, streamW, Math.max(0, waterTop - (spoutY + 11)));

      // Animated water droplets
      for (let i = 0; i < 4; i++) {
        const dy = spoutY + 14 + (((state.elapsed * (120 + flowRate * 25) + i * 44) % Math.max(12, waterTop - spoutY - 10)));
        if (dy < waterTop) {
          ctx.fillStyle = "rgba(186, 230, 253, 0.9)";
          ctx.beginPath();
          ctx.arc(spoutX + Math.sin(i * 2.1) * (streamW * 0.2), dy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Tank interior backdrop
    ctx.fillStyle = "#eef2f7";
    roundRect(ctx, tankX, tankY, tankW, tankH, 8);
    ctx.fill();

    // Clip to tank for water & ripples
    ctx.save();
    roundRect(ctx, tankX + 2, tankY + 2, tankW - 4, tankH - 4, 6);
    ctx.clip();

    if (waterH > 0) {
      const waterGrad = ctx.createLinearGradient(0, waterTop, 0, tankY + tankH);
      waterGrad.addColorStop(0, "#38bdf8");
      waterGrad.addColorStop(1, "#0284c7");
      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.moveTo(tankX, tankY + tankH);
      for (let x = 0; x <= tankW; x += 6) {
        const amp = isFull ? 0.5 : 1.5 + flowRate * 0.35;
        const wave = Math.sin(x * 0.08 + state.elapsed * (4 + flowRate)) * amp;
        ctx.lineTo(tankX + x, waterTop + wave);
      }
      ctx.lineTo(tankX + tankW, tankY + tankH);
      ctx.closePath();
      ctx.fill();

      // Surface highlight
      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tankX + 6, waterTop + 2);
      ctx.lineTo(tankX + tankW - 6, waterTop + 2);
      ctx.stroke();
    }
    ctx.restore();

    // Tank glass border
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 3;
    roundRect(ctx, tankX, tankY, tankW, tankH, 8);
    ctx.stroke();

    // Graduated marks
    ctx.fillStyle = "#475569";
    ctx.font = `600 ${compact ? 9 : 11}px system-ui, sans-serif`;
    ctx.textAlign = "right";
    for (let v = 0; v <= TANK_CAPACITY; v += 20) {
      const my = tankY + tankH - (v / TANK_CAPACITY) * (tankH - 4) - 2;
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tankX, my);
      ctx.lineTo(tankX + 10, my);
      ctx.stroke();
      ctx.fillText(`${v}L`, tankX - 5, my + 4);
    }

    // Center readout inside tank
    ctx.fillStyle = fillFrac > 0.45 ? "#ffffff" : "#0f172a";
    ctx.font = `700 ${compact ? 12 : 15}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(isFull ? "FULL!" : `${state.volume.toFixed(0)} L`, tankX + tankW / 2, tankY + tankH - 16);

    // Base stand
    ctx.fillStyle = "#94a3b8";
    roundRect(ctx, tankX - 10, tankY + tankH, tankW + 20, 8, 4);
    ctx.fill();

    // --- RIGHT: Flow Rate vs Time (Shaded Area = Integral) ---
    const gLeft = splitX + (compact ? 30 : 46);
    const gRight = w - 18;
    const gTop = 48;
    const gBottom = h - 46;
    const gW = gRight - gLeft;
    const gH = gBottom - gTop;

    const maxTime = 20;
    const maxFlow = 9;
    const timeShown = Math.min(maxTime, state.fillTime);

    ctx.fillStyle = "#1e293b";
    ctx.font = `700 ${compact ? 11 : 13}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(compact ? "Area = Volume" : "Flow Rate vs. Time", gLeft - (compact ? 10 : 0), 26);

    if (!compact) {
      ctx.fillStyle = "#0284c7";
      ctx.font = "600 11px system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("Shaded area = total L", gRight, 26);
    }

    // Grid lines
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    for (let f = 2; f <= 8; f += 2) {
      const gy = gBottom - (f / maxFlow) * gH;
      ctx.beginPath();
      ctx.moveTo(gLeft, gy);
      ctx.lineTo(gRight, gy);
      ctx.stroke();
      ctx.fillStyle = "#64748b";
      ctx.font = `600 ${compact ? 9 : 10}px system-ui, sans-serif`;
      ctx.textAlign = "right";
      ctx.fillText(`${f}`, gLeft - 5, gy + 3);
    }

    // Shaded integral area
    const flowY = gBottom - (flowRate / maxFlow) * gH;
    const curX = gLeft + (timeShown / maxTime) * gW;

    const areaGrad = ctx.createLinearGradient(0, flowY, 0, gBottom);
    areaGrad.addColorStop(0, "rgba(14, 165, 233, 0.45)");
    areaGrad.addColorStop(1, "rgba(2, 132, 199, 0.22)");
    ctx.fillStyle = areaGrad;
    ctx.fillRect(gLeft, flowY, curX - gLeft, gBottom - flowY);

    // Rate curve line
    ctx.strokeStyle = "#0284c7";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gLeft, flowY);
    ctx.lineTo(curX, flowY);
    ctx.stroke();

    // Dashed preview to end
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "#93c5fd";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(curX, flowY);
    ctx.lineTo(gRight, flowY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Moving edge marker
    ctx.strokeStyle = "#0369a1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(curX, flowY);
    ctx.lineTo(curX, gBottom);
    ctx.stroke();

    // Area label inside shaded region if wide enough
    if (curX - gLeft > 58 && gBottom - flowY > 26) {
      ctx.fillStyle = "#0c4a6e";
      ctx.font = `700 ${compact ? 10 : 12}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(`${state.volume.toFixed(0)} L`, (gLeft + curX) / 2, (flowY + gBottom) / 2 + 4);
    }

    // Axes
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gLeft, gTop);
    ctx.lineTo(gLeft, gBottom);
    ctx.lineTo(gRight, gBottom);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = "#475569";
    ctx.font = `600 ${compact ? 10 : 11}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(`Time: ${state.fillTime.toFixed(1)} s (max 20 s)`, gLeft + gW / 2, h - 18);

    if (!compact) {
      ctx.save();
      ctx.translate(splitX + 16, gTop + gH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center";
      ctx.fillText("Flow (L/s)", 0, 0);
      ctx.restore();
    }

    const eta = (TANK_CAPACITY / flowRate).toFixed(1);
    return `Water = ${state.volume.toFixed(1)} / 60 L · Fills in ${eta} s`;
  }

  // =========================================================
  // 3. LINEAR FUNCTION: Taxi fare (y = 2x + 3)
  // =========================================================
  const BASE_FARE = 3;
  const RATE_PER_KM = 2;

  function drawLinear(ctx, w, h, state, targetDist) {
    const compact = w < 520;
    const splitX = drawSplitFrame(ctx, w, h, compact ? 0.52 : 0.54);

    const d = state.displayDist;
    const fare = BASE_FARE + RATE_PER_KM * d;
    const maxDist = 12;
    const maxFare = 30;

    // --- LEFT: City Road + Taxi + Fare Meter ---
    const roadTop = h * 0.64;
    const roadH = h * 0.2;
    const roadPadL = 22;
    const roadPadR = 26;
    const roadSpan = splitX - roadPadL - roadPadR;

    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, roadTop);
    sky.addColorStop(0, "#fef9c3");
    sky.addColorStop(1, "#eff6ff");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, splitX - 1, roadTop);

    // Simple city skyline silhouettes
    ctx.fillStyle = "#cbd5e1";
    const buildings = [
      { x: 0.04, w: 0.11, h: 0.34 },
      { x: 0.17, w: 0.09, h: 0.22 },
      { x: 0.29, w: 0.13, h: 0.42 },
      { x: 0.46, w: 0.11, h: 0.28 },
      { x: 0.61, w: 0.13, h: 0.38 },
      { x: 0.78, w: 0.12, h: 0.25 },
    ];
    buildings.forEach((b) => {
      const bx = b.x * (splitX - 1);
      const bw = b.w * (splitX - 1);
      const bh = b.h * roadTop;
      ctx.fillRect(bx, roadTop - bh, bw, bh);
    });

    // Fare meter display card at top-left
    const meterW = Math.min(compact ? 148 : 196, splitX - 28);
    const meterX = (splitX - meterW) / 2;
    const meterY = 18;
    ctx.save();
    ctx.fillStyle = "#0f172a";
    roundRect(ctx, meterX, meterY, meterW, compact ? 54 : 64, 12);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#94a3b8";
    ctx.font = `700 ${compact ? 9 : 10}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText("TAXI METER", meterX + 12, meterY + 18);

    ctx.fillStyle = "#facc15";
    ctx.font = `800 ${compact ? 20 : 25}px system-ui, sans-serif`;
    ctx.textAlign = "right";
    ctx.fillText(`$${fare.toFixed(0)}`, meterX + meterW - 12, meterY + (compact ? 42 : 48));

    ctx.fillStyle = "#e2e8f0";
    ctx.font = `600 ${compact ? 10 : 11}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(`$${BASE_FARE} + $${RATE_PER_KM} × ${d.toFixed(1)} km`, meterX + 12, meterY + (compact ? 40 : 46));

    // Road & pavement
    ctx.fillStyle = "#334155";
    ctx.fillRect(0, roadTop, splitX - 1, roadH);
    ctx.fillStyle = "#f8fafc";
    for (let x = 14; x < splitX - 10; x += 30) {
      ctx.fillRect(x, roadTop + roadH * 0.5 - 1.5, 16, 3);
    }

    // Distance ticks along road bottom
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(0, roadTop + roadH, splitX - 1, h - (roadTop + roadH));

    ctx.fillStyle = "#334155";
    ctx.font = `600 ${compact ? 9 : 10}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    for (let km = 0; km <= maxDist; km += 3) {
      const kx = roadPadL + (km / maxDist) * roadSpan;
      ctx.fillRect(kx - 1, roadTop + roadH, 2, 7);
      ctx.fillText(`${km}km`, kx, roadTop + roadH + 20);
    }

    // Destination pin
    const destX = roadPadL + (targetDist / maxDist) * roadSpan;
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(destX, roadTop - 2);
    ctx.lineTo(destX, roadTop - 28);
    ctx.stroke();
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(destX, roadTop - 30, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(destX, roadTop - 30, 3, 0, Math.PI * 2);
    ctx.fill();

    // Taxi cab
    const taxiW = compact ? 48 : 62;
    const taxiH = compact ? 20 : 24;
    const taxiCenter = roadPadL + (d / maxDist) * roadSpan;
    const tx = Math.max(4, Math.min(splitX - taxiW - 4, taxiCenter - taxiW / 2));
    const ty = roadTop + roadH * 0.14;

    ctx.fillStyle = "#facc15";
    roundRect(ctx, tx, ty, taxiW, taxiH, 6);
    ctx.fill();
    ctx.fillStyle = "#eab308";
    ctx.beginPath();
    ctx.moveTo(tx + taxiW * 0.2, ty + 1);
    ctx.lineTo(tx + taxiW * 0.3, ty - taxiH * 0.56);
    ctx.lineTo(tx + taxiW * 0.72, ty - taxiH * 0.56);
    ctx.lineTo(tx + taxiW * 0.84, ty + 1);
    ctx.closePath();
    ctx.fill();

    // Roof TAXI sign
    ctx.fillStyle = "#0f172a";
    roundRect(ctx, tx + taxiW * 0.4, ty - taxiH * 0.82, taxiW * 0.22, 6, 2);
    ctx.fill();

    // Windows
    ctx.fillStyle = "#bae6fd";
    ctx.fillRect(tx + taxiW * 0.31, ty - taxiH * 0.44, taxiW * 0.18, taxiH * 0.4);
    ctx.fillRect(tx + taxiW * 0.53, ty - taxiH * 0.44, taxiW * 0.19, taxiH * 0.4);

    // Checker stripe
    ctx.fillStyle = "#0f172a";
    for (let i = 0; i < 6; i += 2) {
      ctx.fillRect(tx + 8 + i * ((taxiW - 16) / 6), ty + taxiH * 0.55, (taxiW - 16) / 6, 4);
    }

    // Wheels
    [tx + taxiW * 0.24, tx + taxiW * 0.76].forEach((wx) => {
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(wx, ty + taxiH - 1, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.arc(wx, ty + taxiH - 1, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    // --- RIGHT: Straight-line Fare Graph ---
    const gLeft = splitX + (compact ? 30 : 46);
    const gRight = w - 18;
    const gTop = 48;
    const gBottom = h - 46;
    const gW = gRight - gLeft;
    const gH = gBottom - gTop;

    ctx.fillStyle = "#1e293b";
    ctx.font = `700 ${compact ? 11 : 13}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(compact ? "y = 2x + 3" : "Fare = $2 × km + $3", gLeft - (compact ? 8 : 0), 26);

    // Grid
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    for (let p = 5; p <= 30; p += 5) {
      const gy = gBottom - (p / maxFare) * gH;
      ctx.beginPath();
      ctx.moveTo(gLeft, gy);
      ctx.lineTo(gRight, gy);
      ctx.stroke();
      ctx.fillStyle = "#64748b";
      ctx.font = `600 ${compact ? 9 : 10}px system-ui, sans-serif`;
      ctx.textAlign = "right";
      ctx.fillText(`$${p}`, gLeft - 5, gy + 3);
    }

    // Axes
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gLeft, gTop);
    ctx.lineTo(gLeft, gBottom);
    ctx.lineTo(gRight, gBottom);
    ctx.stroke();

    // Base fare highlight ($3 y-intercept)
    const y0 = gBottom - (BASE_FARE / maxFare) * gH;
    const yEnd = gBottom - ((BASE_FARE + RATE_PER_KM * maxDist) / maxFare) * gH;

    // Base fare horizontal reference
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(gLeft, y0);
    ctx.lineTo(gRight, y0);
    ctx.stroke();
    ctx.setLineDash([]);

    // Main line
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gLeft, y0);
    ctx.lineTo(gRight, yEnd);
    ctx.stroke();

    // Guide lines to current dot
    const dotX = gLeft + (d / maxDist) * gW;
    const dotY = gBottom - (fare / maxFare) * gH;
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(dotX, dotY);
    ctx.lineTo(dotX, gBottom);
    ctx.moveTo(gLeft, dotY);
    ctx.lineTo(dotX, dotY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Starting intercept dot
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(gLeft, y0, 5, 0, Math.PI * 2);
    ctx.fill();

    // Active dot
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(dotX, dotY, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Label dot
    ctx.fillStyle = "#1e293b";
    ctx.font = `700 ${compact ? 10 : 11}px system-ui, sans-serif`;
    ctx.textAlign = dotX > gRight - 55 ? "right" : "left";
    ctx.fillText(`(${d.toFixed(0)} km, $${fare.toFixed(0)})`, dotX + (dotX > gRight - 55 ? -9 : 9), dotY - 9);

    ctx.fillStyle = "#475569";
    ctx.font = `600 ${compact ? 10 : 11}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("Distance (0 → 12 km)", gLeft + gW / 2, h - 18);

    return `Fare = $3 + $2×${targetDist} = $${BASE_FARE + RATE_PER_KM * targetDist}`;
  }

  // =========================================================
  // 4. QUADRATIC FUNCTION: Thrown ball (parabolic arc)
  // =========================================================
  const BALL_V0 = 24;
  const GRAVITY = 9.8;

  function ballPhysics(angleDeg) {
    const rad = (angleDeg * Math.PI) / 180;
    const vx = BALL_V0 * Math.cos(rad);
    const vy = BALL_V0 * Math.sin(rad);
    const totalTime = (2 * vy) / GRAVITY;
    const range = vx * totalTime;
    const peak = (vy * vy) / (2 * GRAVITY);
    return { vx, vy, totalTime, range, peak };
  }

  function drawQuadratic(ctx, w, h, state, angleDeg) {
    const compact = w < 520;
    const phys = ballPhysics(angleDeg);

    // Full-width scenic field for the parabolic arc
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.78);
    skyGrad.addColorStop(0, "#dbeafe");
    skyGrad.addColorStop(1, "#f8fafc");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    const padL = compact ? 38 : 54;
    const padR = 26;
    const groundY = h - 42;
    const topPad = 42;
    const maxRangeM = 64;
    const maxHeightM = 30;
    const plotW = w - padL - padR;
    const plotH = groundY - topPad;

    const toX = (m) => padL + (m / maxRangeM) * plotW;
    const toY = (m) => groundY - (m / maxHeightM) * plotH;

    // Height grid lines
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    for (let hm = 10; hm <= 30; hm += 10) {
      const gy = toY(hm);
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(w - padR, gy);
      ctx.stroke();
      ctx.fillStyle = "#64748b";
      ctx.font = `600 ${compact ? 9 : 10}px system-ui, sans-serif`;
      ctx.textAlign = "right";
      ctx.fillText(`${hm}m`, padL - 6, gy + 3);
    }

    // Grass field
    ctx.fillStyle = "#4ade80";
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.fillStyle = "#16a34a";
    ctx.fillRect(0, groundY, w, 4);

    // Distance markers
    ctx.fillStyle = "#14532d";
    ctx.font = `600 ${compact ? 9 : 10}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    for (let dm = 0; dm <= 60; dm += 10) {
      const gx = toX(dm);
      ctx.fillRect(gx - 0.5, groundY, 1.5, 6);
      ctx.fillText(`${dm}m`, gx, groundY + 19);
    }

    // Subtle 45° reference marker on the ground
    const optRange = (BALL_V0 * BALL_V0) / GRAVITY;
    ctx.strokeStyle = "rgba(21, 128, 61, 0.35)";
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(toX(optRange), groundY - 12);
    ctx.lineTo(toX(optRange), groundY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Full dashed parabola arc preview
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = "rgba(37, 99, 235, 0.45)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const t = (phys.totalTime * i) / steps;
      const mx = phys.vx * t;
      const my = phys.vy * t - 0.5 * GRAVITY * t * t;
      if (i === 0) ctx.moveTo(toX(mx), toY(my));
      else ctx.lineTo(toX(mx), toY(my));
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Current ball position
    const tCur = Math.min(phys.totalTime, state.t);
    const curX_m = phys.vx * tCur;
    const curY_m = Math.max(0, phys.vy * tCur - 0.5 * GRAVITY * tCur * tCur);

    // Solid traveled path
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 3;
    ctx.beginPath();
    const trailSteps = 32;
    for (let i = 0; i <= trailSteps; i++) {
      const t = (tCur * i) / trailSteps;
      const mx = phys.vx * t;
      const my = phys.vy * t - 0.5 * GRAVITY * t * t;
      if (i === 0) ctx.moveTo(toX(mx), toY(my));
      else ctx.lineTo(toX(mx), toY(my));
    }
    ctx.stroke();

    // Peak vertex marker
    const peakX = toX(phys.range / 2);
    const peakY = toY(phys.peak);
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(peakX, peakY);
    ctx.lineTo(peakX, groundY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(peakX, peakY, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#92400e";
    ctx.font = `700 ${compact ? 10 : 11}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(`Peak ${phys.peak.toFixed(1)} m`, peakX, Math.max(18, peakY - 10));

    // Landing flag
    const landX = toX(phys.range);
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(landX, groundY);
    ctx.lineTo(landX, groundY - 26);
    ctx.stroke();
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.moveTo(landX, groundY - 26);
    ctx.lineTo(landX + 16, groundY - 21);
    ctx.lineTo(landX, groundY - 15);
    ctx.closePath();
    ctx.fill();
    ctx.font = `700 ${compact ? 10 : 11}px system-ui, sans-serif`;
    ctx.textAlign = landX > w - 76 ? "right" : "left";
    ctx.fillText(`${phys.range.toFixed(1)} m`, landX + (landX > w - 76 ? -4 : 6), groundY - 30);

    // Stick-figure thrower at x=0
    const px = toX(0) - 8;
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(px, groundY - 34, 6, 0, Math.PI * 2);
    ctx.moveTo(px, groundY - 28);
    ctx.lineTo(px, groundY - 13);
    ctx.moveTo(px, groundY - 13);
    ctx.lineTo(px - 6, groundY);
    ctx.moveTo(px, groundY - 13);
    ctx.lineTo(px + 6, groundY);
    const rad = (angleDeg * Math.PI) / 180;
    ctx.moveTo(px, groundY - 24);
    ctx.lineTo(px + Math.cos(rad) * 14, groundY - 24 - Math.sin(rad) * 14);
    ctx.stroke();

    // Ground shadow
    const ballPx = toX(curX_m);
    const ballPy = toY(curY_m);
    const shadowScale = Math.max(0.35, 1 - curY_m / 36);
    ctx.fillStyle = "rgba(15, 23, 42, 0.25)";
    ctx.beginPath();
    ctx.ellipse(ballPx, groundY + 2, 10 * shadowScale, 3.2 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Thrown ball
    const ballGrad = ctx.createRadialGradient(ballPx - 3, ballPy - 3, 2, ballPx, ballPy, 9);
    ballGrad.addColorStop(0, "#fb923c");
    ballGrad.addColorStop(1, "#ea580c");
    ctx.fillStyle = ballGrad;
    ctx.beginPath();
    ctx.arc(ballPx, ballPy, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7c2d12";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Title tag
    ctx.fillStyle = "#1e293b";
    ctx.font = `700 ${compact ? 11 : 13}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(`Launch angle: ${angleDeg}°`, padL, 24);

    return `Peak: ${phys.peak.toFixed(1)} m · Distance: ${phys.range.toFixed(1)} m`;
  }

  // =========================================================
  // 5. EXPONENTIAL FUNCTION: Bacteria doubling (N = 2^t)
  // =========================================================
  // Deterministic spiral positions so 1..64 bacteria sit cleanly inside the petri dish.
  const BACTERIA_SLOTS = [];
  for (let i = 0; i < 64; i++) {
    const golden = i * 2.399963229728653;
    const rad = i === 0 ? 0 : Math.sqrt(i / 64) * 0.84;
    BACTERIA_SLOTS.push({
      rx: Math.cos(golden) * rad,
      ry: Math.sin(golden) * rad,
      phase: i * 1.17,
      hue: i % 3 === 0 ? "#10b981" : i % 3 === 1 ? "#059669" : "#34d399",
    });
  }

  function drawExponential(ctx, w, h, state, hours) {
    const compact = w < 520;
    const splitX = drawSplitFrame(ctx, w, h, compact ? 0.46 : 0.46);

    const hInt = Math.round(hours);
    const count = Math.pow(2, hInt);

    // --- LEFT: Petri Dish ---
    const dishR = Math.min(compact ? 68 : 104, splitX * 0.39, h * 0.36);
    const dishX = splitX * 0.5;
    const dishY = h * 0.48;

    // Dish shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.08)";
    ctx.beginPath();
    ctx.arc(dishX, dishY + 6, dishR + 8, 0, Math.PI * 2);
    ctx.fill();

    // Outer glass rim
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.arc(dishX, dishY, dishR + 7, 0, Math.PI * 2);
    ctx.fill();

    // Agar medium
    const agar = ctx.createRadialGradient(dishX - dishR * 0.25, dishY - dishR * 0.25, 10, dishX, dishY, dishR);
    agar.addColorStop(0, "#ecfdf5");
    agar.addColorStop(1, "#d1fae5");
    ctx.fillStyle = agar;
    ctx.beginPath();
    ctx.arc(dishX, dishY, dishR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(dishX, dishY, dishR, 0, Math.PI * 2);
    ctx.stroke();

    // Smooth pop-in scale when slider changes
    const pulse = Math.min(1, state.pulse);
    const cellR = count <= 4 ? 10 : count <= 16 ? 8 : count <= 32 ? 6.5 : 5.2;

    for (let i = 0; i < count; i++) {
      const slot = BACTERIA_SLOTS[i];
      const wobbleX = Math.sin(state.elapsed * 2.2 + slot.phase) * 2.1;
      const wobbleY = Math.cos(state.elapsed * 1.9 + slot.phase) * 2.1;
      const isNew = i >= count / 2 && hInt > 0;
      const s = isNew ? 0.3 + 0.7 * pulse : 1;

      const bx = dishX + slot.rx * dishR * 0.92 + wobbleX;
      const by = dishY + slot.ry * dishR * 0.92 + wobbleY;

      ctx.fillStyle = slot.hue;
      ctx.beginPath();
      ctx.arc(bx, by, cellR * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#065f46";
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Tiny inner nucleus dot
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.beginPath();
      ctx.arc(bx - cellR * 0.25 * s, by - cellR * 0.25 * s, Math.max(1.2, cellR * 0.25 * s), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#065f46";
    ctx.font = `700 ${compact ? 11 : 13}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(`Hour ${hInt}: ${count} ${count === 1 ? "cell" : "cells"}`, dishX, Math.min(h - 16, dishY + dishR + 28));

    // --- RIGHT: Exponential J-curve (y = 2^t) ---
    const gLeft = splitX + (compact ? 30 : 46);
    const gRight = w - 18;
    const gTop = 48;
    const gBottom = h - 46;
    const gW = gRight - gLeft;
    const gH = gBottom - gTop;

    ctx.fillStyle = "#1e293b";
    ctx.font = `700 ${compact ? 11 : 13}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(compact ? "Population = 2ᵗ" : "Bacteria = 2^hours", gLeft - (compact ? 10 : 0), 26);

    const maxHours = 6;
    const maxPop = 64;

    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    [16, 32, 48, 64].forEach((val) => {
      const gy = gBottom - (val / maxPop) * gH;
      ctx.beginPath();
      ctx.moveTo(gLeft, gy);
      ctx.lineTo(gRight, gy);
      ctx.stroke();
      ctx.fillStyle = "#64748b";
      ctx.font = `600 ${compact ? 9 : 10}px system-ui, sans-serif`;
      ctx.textAlign = "right";
      ctx.fillText(`${val}`, gLeft - 5, gy + 3);
    });

    // Axes
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gLeft, gTop);
    ctx.lineTo(gLeft, gBottom);
    ctx.lineTo(gRight, gBottom);
    ctx.stroke();

    // Subtle faint full J-curve
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(16, 185, 129, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const t = (maxHours * i) / 48;
      const gx = gLeft + (t / maxHours) * gW;
      const gy = gBottom - (Math.pow(2, t) / maxPop) * gH;
      if (i === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Active shaded area & curve up to current hour
    ctx.fillStyle = "rgba(16, 185, 129, 0.16)";
    ctx.beginPath();
    ctx.moveTo(gLeft, gBottom);
    for (let i = 0; i <= 32; i++) {
      const t = (hInt * i) / 32;
      const gx = gLeft + (t / maxHours) * gW;
      const gy = gBottom - (Math.pow(2, t) / maxPop) * gH;
      ctx.lineTo(gx, gy);
    }
    ctx.lineTo(gLeft + (hInt / maxHours) * gW, gBottom);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#059669";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 32; i++) {
      const t = (hInt * i) / 32;
      const gx = gLeft + (t / maxHours) * gW;
      const gy = gBottom - (Math.pow(2, t) / maxPop) * gH;
      if (i === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    }
    ctx.stroke();

    // Hour dots
    for (let hr = 0; hr <= maxHours; hr++) {
      const gx = gLeft + (hr / maxHours) * gW;
      const gy = gBottom - (Math.pow(2, hr) / maxPop) * gH;
      ctx.fillStyle = hr <= hInt ? "#059669" : "#cbd5e1";
      ctx.beginPath();
      ctx.arc(gx, gy, hr === hInt ? 6.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      if (hr === hInt) {
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#064e3b";
        ctx.font = `700 ${compact ? 10 : 11}px system-ui, sans-serif`;
        ctx.textAlign = hr >= 5 ? "right" : "left";
        ctx.fillText(`${count}`, gx + (hr >= 5 ? -9 : 9), Math.max(gTop + 10, gy - 8));
      }
      ctx.fillStyle = "#475569";
      ctx.font = `600 ${compact ? 9 : 10}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(`${hr}h`, gx, gBottom + 15);
    }

    ctx.fillStyle = "#475569";
    ctx.font = `600 ${compact ? 10 : 11}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("Hours (doubles every hour)", gLeft + gW / 2, h - 10);

    return `2^${hInt} = ${count} bacteria`;
  }

  // =========================================================
  // 6. SINE FUNCTION: Ferris wheel projecting a sine wave
  // =========================================================
  const CABIN_COLORS = ["#60a5fa", "#34d399", "#fbbf24", "#a78bfa", "#38bdf8", "#f472b6", "#fb923c"];

  function drawSine(ctx, w, h, state, speedMult) {
    const compact = w < 520;
    const splitX = drawSplitFrame(ctx, w, h, compact ? 0.42 : 0.4);

    const cy = h * 0.48;
    const radius = Math.min(compact ? 56 : 86, splitX * 0.34, h * 0.33);
    const cx = splitX * 0.5;
    const groundY = Math.min(h - 22, cy + radius + 28);

    // Soft sky behind wheel
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, "#ede9fe");
    sky.addColorStop(1, "#f8fafc");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, splitX - 1, groundY);

    // Ground strip
    ctx.fillStyle = "#86efac";
    ctx.fillRect(0, groundY, splitX - 1, h - groundY);

    // A-frame support legs
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - radius * 0.55, groundY);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + radius * 0.55, groundY);
    ctx.stroke();

    // Outer wheel rims
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    // Spokes + 8 gondolas
    const cabins = 8;
    let trackedX = cx;
    let trackedY = cy;

    for (let i = 0; i < cabins; i++) {
      const a = state.angle + (i * Math.PI * 2) / cabins;
      const gx = cx + Math.cos(a) * radius;
      const gy = cy + Math.sin(a) * radius;
      const isTracked = i === 0;

      ctx.strokeStyle = isTracked ? "#dc2626" : "#64748b";
      ctx.lineWidth = isTracked ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(gx, gy);
      ctx.stroke();

      // Upright hanging gondola
      ctx.fillStyle = isTracked ? "#dc2626" : CABIN_COLORS[i % CABIN_COLORS.length];
      roundRect(ctx, gx - 8, gy - 4, 16, 13, 4);
      ctx.fill();
      ctx.strokeStyle = isTracked ? "#7f1d1d" : "rgba(15,23,42,0.25)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      if (isTracked) {
        trackedX = gx;
        trackedY = gy;
      }
    }

    // Center hub
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();

    // --- RIGHT: Live Scrolling Sine Wave ---
    const gLeft = splitX + 18;
    const gRight = w - 18;
    const gW = gRight - gLeft;

    ctx.fillStyle = "#1e293b";
    ctx.font = `700 ${compact ? 11 : 13}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(compact ? "Cabin Height Wave" : "Red Cabin Height vs. Time", gLeft, 26);

    // Midline (center height of wheel)
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(gLeft, cy);
    ctx.lineTo(gRight, cy);
    ctx.stroke();

    // Top / bottom amplitude guides
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.moveTo(gLeft, cy - radius);
    ctx.lineTo(gRight, cy - radius);
    ctx.moveTo(gLeft, cy + radius);
    ctx.lineTo(gRight, cy + radius);
    ctx.stroke();
    ctx.setLineDash([]);

    // Wave trace from history buffer
    if (state.history.length > 1) {
      ctx.strokeStyle = "#2563eb";
      ctx.lineWidth = 3;
      ctx.lineJoin = "round";
      ctx.beginPath();
      const maxPts = state.maxHistory;
      for (let i = 0; i < state.history.length; i++) {
        const px = gLeft + (i / maxPts) * gW;
        const py = cy - state.history[i] * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Horizontal projection dashed line from tracked red gondola to wave start
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(trackedX, trackedY);
    ctx.lineTo(gLeft, trackedY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Dot at leading edge of wave
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(gLeft, trackedY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Amplitude labels
    ctx.fillStyle = "#64748b";
    ctx.font = `600 ${compact ? 9 : 10}px system-ui, sans-serif`;
    ctx.textAlign = "right";
    ctx.fillText("Top (+1)", gRight, cy - radius - 5);
    ctx.fillText("Mid (0)", gRight, cy - 5);
    ctx.fillText("Bottom (-1)", gRight, cy + radius + 13);

    const normHeight = -Math.sin(state.angle);
    const heightPct = Math.round(((normHeight + 1) / 2) * 100);
    return `Height: ${heightPct}% · Speed: ${speedMult}×`;
  }

  // =========================================================
  // Registry exported to static/app.js
  // =========================================================
  window.MathAliveAnimations = {
    derivative: {
      needsReplay: false,
      createState: () => ({ elapsed: 0, roadOffset: 0, wheelAngle: 0 }),
      step(state, dt, val) {
        state.elapsed += dt;
        const pxPerSec = val * 3.1;
        state.roadOffset += pxPerSec * dt;
        state.wheelAngle += (pxPerSec / 13) * dt;
      },
      draw: drawDerivative,
    },
    integral: {
      needsReplay: true,
      createState: () => ({ elapsed: 0, fillTime: 0, volume: 0, pauseTimer: 0 }),
      onSliderChange() {
        // Keep current volume and update fill speed live.
      },
      step(state, dt, flowRate) {
        state.elapsed += dt;
        if (state.volume < TANK_CAPACITY) {
          state.fillTime += dt;
          state.volume = Math.min(TANK_CAPACITY, state.volume + flowRate * dt);
        } else {
          state.pauseTimer += dt;
          if (state.pauseTimer > 2.2) {
            state.volume = 0;
            state.fillTime = 0;
            state.pauseTimer = 0;
          }
        }
      },
      draw: drawIntegral,
    },
    linear: {
      needsReplay: false,
      createState: () => ({ displayDist: 4 }),
      step(state, dt, targetDist) {
        const diff = targetDist - state.displayDist;
        state.displayDist += diff * Math.min(1, dt * 8);
        if (Math.abs(diff) < 0.01) state.displayDist = targetDist;
      },
      draw: drawLinear,
    },
    quadratic: {
      needsReplay: true,
      createState: () => ({ t: 0, pause: 0 }),
      onSliderChange(state) {
        state.t = 0;
        state.pause = 0;
      },
      step(state, dt, angleDeg) {
        const phys = ballPhysics(angleDeg);
        if (state.t < phys.totalTime) {
          state.t = Math.min(phys.totalTime, state.t + dt * 1.45);
        } else {
          state.pause += dt;
          if (state.pause > 1.2) {
            state.t = 0;
            state.pause = 0;
          }
        }
      },
      draw: drawQuadratic,
    },
    exponential: {
      needsReplay: false,
      createState: () => ({ elapsed: 0, pulse: 1, lastHours: 2 }),
      onSliderChange(state, hours) {
        if (Math.round(hours) !== state.lastHours) {
          state.lastHours = Math.round(hours);
          state.pulse = 0;
        }
      },
      step(state, dt, hours) {
        state.elapsed += dt;
        const hInt = Math.round(hours);
        if (hInt !== state.lastHours) {
          state.lastHours = hInt;
          state.pulse = 0;
        }
        state.pulse = Math.min(1, state.pulse + dt * 3.2);
      },
      draw: drawExponential,
    },
    sine: {
      needsReplay: false,
      createState: () => ({ angle: 0, sampleTimer: 0, history: [0], maxHistory: 180 }),
      step(state, dt, speedMult) {
        state.angle -= dt * 1.15 * speedMult;
        state.sampleTimer += dt;
        const stepEvery = 0.028;
        while (state.sampleTimer >= stepEvery) {
          state.sampleTimer -= stepEvery;
          state.history.unshift(-Math.sin(state.angle));
          if (state.history.length > state.maxHistory) {
            state.history.pop();
          }
        }
      },
      draw: drawSine,
    },
  };
})();
