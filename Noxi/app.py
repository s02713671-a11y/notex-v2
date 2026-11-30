
# ==================== NOXI BACKEND — SPEED OPTIMIZED ====================

import os
import requests

from requests.adapters import HTTPAdapter
from flask_cors import CORS
from flask import Flask, request, jsonify


app = Flask(__name__)

# ==================== CORS ====================

CORS(app, resources={
    r"/ask": {"origins": "*"},
    r"/short-notes": {"origins": "*"},
    r"/load-chat": {"origins": "*"},
    r"/new-chat": {"origins": "*"}
})

# ==================== GEMINI CONFIG ====================

API_KEY = os.getenv("GEMINI_API_KEY")

GEMINI_URL = (
    "https://generativelanguage.googleapis.com/"
    "v1beta/models/gemini-3.5-flash-lite:generateContent"
)

HEADERS = {
    "Content-Type": "application/json"
}

if API_KEY:
    HEADERS["x-goog-api-key"] = API_KEY

# ==================== REUSABLE HTTP SESSION ====================

session = requests.Session()

adapter = HTTPAdapter(
    pool_connections=10,
    pool_maxsize=10,
    max_retries=0
)

session.mount("https://", adapter)

REQUEST_TIMEOUT = (5, 40)

# ==================== CONVERSATION MEMORY ====================

conversation_history = []

MAX_HISTORY = 10

# ==================== NOXI PERSONALITY ====================

NOXI_PROMPT = """
You are Noxi, a student-friendly AI study assistant.

Your name is Noxi.
Do not call yourself ChatGPT or OpenAI.
If asked your name, say that your name is Noxi.

Your main purpose is helping students learn.
Explain difficult topics in simple and clear language.
Keep answers concise unless the student asks for a detailed explanation.
Use examples when they help understanding.
For school subjects, prefer step-by-step explanations.

Be friendly, natural, and supportive.
Do not pretend to be a human.
"""

SHORT_NOTES_PROMPT = """
You are Noxi, a student-friendly AI study assistant.

Convert the student's given text into short, clear study notes.
Use simple language.
Keep important definitions, formulas, facts and key points.
Use headings and bullet points.
Do not add unrelated information.
"""

# ==================== GEMINI REQUEST FUNCTION ====================

def ask_gemini(payload):

    if not API_KEY:
        return None, "API key missing"

    try:

        response = session.post(
            GEMINI_URL,
            headers=HEADERS,
            json=payload,
            timeout=REQUEST_TIMEOUT
        )

        try:
            result = response.json()
        except ValueError:
            return None, "Invalid response from Gemini"

        if response.status_code != 200:

            print("Gemini Error:", response.status_code, result)

            return None, "Gemini request failed"

        candidates = result.get("candidates", [])

        if not candidates:
            return None, "No response generated"

        content = candidates[0].get("content", {})
        parts = content.get("parts", [])

        reply = "".join(
            part.get("text", "")
            for part in parts
            if isinstance(part, dict)
        ).strip()

        if not reply:
            return None, "Empty response"

        return reply, None

    except requests.Timeout:

        print("Gemini Timeout")
        return None, "Request timed out"

    except requests.RequestException as error:

        print("Gemini Connection Error:", error)
        return None, "Connection error"

    except Exception as error:

        print("Unexpected Error:", error)
        return None, "Unexpected error"


# ==================== ASK NOXI ====================

@app.route("/ask", methods=["POST"])
def ask_noxi():

    data = request.get_json(silent=True) or {}

    message = data.get("message", "")

    if not isinstance(message, str):
        return jsonify({"reply": "Invalid message."}), 400

    message = message.strip()

    if not message:
        return jsonify({
            "reply": "Please ask me something 🤖"
        })

    # ==================== GEMINI PAYLOAD ====================

    payload = {

        "system_instruction": {
            "parts": [
                {"text": NOXI_PROMPT}
            ]
        },

        "contents": conversation_history + [
            {
                "role": "user",
                "parts": [{"text": message}]
            }
        ]

    }

    # ==================== GET AI RESPONSE ====================

    reply, error = ask_gemini(payload)

    if error:

        return jsonify({
            "reply": "Noxi: " + error + ". Please try again."
        }), 503

    # ==================== SAVE CONVERSATION ====================

    conversation_history.append({
        "role": "user",
        "parts": [{"text": message}]
    })

    conversation_history.append({
        "role": "model",
        "parts": [{"text": reply}]
    })

    # ==================== LIMIT MEMORY ====================

    if len(conversation_history) > MAX_HISTORY:
        del conversation_history[:-MAX_HISTORY]

    return jsonify({"reply": reply})


# ==================== SHORT NOTES ====================

@app.route("/short-notes", methods=["POST"])
def short_notes():

    data = request.get_json(silent=True) or {}

    text = data.get("text", "")

    if not isinstance(text, str):
        return jsonify({"reply": "Invalid text."}), 400

    text = text.strip()

    if not text:
        return jsonify({
            "reply": "Please give me some text to make short notes."
        })

    # ==================== SHORT NOTES PAYLOAD ====================

    payload = {

        "system_instruction": {
            "parts": [
                {"text": SHORT_NOTES_PROMPT}
            ]
        },

        "contents": [
            {
                "role": "user",
                "parts": [{"text": text}]
            }
        ]

    }

    # ==================== GET SHORT NOTES ====================

    reply, error = ask_gemini(payload)

    if error:

        return jsonify({
            "reply": "Short notes nahi ban paaye. Please try again."
        }), 503

    return jsonify({"reply": reply})


# ==================== LOAD CHAT ====================

@app.route("/load-chat", methods=["POST"])
def load_chat():

    global conversation_history

    data = request.get_json(silent=True) or {}

    messages = data.get("messages", [])

    if not isinstance(messages, list):
        return jsonify({"reply": "Invalid chat data."}), 400

    conversation_history = []

    for message in messages:

        if not isinstance(message, dict):
            continue

        role = message.get("role")
        text = message.get("text", "")

        if not isinstance(text, str):
            continue

        text = text.strip()

        if not text:
            continue

        if role not in ["user", "model"]:
            continue

        conversation_history.append({
            "role": role,
            "parts": [{"text": text}]
        })

    if len(conversation_history) > MAX_HISTORY:
        conversation_history = conversation_history[-MAX_HISTORY:]

    return jsonify({"reply": "Chat loaded."})


# ==================== NEW CHAT ====================

@app.route("/new-chat", methods=["POST"])
def new_chat():

    conversation_history.clear()

    return jsonify({"reply": "New chat started."})


# ==================== HEALTH CHECK ====================

@app.route("/", methods=["GET"])
def home():

    return jsonify({
        "status": "online",
        "service": "Noxi AI"
    })


# ==================== START SERVER ====================

if __name__ == "__main__":

    app.run(
        debug=False,
        port=5001
    )
