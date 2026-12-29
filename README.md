# MathAlive

MathAlive is a lightweight, offline-first web app that helps students understand math by pairing simple explanations with real-life examples and live interactive animations.

## Setup

### Prerequisites
- Python 3.10+
- [Ollama](https://ollama.com/) installed locally (optional — the app gracefully falls back to keyword matching if Ollama isn't running)

### Install & Run

1. Install Flask:
   ```bash
   pip install -r requirements.txt
   ```

2. Configure your Gemini API key in a local `.env` file (gitignored):
   ```env
   GEMINI_API_KEY=your_api_key_here
   ```
   The primary model is set in `GEMINI_MODEL` (`gemini-3-flash-preview`) at the top of `app.py`, with `gemini-3.5-flash-lite` as a backup Gemini model.

3. Start the app:
   ```bash
   python app.py
   ```

4. Open `http://127.0.0.1:5000` in your browser.

No internet connection is required once Flask and (optionally) your Ollama model are installed — there are zero CDN links, online fonts, or external APIs.

## File Structure

```text
eduHack/
├── app.py                  # Flask server, Ollama API call, JSON validation & keyword fallback
├── requirements.txt        # Minimal dependency (flask)
├── README.md               # Project overview and setup steps
├── templates/
│   └── index.html          # Single responsive page
└── static/
    ├── style.css           # Clean, mobile-friendly styles (system fonts only)
    ├── animations.js       # 6 hand-written HTML5 Canvas animations
    └── app.js              # Form handling, example chips, slider & render loop
```

## Problem

Many students memorize math formulas like derivatives, integrals, or sine functions without ever seeing what they actually represent in the physical world. Static textbook diagrams fail to build intuition about how changing one variable (like speed, launch angle, or flow rate) immediately transforms the outcome.

## Inspiration



## Solution

MathAlive lets a student type any math question in plain language — or click one of six example chips — and immediately generates:
- A short, plain-English explanation and key idea
- A matching real-life example
- A unique HTML5 Canvas animation generated in real time inside a strictly sandboxed iframe (`sandbox="allow-scripts"` with a tight CSP and built-in drawing helpers)
- An interactive slider to tweak a meaningful value live, plus **Replay** and **Regenerate** buttons
- A **"Try this"** prediction prompt encouraging students to guess what will happen before moving the slider

If live generation is unavailable or produces invalid code, MathAlive seamlessly falls back to built-in Canvas visuals so every question still animates.

## How it was built

- **Backend (`app.py`)**: Minimal Python + Flask server using only the standard library (`urllib.request`, `json`, `re`) to call Ollama's local `/api/chat` endpoint with `think: false`, low temperature (`0.2`), and strict JSON schema formatting (`{"animation", "explanation", "real_life_example"}`).
- **Graceful offline fallback**: If the default model (`qwen3.5:4b`) isn't pulled yet, MathAlive automatically queries Ollama's installed local models (preferring the largest general-purpose model, such as `llama3.2:latest`) and notes which model answered so any math question still gets a tailored explanation. If Ollama is unreachable or returns invalid JSON, the UI clearly notifies the user and falls back to keyword matching with prewritten explanations so all 6 animations keep working.
- **Frontend (`index.html`, `style.css`, `app.js`, `animations.js`)**: Pure HTML, CSS, JavaScript, and HTML5 Canvas with `devicePixelRatio` scaling for sharp graphics on desktop and phone screens.

## Challenges

- **Keeping the LLM fast and predictable**: Reasoning models like `qwen3.5:4b` can be slow or wrap answers in extra text, so we disabled thinking (`think: false`), lowered temperature to `0.2`, enforced a JSON schema via Ollama's `format` parameter, and added strict server-side validation.
- **Matching explanations to visuals**: Because the animations are fixed and hand-written rather than LLM-generated, the system prompt explicitly describes each scene so the model's real-life example matches what is actually animated on screen.
- **Reliable offline Canvas rendering**: Making 6 distinct physics/graph animations stay readable and uncluttered on both wide desktop screens and narrow mobile viewports required compact responsive layouts inside each Canvas renderer.

## Future plans

- Add more core math animations (probability/coin flips, logarithms, vectors, Pythagorean theorem, normal distribution).
- Let students toggle a step-by-step equation breakdown alongside each animation.
- Add an optional "check my prediction" reveal button under each **Try this** prompt.
- Support switching Ollama models from a small settings dropdown or environment variable.

## AI tools used

- Built with assistance from **Antigravity** (code scaffolding, Flask/Ollama integration, Canvas animations, and browser verification).
- Runtime local explanations powered by **Ollama** (default model: `qwen3.5:4b`).
