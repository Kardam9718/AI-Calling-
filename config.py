"""
config.py — All settings in one place
Edit this file to customize your restaurant AI
"""

import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    # ─── AI Brain Settings ───────────────────────
    # Option 1: Groq API (FREE - 14,400 req/day)
    # Get key: https://console.groq.com (free signup)
    GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
    GROQ_MODEL = "llama3-8b-8192"  # Fast + free
    
    # Option 2: Ollama (100% local, zero cost)
    # Install: https://ollama.ai → run: ollama pull mistral
    USE_LOCAL_LLM = os.getenv("USE_LOCAL_LLM", "false").lower() == "true"
    OLLAMA_MODEL = "mistral"
    OLLAMA_URL = "http://localhost:11434"
    
    # Option 3: OpenAI (paid, best quality)
    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
    
    # ─── Speech-to-Text ──────────────────────────
    # Whisper: tiny (fastest, free) | base | small | medium
    # tiny = good enough for clear speech
    # small = better accuracy, ~2x slower
    WHISPER_MODEL = os.getenv("WHISPER_MODEL", "tiny")
    STT_LANGUAGE = "hi"  # Hindi | "en" for English | None for auto-detect
    
    # ─── Text-to-Speech ──────────────────────────
    # "edge"   = Microsoft Edge TTS (free, natural, online needed)
    # "gtts"   = Google TTS (free, basic, online needed)
    # "coqui"  = Local TTS (free, offline, install separately)
    TTS_ENGINE = os.getenv("TTS_ENGINE", "edge")
    
    # Edge TTS voices (natural sounding, completely free)
    TTS_VOICE_HINDI = "hi-IN-SwaraNeural"     # Female Hindi
    TTS_VOICE_ENGLISH = "en-IN-NeerjaNeural"  # Indian English female
    TTS_VOICE_MALE_HI = "hi-IN-MadhurNeural"  # Male Hindi
    
    # ─── Restaurant Settings ─────────────────────
    RESTAURANT_NAME = os.getenv("RESTAURANT_NAME", "Spice Garden Restaurant")
    RESTAURANT_PHONE = os.getenv("RESTAURANT_PHONE", "+91-9876543210")
    RESTAURANT_LANGUAGE = os.getenv("LANG", "hi")  # "hi" | "en" | "hinglish"
    
    # Call timing (India-friendly hours)
    CALL_START_HOUR = 11   # 11 AM
    CALL_END_HOUR = 20     # 8 PM
    MAX_CALL_DURATION = 180  # seconds (3 minutes max)
    
    # ─── Calling Method ──────────────────────────
    # "web"      = Browser WebRTC (zero cost, works in browser)
    # "telegram" = Telegram bot voice (zero cost)
    # "twilio"   = Real phone calls (paid, ~$0.01/min)
    CALLING_METHOD = os.getenv("CALLING_METHOD", "web")
    
    # Telegram (if using telegram mode)
    TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")
    
    # Twilio (if using real calls, has free trial $15)
    TWILIO_ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID", "")
    TWILIO_AUTH_TOKEN = os.getenv("TWILIO_AUTH_TOKEN", "")
    TWILIO_FROM_NUMBER = os.getenv("TWILIO_FROM_NUMBER", "")
    
    # ─── Database ────────────────────────────────
    DB_PATH = "data/restaurant.db"  # SQLite, zero cost
    CUSTOMERS_FILE = "data/customers.json"
    
    # ─── Features Toggle ─────────────────────────
    ENABLE_BOOKING = True
    ENABLE_FEEDBACK = True
    ENABLE_RECALL = True
    ENABLE_OFFERS = True
    ENABLE_HINDI = True
    AUTO_CALL_SCHEDULE = True  # Auto-call based on schedule
