"""MathAlive - Flask backend generating real-time explanations and sandboxed Canvas animations."""

from __future__ import annotations

import json
import os
import re
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

from flask import Flask, jsonify, render_template, request


def _load_dotenv(path: Path) -> None:
    """Load simple KEY=VALUE pairs from a local .env file without extra dependencies."""
    if not path.is_file():
        return
    try:
        for raw_line in path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = val
    except OSError:
        pass


_load_dotenv(Path(__file__).resolve().parent / ".env")

# Gemini configuration (set GEMINI_API_KEY in .env or environment).
# Change GEMINI_MODEL to switch the primary model.
GEMINI_MODEL = "gemini-3-flash-preview"
GEMINI_FALLBACK_MODELS = ("gemini-3.5-flash-lite",)
GEMINI_TIMEOUT_SECONDS = 30

app = Flask(__name__)

# Featured clickable example chips shown on the homepage (and used only as offline fallback).
TOPICS: list[dict[str, Any]] = [
    {
        "id": "derivative",
        "title": "Derivative",
        "example_question": "What is a derivative in real life?",
        "keywords": ["derivative", "rate of change", "instantaneous", "speedometer", "velocity", "slope", "calculus"],
        "fallback_explanation": (
            "A derivative measures how fast something is changing at one exact moment. "
            "It turns a distance over time into your speed right now."
        ),
        "fallback_example": (
            "When you drive a car, the speedometer shows your derivative at that instant: "
            "how many kilometers your position changes per hour."
        ),
        "key_idea": "speed = d(distance) / dt",
        "try_this": "If you double the car's speed, what happens to the steepness of the distance line?",
        "slider": {"label": "Car speed", "min": 20, "max": 140, "step": 10, "value": 60, "unit": "km/h"},
    },
    {
        "id": "integral",
        "title": "Integral",
        "example_question": "How does an integral work in real life?",
        "keywords": ["integral", "integration", "area under", "accumulate", "water tank", "volume"],
        "fallback_explanation": (
            "An integral adds up tiny pieces over time to find the total amount. "
            "On a graph, it is the total shaded area under the curve."
        ),
        "fallback_example": (
            "As water pours from a faucet, the total volume inside the tank is the integral "
            "of the flow rate over time."
        ),
        "key_idea": "total = integral of rate dt",
        "try_this": "If you double the flow rate, what happens to the time needed to fill the tank?",
        "slider": {"label": "Flow rate", "min": 1, "max": 8, "step": 1, "value": 3, "unit": "L/s"},
    },
    {
        "id": "linear",
        "title": "Linear Function",
        "example_question": "Where do we use linear functions?",
        "keywords": ["linear", "straight line", "y-intercept", "mx+b", "taxi", "fare", "constant rate"],
        "fallback_explanation": (
            "A linear function changes by the exact same amount each step, making a straight line. "
            "It follows y = mx + b with a starting value b and steady rate m."
        ),
        "fallback_example": (
            "A taxi charges a $3 base fare plus $2 for every kilometer driven."
        ),
        "key_idea": "y = 2x + 3",
        "try_this": "If you double the trip distance from 4 km to 8 km, does the total fare exactly double?",
        "slider": {"label": "Trip distance", "min": 0, "max": 12, "step": 1, "value": 4, "unit": "km"},
    },
    {
        "id": "quadratic",
        "title": "Quadratic Function",
        "example_question": "What is a quadratic function in real life?",
        "keywords": ["quadratic", "parabola", "parabolic", "projectile", "thrown ball", "squared", "x^2"],
        "fallback_explanation": (
            "A quadratic function includes a squared term that bends its graph into a smooth arch "
            "called a parabola."
        ),
        "fallback_example": (
            "A thrown ball rises, slows at its peak, and curves symmetrically back down under gravity."
        ),
        "key_idea": "y = ax^2 + bx + c",
        "try_this": "Which launch angle sends the ball farthest — 25°, 45°, or 70°?",
        "slider": {"label": "Launch angle", "min": 15, "max": 75, "step": 5, "value": 30, "unit": "°"},
    },
    {
        "id": "exponential",
        "title": "Exponential Function",
        "example_question": "What does exponential growth look like?",
        "keywords": ["exponential", "exponent", "doubling", "bacteria", "compound interest", "growth", "half-life"],
        "fallback_explanation": (
            "Exponential growth multiplies by the same factor every step instead of adding a fixed amount. "
            "It starts slow, then rises sharply."
        ),
        "fallback_example": (
            "Bacteria in a dish double every hour: 1, 2, 4, 8, 16, 32, 64."
        ),
        "key_idea": "y = 2^t",
        "try_this": "If there are 8 bacteria after 3 hours, how many will there be after 6 hours?",
        "slider": {"label": "Hours elapsed", "min": 0, "max": 6, "step": 1, "value": 2, "unit": "hrs"},
    },
    {
        "id": "sine",
        "title": "Sine Function",
        "example_question": "What is a sine wave in real life?",
        "keywords": ["sine", "sin", "wave", "ferris", "periodic", "trigonometry", "frequency", "oscillate"],
        "fallback_explanation": (
            "A sine function models smooth, repeating up-and-down motion around a center line."
        ),
        "fallback_example": (
            "A passenger riding a Ferris wheel smoothly rises and falls in a repeating wave."
        ),
        "key_idea": "y = sin(t)",
        "try_this": "If you double the wheel's speed, does the wave get taller or more tightly packed?",
        "slider": {"label": "Wheel speed", "min": 0.5, "max": 3.0, "step": 0.25, "value": 1.0, "unit": "×"},
    },
]

