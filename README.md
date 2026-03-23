# 🎙️ Restaurant Voice AI Agent

> **Zero-cost AI calling system for restaurants** — Takes bookings, recalls customers, collects feedback, all automatically.

[![Python](https://img.shields.io/badge/Python-3.9+-blue)](https://python.org)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)
[![Cost](https://img.shields.io/badge/Cost-₹0%2Fmonth-brightgreen)](.)

---

## 🚀 What It Does

| Feature | Description |
|---------|-------------|
| 📅 **Table Booking** | AI calls customers, takes bookings via voice |
| 🔁 **Customer Recall** | Auto-calls customers who haven't visited in 30+ days |
| ⭐ **Feedback Collection** | Calls after visit to collect ratings & reviews |
| 🎁 **Offer Campaigns** | Informs customers about special deals |
| 📊 **Live Dashboard** | Real-time call stats, bookings, and analytics |

---

## ⚡ Quick Start (5 minutes)

### 1. Clone & Install

```bash
git clone https://github.com/yourname/restaurant-voice-ai
cd restaurant-voice-ai
pip install -r requirements.txt
```

### 2. Get FREE Groq API Key

1. Go to [console.groq.com](https://console.groq.com)
2. Sign up (free)
3. Create API key
4. Free limit: **14,400 requests/day** (more than enough)

### 3. Configure

```bash
cp .env.example .env
```

Edit `.env`:
```env
GROQ_API_KEY=your_key_here
RESTAURANT_NAME=Your Restaurant Name
RESTAURANT_LANGUAGE=hinglish
```

### 4. Run

```bash
python main.py
```

Open: **http://localhost:5000**

---

## 🏗️ Architecture

```
User's Browser (Microphone)
        ↕ WebSocket (Audio)
    Flask Server (main.py)
        ↕
  Call Handler (call_handler.py)
     /         |          \
   STT        Brain       TTS
(Whisper)  (Groq/LLM)  (edge-tts)
   Free        Free        Free
```

---

## 💰 Cost Breakdown

| Component | Tool | Cost |
|-----------|------|------|
| AI Brain | Groq (Llama 3) | **FREE** (14k req/day) |
| Speech-to-Text | Whisper (local) | **FREE** |
| Text-to-Speech | edge-tts | **FREE** |
| Database | SQLite | **FREE** |
| Web Server | Flask | **FREE** |
| Web Calling | Browser WebRTC | **FREE** |
| **TOTAL** | | **₹0/month** |

> **Want real phone calls?** Twilio free trial = $15 credit ≈ 1500 minutes.

---

## 🔧 Configuration

### AI Backend Options

```python
# config.py — Choose one:

# Option 1: Groq (RECOMMENDED - Free, Fast)
GROQ_API_KEY = "your_key"
GROQ_MODEL = "llama3-8b-8192"

# Option 2: Local Ollama (Zero internet)
USE_LOCAL_LLM = True
OLLAMA_MODEL = "mistral"

# Option 3: No API (Rule-based fallback)
# Just don't set any API key — works out of box!
```

### TTS Voice Options

```python
# Best voices (all FREE via edge-tts):
TTS_VOICE_HINDI = "hi-IN-SwaraNeural"    # Female Hindi ⭐
TTS_VOICE_HINDI = "hi-IN-MadhurNeural"   # Male Hindi
TTS_VOICE_ENGLISH = "en-IN-NeerjaNeural" # Indian English
```

### Calling Methods

| Method | Cost | Setup |
|--------|------|-------|
| **Web (Browser)** | Free | Works instantly |
| **Telegram Bot** | Free | Need bot token |
| **Twilio (Real calls)** | $0.01/min | Need account |

---

## 📁 Project Structure

```
restaurant-voice-ai/
│
├── main.py              # Flask server + WebSocket
├── call_handler.py      # Call orchestration
├── config.py            # All settings
├── requirements.txt
├── .env.example
│
├── agent/
│   └── brain.py         # AI conversation logic
│
├── speech/
│   ├── stt.py           # Whisper speech-to-text
│   └── tts.py           # edge-tts/gTTS
│
├── data/
│   ├── customers.json   # Customer database
│   ├── settings.json    # Restaurant settings
│   └── restaurant.db    # SQLite (auto-created)
│
└── templates/
    └── dashboard.html   # Web dashboard
```

---

## 🗣️ Sample Conversations

### Booking Call (Hinglish)

```
AI: "Namaste Rahulji! Main Spice Garden se bol raha hoon. 
     Kya aap aaj dinner ke liye table book karna chahenge? 
     Aaj 20% discount bhi hai!"

Customer: "Haan, kal ke liye book karna hai"

AI: "Bahut achha! Kitne log aayenge? Party size kya hogi?"

Customer: "4 log honge, 8 baje"

AI: "Perfect! 4 log, kal 8 PM. Aapka naam confirm kar dun?"

Customer: "Rahul Sharma"

AI: "Booking confirmed! Kal 8 PM, 4 log — Rahul Sharma.
     Humara address hai MG Road. See you tomorrow! 🙏"
```

### Recall Call

```
AI: "Namaste Sunitaji! Aap 2 mahine se nahi aaye, 
     hum aapko miss karte hain! Is Sunday special 
     family combo hai — 4 log ke liye sirf ₹999. 
     Kya aap aana chahenge?"
```

---

## 🚀 Deploy to GitHub

```bash
# 1. Initialize git
git init
git add .
git commit -m "Initial commit — Restaurant Voice AI"

# 2. Create GitHub repo and push
git remote add origin https://github.com/yourname/restaurant-voice-ai
git push -u origin main
```

### Deploy to Cloud (Free)

**Railway.app** (free tier):
```bash
railway init
railway up
```

**Render.com** (free tier):
- Connect GitHub repo
- Add env variables
- Deploy!

---

## 💼 How to Sell This

**Pitch:** "AI calling employee jo 24/7 kaam kare, ₹2999/month mein"

**Target:** Small restaurants, cloud kitchens, tiffin services

**ROI for restaurant:** 1 recovered customer = ₹500+ revenue
If AI recovers 10 customers/month = ₹5000 revenue from ₹3000 investment

---

## 📄 License

MIT — Free to use, modify, and sell.

---

*Built with ❤️ for Indian restaurants | Zero cost, maximum impact*
