"""Run once from the MathAlive folder (next to app.py):  python fix_animations.py
It changes app.py, static/app.js and templates/index.html, and saves .bak copies."""
import shutil
import sys
from pathlib import Path

APP, JS, HTML = Path("app.py"), Path("static/app.js"), Path("templates/index.html")

for p in (APP, JS, HTML):
    if not p.exists():
        sys.exit(f"{p} not found. Put this script next to app.py and run it there.")

extra = [p.name for p in Path("static").glob("*.js")
         if "Extends window.MathAliveAnimations" in p.read_text(encoding="utf-8")]
if len(extra) != 1:
    sys.exit(f"Expected one extra animations file in static/, found: {extra}")

texts = {p: p.read_text(encoding="utf-8") for p in (APP, JS, HTML)}
if '"explorer"' in texts[APP]:
    sys.exit("app.py already mentions the explorer. Nothing was changed.")


def swap(path, old, new):
    if texts[path].count(old) != 1:
        sys.exit(f"Could not find this exactly once in {path}:\n{old}\nNothing was changed.")
    texts[path] = texts[path].replace(old, new)


NEW_TOPICS = r'''def _topic(tid, title, question, scene, keywords, explain, example, try_this, slider):
    keys = ("label", "min", "max", "step", "value", "unit")
    return {
        "id": tid, "title": title, "example_question": question, "scene": scene,
        "keywords": keywords, "fallback_explanation": explain,
        "fallback_example": example, "try_this": try_this,
        "slider": dict(zip(keys, slider)),
    }


TOPICS += [
    _topic("pythagorean", "Pythagorean Theorem", "Where is the Pythagorean theorem used?",
           "a 13 m ladder leaning against a wall, forming a right triangle",
           ["pythagorean", "pythagoras", "hypotenuse", "right triangle", "ladder"],
           "In a right triangle, the squares of the two short sides add up to the square of the long side.",
           "A ladder, the wall and the ground form a right triangle.",
           "If the foot of the ladder moves away from the wall, what happens to its top?",
           ("Distance from wall", 1, 12, 0.5, 5, "m")),
    _topic("probability", "Probability", "How does probability work?",
           "a spinning prize wheel with equal slices, one of them winning",
           ["probability", "chance", "random", "odds", "likely"],
           "Probability measures how likely something is, from 0 to 1.",
           "On a wheel with 4 equal slices, the winning slice comes up about 1 time in 4.",
           "If you add more slices, what happens to your chance of winning?",
           ("Number of slices", 2, 10, 1, 4, "slices")),
    _topic("fractions", "Fractions and Percents", "What are fractions in real life?",
           "a pizza cut into 8 slices, shown as a fraction, decimal and percent",
           ["fraction", "percent", "percentage", "decimal", "ratio", "pizza"],
           "A fraction shows part of a whole. It can also be written as a decimal or a percent.",
           "Eating 2 of 8 pizza slices means you ate 1/4, or 25%.",
           "What percent is 6 slices out of 8?",
           ("Slices taken", 0, 8, 1, 3, "slices")),
    _topic("logarithm", "Logarithm", "What is a logarithm in real life?",
           "a building shaking in an earthquake, where each magnitude step is 10 times bigger shaking",
           ["logarithm", "log", "richter", "earthquake", "decibel"],
           "A logarithm asks how many times you multiply a base to reach a number.",
           "On the earthquake scale, each step up means waves 10 times bigger.",
           "How much bigger are the waves at magnitude 4 than at magnitude 2?",
           ("Magnitude", 1, 6, 1, 3, "M")),
    _topic("prime", "Prime Numbers", "What is a prime number?",
           "square tiles arranged into rectangles",
           ["prime", "composite", "factor", "divisor"],
           "A prime number has exactly two factors: 1 and itself.",
           "7 tiles only make a single row, but 12 tiles can make a 3 by 4 rectangle.",
           "Can 13 tiles make a rectangle with more than one row?",
           ("Number of tiles", 2, 36, 1, 12, "tiles")),
    _topic("vectors", "Vectors", "Where are vectors used in real life?",
           "a boat heading east while the wind pushes it at an angle",
           ["vector", "resultant", "wind", "boat", "magnitude and direction"],
           "A vector has a size and a direction. Adding vectors combines their effects.",
           "A boat's real path comes from its own speed plus the push of the wind.",
           "At which wind angle will the boat go fastest?",
           ("Wind angle", 0, 180, 15, 90, "°")),
]

TOPICS_BY_ID: dict[str, dict[str, Any]] = {t["id"]: t for t in TOPICS}'''