TOPICS_BY_ID: dict[str, dict[str, Any]] = {t["id"]: t for t in TOPICS}

# Reject clearly disallowed tokens before sending generated code to the sandboxed iframe.
DISALLOWED_CODE_PATTERNS = re.compile(
    r"\b(fetch|XMLHttpRequest|WebSocket|EventSource|import\s*\(|localStorage|"
    r"sessionStorage|indexedDB|cookie|window\.parent|window\.top|document\.|"
    r"eval\s*\(|Function\s*\()\b",
    flags=re.IGNORECASE,
)


def build_realtime_prompt() -> str:
    return (
        "You are MathAlive. For any student question, create a clear explanation, real-life example, "
        "slider, and a LIVE animated HTML5 Canvas 2D function draw(ctx, w, h, t, value) unique to that question.\n\n"
        "Use these exact headers in order:\n"
        "===TITLE===\n"
        "2-4 word title\n"
        "===EXPLANATION===\n"
        "2 short plain-English sentences (no LaTeX or markdown).\n"
        "===EXAMPLE===\n"
        "2 short sentences matching your animated scene.\n"
        "===KEY_IDEA===\n"
        "One short plain-text formula.\n"
        "===TRY_THIS===\n"
        "One short prediction question before moving the slider.\n"
        "===SLIDER===\n"
        "Name|min|max|step|default|unit (one line with real numbers, e.g. Length|1|8|0.5|3|m)\n"
        "===CODE===\n"
        "ONLY one JavaScript function: function draw(ctx, w, h, t, value) { ... }\n\n"
        "Helpers already in scope (for axes & plot, gx,gy is the TOP-LEFT corner and gh goes DOWN to gy+gh):\n"
        "clear(color), roundRect(x,y,rw,rh,r,fill,stroke), circle(x,y,r,fill,stroke), "
        "line(x1,y1,x2,y2,color,width,dash), arrow(x1,y1,x2,y2,color,width,label), "
        "text(str,x,y,size,color,align,weight), axes(gx,gy,gw,gh,xLabel,yLabel), "
        "plot(fn,xMin,xMax,yMin,yMax,gx,gy,gw,gh,color,width), lerp(a,b,f), clamp(v,lo,hi), round(n,d).\n\n"
        "Rules for draw(ctx, w, h, t, value):\n"
        "- No markdown fences, no HTML, no fetch/document/window, no extra functions like update().\n"
        "- Draw the ACTUAL real-life objects from the student's question (e.g. growing coin stacks for money, "
        "swinging bob for a pendulum, moving wave for sound, bars for growth, shapes for geometry).\n"
        "- Must visibly animate over time using t (seconds) AND react clearly to value (slider).\n"
        "- Draw the real-life moving scene on the left (x from 0 to w*0.52) and a matching live graph/chart "
        "on the right (w*0.56 to w-20).\n"
        "- Return a short readout string matching the question (never hardcode unrelated units)."
    )


