# MathAlive

MathAlive is a lightweight web app that helps students understand math by pairing simple explanations with real-life examples and interactive animations. It is built with Python, Flask and the Google Gemini API.

## Setup

### Prerequisites
- Python 3.10+
- A Gemini API key (from Google AI Studio)
- An internet connection

### Install and run

1. Install the requirements:
   ```bash
   pip install -r requirements.txt
   ```

2. Create a file named `.env` in the project folder:
   ```
   GEMINI_API_KEY=your_api_key_here
   ```
   Keep this file private. It is listed in `.gitignore` and must never be uploaded to GitHub.

3. Start the app:
   ```bash
   python app.py
   ```

4. Open `http://127.0.0.1:5000` in your browser.

The primary model is set by `GEMINI_MODEL` (`gemini-3-flash-preview`) at the top of `app.py`, with `gemini-3.5-flash-lite` as a backup.

## Problem

Many students memorize math formulas, such as derivatives, integrals or sine functions, without seeing what they represent in the real world. Static textbook diagrams don't easily show how changing one value (speed, launch angle, flow rate) changes the result.

## Inspiration

_Add your own story here._

## Solution

A student types a math question, or clicks an example, and gets:

- A short, plain-English explanation and key idea
- A matching real-life example
- An animation generated for the question
- A slider to change a meaningful value, plus Replay and Regenerate buttons
- A **"Try this"** question that asks the student to predict what will happen

If live generation is unavailable or produces invalid code, MathAlive falls back to built-in Canvas visuals.

## How it was built

- **Backend:** Python and Flask, calling the Gemini API.
- **Generated animations:** Gemini writes HTML5 Canvas code, which runs in a sandboxed iframe (`sandbox="allow-scripts"`) with a strict Content Security Policy and built-in drawing helpers.
- **Fallback:** Hand-written Canvas animations are used when generation fails.
- **Frontend:** Plain HTML, CSS and JavaScript.

## Challenges

- **Running generated code safely:** AI-written animation code is isolated in a sandboxed iframe.
- **Handling failures:** Generated code can be invalid and the API can be unavailable, so the app has a backup model and built-in visuals.
- **Matching text and visuals:** The explanation, real-life example and animation need to describe the same scene.

## Future plans

- Check the accuracy of generated animations more thoroughly.
- Add a "check my prediction" button under each "Try this" question.
- Save generated animations so they load faster and can be viewed again.
- Add support for more languages.

## AI tools used

- **Antigravity:** coding assistance.
- **Claude:** planning and documentation help.
- **Gemini API:** explanations and animation generation inside the app.