HELPERS = r'''def clean_explorer(raw: Any) -> dict[str, Any]:
    raw = raw if isinstance(raw, dict) else {}

    def num(key: str, default: float, low: float, high: float) -> float:
        try:
            value = float(raw.get(key, default))
        except (TypeError, ValueError):
            return default
        return max(low, min(high, value)) if value == value else default

    mode = str(raw.get("mode", "linear"))
    if mode not in ("linear", "power", "inverse", "wave", "percent"):
        mode = "linear"
    low = round(num("slider_min", 0, 0, 99))
    high = round(num("slider_max", 10, low + 1, 10 if mode == "power" else 100))
    high = max(high, low + 1)
    return {
        "mode": mode,
        "title": str(raw.get("title") or "Math explorer")[:40],
        "x_label": str(raw.get("x_label") or "Input")[:20],
        "y_label": str(raw.get("y_label") or "Output")[:20],
        "unit": str(raw.get("unit") or "")[:8],
        "base": num("base", 2, -1000, 1000),
        "factor": num("factor", 2, -1000, 1000),
        "slider_min": low,
        "slider_max": high,
    }


def explorer_meta(result: dict[str, Any]) -> dict[str, Any]:
    spec = result["explorer"]
    low, high = spec["slider_min"], spec["slider_max"]
    return {
        "id": "explorer",
        "title": spec["title"],
        "example_question": "",
        "try_this": result.get("think_question") or "Predict what happens when you move the slider.",
        "slider": {"label": spec["x_label"], "min": low, "max": high, "step": 1,
                   "value": (low + high) // 2, "unit": ""},
        "explorer": spec,
    }


def parse_llm_json('''

SCHEMA = r'''"explorer": {
            "type": "object",
            "properties": {
                "mode": {"type": "string", "enum": ["linear", "power", "inverse", "wave", "percent"]},
                **{k: {"type": "string"} for k in ("title", "x_label", "y_label", "unit")},
                **{k: {"type": "number"} for k in ("base", "factor", "slider_min", "slider_max")},
            },
            "required": ["mode", "title", "x_label", "y_label", "unit",
                         "base", "factor", "slider_min", "slider_max"],
        },
        "think_question": {"type": "string"},
    },
    "required": ["animation", "explanation", "real_life_example", "key_idea", "think_question", "explorer"],'''

swap(APP, 'TOPICS_BY_ID: dict[str, dict[str, Any]] = {t["id"]: t for t in TOPICS}', NEW_TOPICS)
swap(APP, '| {"none"}', '| {"none", "explorer"}')
swap(APP, '[*TOPICS_BY_ID.keys(), "none"],', '[*TOPICS_BY_ID.keys(), "explorer", "none"],')
swap(APP, r'''"think_question": {"type": "string"},
    },
    "required": ["animation", "explanation", "real_life_example", "key_idea", "think_question"],''', SCHEMA)
swap(APP, "one of these 6 live animations", "one of these live animations")
swap(APP, r''''- "none": use this when the question is about a different math topic (like probability, matrices, primes, geometry proofs) or not covered above.\n\n''',
     r''''- "explorer": any other math topic. Fill "explorer" with a graph taken from your real-life example. '
        'linear: y = base + factor*x. power: y = base*factor^x. inverse: y = base*factor/x. '
        'wave: y = base + factor*sin(x). percent: y = base*x/100.\n'
        '- "none": only when the question is not about math.\n\n''')
swap(APP, "def parse_llm_json(", HELPERS)
swap(APP, '"think_question": think_question,\n    }',
     '"think_question": think_question,\n        "explorer": clean_explorer(data.get("explorer")),\n    }')
swap(APP, '"oscillat",', '"oscillation",')
swap(APP, r'''elif re.search(rf"\b{re.escape(kw)}\b", q):
                score += 2
            elif kw in q:
                score += 1''', r'''elif re.search(rf"\b{re.escape(kw)}(s|es)?\b", q):
                score += 2''')
swap(APP, '"topic": public_topic_meta(topic) if topic else None,',
     '"topic": explorer_meta(result) if result["animation"] == "explorer"\n'
     '            else (public_topic_meta(topic) if topic else None),')

swap(JS, "animState = anim.createState();\n\n    animTitle", "animState = anim.createState(topic);\n\n    animTitle")
swap(JS, "animState = anim.createState();\n    }", "animState = anim.createState(activeTopic);\n    }")

TAG = "<script src=\"{{ url_for('static', filename='animations.js') }}\"></script>"
swap(HTML, TAG, TAG + "\n  " + TAG.replace("animations.js", extra[0]))

compile(texts[APP], "app.py", "exec")
for path, text in texts.items():
    shutil.copy(path, str(path) + ".bak")
    path.write_text(text, encoding="utf-8")
print("Done. Restart with: python app.py  (then refresh the page with Ctrl+F5)")