def strip_code_fences(text: str) -> str:
    cleaned = text.strip()
    match = re.match(r"^```(?:javascript|js|html)?\s*(.*?)\s*```$", cleaned, flags=re.DOTALL | re.IGNORECASE)
    return match.group(1).strip() if match else cleaned


def parse_slider_line(block: str) -> dict[str, Any]:
    lines = [ln.strip() for ln in block.splitlines() if "|" in ln]
    chosen = ""
    for ln in lines:
        low = ln.lower()
        if low.startswith("label|") or low.startswith("name|min|"):
            continue
        if re.search(r"\d", ln):
            chosen = ln
            break
    if not chosen and lines:
        chosen = lines[0]

    parts = [p.strip().replace("\n", " ") for p in chosen.split("|")]
    raw_label = parts[0] if len(parts) > 0 and parts[0] else "Value"
    if raw_label.lower() in ("label", "name"):
        raw_label = "Value"
    label = raw_label[:28]

    def to_float(idx: int, default: float) -> float:
        if idx >= len(parts):
            return default
        cleaned = re.sub(r"[^0-9.\-]", "", parts[idx])
        try:
            val = float(cleaned)
        except ValueError:
            return default
        return val if val == val else default

    s_min = to_float(1, 1.0)
    s_max = to_float(2, 10.0)
    if s_max <= s_min:
        s_max = s_min + 10.0
    s_step = abs(to_float(3, (s_max - s_min) / 10.0))
    if s_step <= 0:
        s_step = max(0.1, round((s_max - s_min) / 10.0, 2))
    s_val = to_float(4, (s_min + s_max) / 2.0)
    s_val = max(s_min, min(s_max, s_val))
    raw_unit = parts[5].split()[0] if len(parts) > 5 and parts[5].strip() else ""
    if raw_unit.lower() == "unit":
        raw_unit = ""
    unit = raw_unit[:10]

    def fmt(n: float) -> int | float:
        return int(n) if abs(n - round(n)) < 1e-9 else round(n, 3)

    return {
        "label": label,
        "min": fmt(s_min),
        "max": fmt(s_max),
        "step": fmt(s_step),
        "value": fmt(s_val),
        "unit": unit,
    }


def sanitize_animation_code(raw_code: str) -> str:
    code = strip_code_fences(raw_code).strip()
    if not code:
        raise ValueError("Missing generated animation code.")
    if len(code) > 12000:
        raise ValueError("Generated animation code was too large.")
    if DISALLOWED_CODE_PATTERNS.search(code):
        raise ValueError("Generated animation code contained a disallowed pattern.")

    # Ensure there is a draw function; if the model emitted only the body, wrap it.
    if not re.search(r"\bfunction\s+draw\s*\(", code):
        code = f"function draw(ctx, w, h, t, value) {{\n{code}\n}}"

    # Strip any trailing helper stub like `function update() { ... }` if emitted.
    code = re.sub(r"\n\s*function\s+update\s*\([^)]*\)\s*\{[\s\S]*$", "", code).strip()

    # Basic brace balance sanity check before sending to the sandbox.
    if code.count("{") != code.count("}") or code.count("(") != code.count(")"):
        raise ValueError("Generated animation code had unbalanced braces or parentheses.")

    return code


def parse_realtime_response(raw_text: str) -> dict[str, Any]:
    headers = ["TITLE", "EXPLANATION", "EXAMPLE", "KEY_IDEA", "TRY_THIS", "SLIDER", "CODE"]
    sections: dict[str, str] = {}
    pattern = re.compile(
        r"===\s*(" + "|".join(headers) + r")\s*===",
        flags=re.IGNORECASE,
    )
    matches = list(pattern.finditer(raw_text))
    if not matches:
        raise ValueError("AI output did not follow the expected section format.")

    for i, m in enumerate(matches):
        key = m.group(1).upper()
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(raw_text)
        sections[key] = raw_text[start:end].strip()

    explanation = sections.get("EXPLANATION", "").strip()
    example = sections.get("EXAMPLE", "").strip()
    if not explanation or not example:
        raise ValueError("Missing explanation or real-life example.")

    title = (sections.get("TITLE", "").splitlines()[0].strip() if sections.get("TITLE") else "Live Visual")[:48]
    key_idea = sections.get("KEY_IDEA", "").splitlines()[0].strip()[:80] if sections.get("KEY_IDEA") else ""
    try_this = (
        sections.get("TRY_THIS", "").strip()
        or "Before moving the slider, predict how the animation will change."
    )[:220]
    slider = parse_slider_line(sections.get("SLIDER", "Value|1|10|1|5|"))
    code = sanitize_animation_code(sections.get("CODE", ""))

    return {
        "title": title or "Live Visual",
        "explanation": explanation,
        "real_life_example": example,
        "key_idea": key_idea,
        "try_this": try_this,
        "slider": slider,
        "code": code,
    }


def _call_gemini_model(question: str, model_name: str, regenerate: bool = False) -> dict[str, Any]:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY is not configured.")

    user_msg = question
    if regenerate:
        user_msg += "\n(Create a fresh, different real-life analogy and visual layout.)"

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{model_name}:generateContent?key={api_key}"
    )
    gen_config: dict[str, Any] = {
        "temperature": 0.55 if regenerate else 0.3,
        "maxOutputTokens": 4096,
    }
    # Disable thinking on models that support it for faster, untruncated Canvas code.
    if "lite" not in model_name:
        gen_config["thinkingConfig"] = {"thinkingBudget": 0}

    payload = {
        "systemInstruction": {"parts": [{"text": build_realtime_prompt()}]},
        "contents": [{"role": "user", "parts": [{"text": user_msg}]}],
        "generationConfig": gen_config,
    }
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=GEMINI_TIMEOUT_SECONDS) as resp:
            raw_body = resp.read().decode("utf-8")
    except urllib.error.HTTPError as exc:
        detail = f"HTTP {exc.code}"
        try:
            err_body = json.loads(exc.read().decode("utf-8"))
            if isinstance(err_body, dict):
                err = err_body.get("error")
                if isinstance(err, dict) and err.get("message"):
                    detail = f"HTTP {exc.code}: {err['message']}"
        except Exception:  # noqa: BLE001
            pass
        raise RuntimeError(f"Gemini returned {detail}") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError("Could not reach Gemini API.") from exc
    except TimeoutError as exc:
        raise RuntimeError("Gemini API timed out.") from exc

    try:
        envelope = json.loads(raw_body)
        parts = envelope["candidates"][0]["content"]["parts"]
        content = "".join(str(p.get("text", "")) for p in parts)
    except (json.JSONDecodeError, KeyError, IndexError, TypeError) as exc:
        raise RuntimeError("Gemini returned an unexpected response format.") from exc

    return parse_realtime_response(content)


def call_llm(question: str, regenerate: bool = False) -> dict[str, Any]:
    """Generate explanation and live animation using Gemini models only."""
    models = [GEMINI_MODEL, *(m for m in GEMINI_FALLBACK_MODELS if m != GEMINI_MODEL)]
    last_err: Exception | None = None
    for model_name in models:
        try:
            return _call_gemini_model(question, model_name, regenerate=regenerate)
        except Exception as exc:  # noqa: BLE001 - try backup Gemini model
            last_err = exc
    raise last_err or RuntimeError("No Gemini model succeeded.")


def offline_fallback(question: str) -> dict[str, Any]:
    q = question.lower()
    best_topic: dict[str, Any] | None = None
    best_score = 0

    for topic in TOPICS:
        score = 0
        for kw in topic["keywords"]:
            if " " in kw:
                if kw in q:
                    score += 3
            elif re.search(rf"\b{re.escape(kw)}(s|es)?\b", q):
                score += 2
        if score > best_score:
            best_score = score
            best_topic = topic

    if best_topic is not None:
        return {
            "mode": "fallback",
            "animation_id": best_topic["id"],
            "title": best_topic["title"],
            "explanation": best_topic["fallback_explanation"],
            "real_life_example": best_topic["fallback_example"],
            "key_idea": best_topic["key_idea"],
            "try_this": best_topic["try_this"],
            "slider": best_topic["slider"],
            "code": "",
        }

    return {
        "mode": "fallback",
        "animation_id": "explorer",
        "title": "Math Explorer",
        "explanation": (
            "Live generation is temporarily unavailable, so you can explore how changing an input "
            "transforms an output on this interactive graph."
        ),
        "real_life_example": (
            "Many everyday relationships follow a steady rule like y = 2 + 2x. "
            "Move the slider to see how every change in x shifts y immediately."
        ),
        "key_idea": "y = 2 + 2x",
        "try_this": "If x increases by 3, how much does y increase?",
        "slider": {"label": "Input (x)", "min": 0, "max": 10, "step": 1, "value": 4, "unit": ""},
        "code": "",
        "explorer": {
            "mode": "linear",
            "title": "Math Explorer",
            "x_label": "Input (x)",
            "y_label": "Output (y)",
            "unit": "",
            "base": 2,
            "factor": 2,
            "slider_min": 0,
            "slider_max": 10,
        },
    }


def public_chip(topic: dict[str, Any]) -> dict[str, str]:
    return {
        "id": topic["id"],
        "title": topic["title"],
        "example_question": topic["example_question"],
    }


@app.route("/")
def index() -> str:
    return render_template("index.html", topics=[public_chip(t) for t in TOPICS])


@app.route("/api/ask", methods=["POST"])
def ask() -> Any:
    data = request.get_json(silent=True) or {}
    question = str(data.get("question", "")).strip()
    regenerate = bool(data.get("regenerate", False))

    if not question:
        return jsonify({"error": "Please type a math question first."}), 400
    if len(question) > 500:
        return jsonify({"error": "Please keep your question under 500 characters."}), 400

    warning = ""
    fallback_used = False

    try:
        generated = call_llm(question, regenerate=regenerate)
        return jsonify(
            {
                "question": question,
                "mode": "realtime",
                "title": generated["title"],
                "explanation": generated["explanation"],
                "real_life_example": generated["real_life_example"],
                "key_idea": generated["key_idea"],
                "try_this": generated["try_this"],
                "slider": generated["slider"],
                "code": generated["code"],
                "fallback_used": False,
                "warning": "",
            }
        )
    except Exception:  # noqa: BLE001 - graceful fallback when AI fails or emits invalid code
        fallback_used = True
        warning = "Live generation is unavailable right now, so a built-in visual is shown."
        fb = offline_fallback(question)
        return jsonify(
            {
                "question": question,
                "mode": "fallback",
                "animation_id": fb["animation_id"],
                "title": fb["title"],
                "explanation": fb["explanation"],
                "real_life_example": fb["real_life_example"],
                "key_idea": fb["key_idea"],
                "try_this": fb["try_this"],
                "slider": fb["slider"],
                "explorer": fb.get("explorer"),
                "code": "",
                "fallback_used": fallback_used,
                "warning": warning,
            }
        )


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
