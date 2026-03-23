"""
call_handler.py — Orchestrates all voice call sessions
Manages: sessions, bookings, history, stats, scheduling
"""

import json
import uuid
import sqlite3
from datetime import datetime, timedelta
from typing import Optional
from config import Config

class CallHandler:
    def __init__(self, brain, stt, tts, socketio):
        self.brain = brain
        self.stt = stt
        self.tts = tts
        self.socketio = socketio
        self.active_sessions = {}
        self._init_db()
    
    def _init_db(self):
        """Initialize SQLite database (free, local)"""
        conn = sqlite3.connect(Config.DB_PATH)
        c = conn.cursor()
        
        # Call logs table
        c.execute('''CREATE TABLE IF NOT EXISTS call_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            call_id TEXT UNIQUE,
            customer_id INTEGER,
            customer_name TEXT,
            phone TEXT,
            call_type TEXT,
            status TEXT,
            duration INTEGER,
            transcript TEXT,
            action_taken TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )''')
        
        # Bookings table
        c.execute('''CREATE TABLE IF NOT EXISTS bookings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            booking_id TEXT UNIQUE,
            customer_name TEXT,
            customer_phone TEXT,
            party_size INTEGER,
            booking_date TEXT,
            booking_time TEXT,
            source TEXT DEFAULT 'ai_call',
            status TEXT DEFAULT 'confirmed',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )''')
        
        # Feedback table
        c.execute('''CREATE TABLE IF NOT EXISTS feedback (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            customer_id INTEGER,
            rating INTEGER,
            comments TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )''')
        
        conn.commit()
        conn.close()
        print("[DB] SQLite database initialized")
    
    # ─────────────────────────────────────────────
    # Session Management
    # ─────────────────────────────────────────────
    
    def create_session(self, session_id: str, customer_id: int, call_type: str) -> dict:
        """Create a new call session"""
        customer = self._get_customer(customer_id)
        
        call_id = str(uuid.uuid4())[:8].upper()
        
        session = {
            "session_id": session_id,
            "call_id": call_id,
            "customer_id": customer_id,
            "customer": customer,
            "call_type": call_type,
            "started_at": datetime.now().isoformat(),
            "turn_count": 0,
            "transcript": [],
            "status": "active"
        }
        
        self.active_sessions[session_id] = session
        
        # Log to DB
        self._log_call_start(session)
        
        print(f"[Session] Started: {call_id} | Customer: {customer.get('name')} | Type: {call_type}")
        return session
    
    def end_session(self, session_id: str):
        """End and save a session"""
        if session_id not in self.active_sessions:
            return
        
        session = self.active_sessions[session_id]
        session['status'] = 'completed'
        session['ended_at'] = datetime.now().isoformat()
        
        # Calculate duration
        start = datetime.fromisoformat(session['started_at'])
        duration = (datetime.now() - start).seconds
        
        # Save to DB
        self._log_call_end(session, duration)
        
        # Clean brain memory
        self.brain.clear_session(session_id)
        
        del self.active_sessions[session_id]
        print(f"[Session] Ended: {session['call_id']} | Duration: {duration}s")
    
    # ─────────────────────────────────────────────
    # Processing Pipeline
    # ─────────────────────────────────────────────
    
    def get_opening_message(self, session: dict) -> dict:
        """Generate the first AI message for a call"""
        customer = session['customer']
        call_type = session['call_type']
        name = customer.get('name', '')
        greeting = f"{name}ji" if name else "Mahoday"
        
        settings = self._load_settings()
        restaurant = settings.get("name", Config.RESTAURANT_NAME)
        
        openings = {
            "booking": f"Namaste {greeting}! Main {restaurant} se bol raha hoon. Kya aap aaj dinner ke liye table book karna chahenge? Aaj 20% discount bhi hai!",
            "recall": f"Namaste {greeting}! Main {restaurant} se bol raha hoon. Aap kaafi time se nahi aaye, hum aapko miss karte hain! Is weekend special offer hai aapke liye.",
            "feedback": f"Namaste {greeting}! Main {restaurant} se bol raha hoon. Aapki last visit ke baare mein thoda feedback lena tha. Kya aap 2 minute de sakte hain?",
            "offer": f"Namaste {greeting}! Main {restaurant} se bol raha hoon. Aapke liye aaj ek special offer hai jo sirf aaj valid hai!",
        }
        
        text = openings.get(call_type, openings["booking"])
        
        # Generate audio
        tts_result = self.tts.synthesize(text)
        
        # Log to transcript
        session['transcript'].append({"role": "ai", "text": text, "time": datetime.now().isoformat()})
        
        return {
            "text": text,
            "audio": tts_result.get("audio"),
            "call_id": session['call_id'],
            "customer": {"name": name, "phone": customer.get("phone")}
        }
    
    def process_audio_turn(self, session_id: str, audio_bytes: bytes) -> Optional[dict]:
        """
        Full pipeline: Audio → STT → Brain → TTS
        """
        if session_id not in self.active_sessions:
            return None
        
        session = self.active_sessions[session_id]
        
        # Step 1: Speech → Text
        stt_result = self.stt.transcribe_audio_bytes(audio_bytes)
        user_text = stt_result.get("text", "").strip()
        
        if not user_text:
            return {
                "text": "Maafi kijiye, main sun nahi paya. Kya aap dobara bol sakte hain?",
                "audio": self.tts.synthesize("Maafi kijiye, main sun nahi paya.").get("audio")
            }
        
        return self.process_text_turn(session_id, user_text)
    
    def process_text_turn(self, session_id: str, user_text: str) -> Optional[dict]:
        """
        Text → Brain → TTS pipeline
        """
        if session_id not in self.active_sessions:
            return None
        
        session = self.active_sessions[session_id]
        customer = session['customer']
        call_type = session['call_type']
        
        # Log user message
        session['transcript'].append({
            "role": "user", 
            "text": user_text, 
            "time": datetime.now().isoformat()
        })
        session['turn_count'] += 1
        
        # Step 2: Brain generates response
        brain_result = self.brain.generate_response(
            session_id=session_id,
            user_message=user_text,
            customer=customer,
            call_type=call_type
        )
        
        response_text = brain_result['text']
        action = brain_result.get('action')
        action_data = brain_result.get('data', {})
        
        # Handle actions
        if action == "booking_confirmed":
            booking_data = {**action_data, 
                          "customer_name": customer.get("name"),
                          "customer_phone": customer.get("phone")}
            self._save_booking(booking_data)
            self._notify_dashboard("new_booking", booking_data)
        
        elif action == "feedback_collected":
            self._save_feedback(customer.get("id"), action_data.get("rating"), user_text)
        
        # Log AI message
        session['transcript'].append({
            "role": "ai", 
            "text": response_text, 
            "time": datetime.now().isoformat()
        })
        
        # Step 3: Text → Speech
        tts_result = self.tts.synthesize(response_text)
        
        # Auto-end if max turns reached
        if session['turn_count'] >= 20:
            self.end_session(session_id)
        
        return {
            "text": response_text,
            "audio": tts_result.get("audio"),
            "action": action,
            "data": action_data,
            "turn": session['turn_count']
        }
    
    # ─────────────────────────────────────────────
    # Direct Call Initiation
    # ─────────────────────────────────────────────
    
    def initiate_call(self, customer_id: int, call_type: str) -> dict:
        """
        Trigger a call to a customer
        Method depends on CALLING_METHOD in config
        """
        customer = self._get_customer(customer_id)
        if not customer:
            return {"error": "Customer not found"}
        
        method = Config.CALLING_METHOD
        
        if method == "web":
            # Browser WebRTC — opens a call in dashboard
            return {
                "status": "ready",
                "method": "web",
                "message": "Open dashboard to start call",
                "customer": customer,
                "call_type": call_type
            }
        
        elif method == "telegram":
            return self._initiate_telegram_call(customer, call_type)
        
        elif method == "twilio":
            return self._initiate_twilio_call(customer, call_type)
        
        return {"error": "Unknown calling method"}
    
    def _initiate_twilio_call(self, customer: dict, call_type: str) -> dict:
        """
        Twilio PSTN call — Real phone calls
        Free trial gives $15 credit (~1500 minutes)
        """
        if not Config.TWILIO_ACCOUNT_SID:
            return {"error": "Twilio not configured"}
        
        try:
            from twilio.rest import Client
            client = Client(Config.TWILIO_ACCOUNT_SID, Config.TWILIO_AUTH_TOKEN)
            
            # TwiML URL that serves our AI voice
            twiml_url = f"https://your-server.com/twiml/{call_type}/{customer['id']}"
            
            call = client.calls.create(
                to=customer['phone'],
                from_=Config.TWILIO_FROM_NUMBER,
                url=twiml_url,
                timeout=30
            )
            
            return {
                "status": "calling",
                "call_sid": call.sid,
                "customer": customer['name'],
                "phone": customer['phone']
            }
        except Exception as e:
            return {"error": str(e)}
    
    def _initiate_telegram_call(self, customer: dict, call_type: str) -> dict:
        """
        Telegram Bot — Send voice message instead of actual call
        Useful for WhatsApp-style interaction
        """
        # TODO: implement Telegram bot voice messages
        return {
            "status": "telegram_message_sent",
            "customer": customer['name']
        }
    
    # ─────────────────────────────────────────────
    # Data Operations
    # ─────────────────────────────────────────────
    
    def _get_customer(self, customer_id: int) -> dict:
        """Load customer from JSON"""
        try:
            with open(Config.CUSTOMERS_FILE, 'r') as f:
                customers = json.load(f)
            return next((c for c in customers if c['id'] == customer_id), {
                "id": customer_id, "name": "Customer", "phone": ""
            })
        except:
            return {"id": customer_id, "name": "Customer", "phone": ""}
    
    def _save_booking(self, booking_data: dict):
        """Save confirmed booking to DB"""
        booking_id = f"BK{datetime.now().strftime('%Y%m%d%H%M%S')}"
        
        conn = sqlite3.connect(Config.DB_PATH)
        c = conn.cursor()
        c.execute('''INSERT INTO bookings 
                    (booking_id, customer_name, customer_phone, party_size, booking_date, booking_time)
                    VALUES (?, ?, ?, ?, ?, ?)''',
                  (booking_id,
                   booking_data.get('customer_name', 'Unknown'),
                   booking_data.get('customer_phone', ''),
                   booking_data.get('party_size', 2),
                   booking_data.get('date', 'TBD'),
                   booking_data.get('time', 'TBD')))
        conn.commit()
        conn.close()
        print(f"[DB] Booking saved: {booking_id}")
    
    def _save_feedback(self, customer_id: int, rating: int, comments: str):
        """Save customer feedback"""
        conn = sqlite3.connect(Config.DB_PATH)
        c = conn.cursor()
        c.execute('INSERT INTO feedback (customer_id, rating, comments) VALUES (?, ?, ?)',
                  (customer_id, rating, comments))
        conn.commit()
        conn.close()
    
    def _log_call_start(self, session: dict):
        customer = session.get('customer', {})
        conn = sqlite3.connect(Config.DB_PATH)
        c = conn.cursor()
        c.execute('''INSERT OR IGNORE INTO call_logs 
                    (call_id, customer_id, customer_name, phone, call_type, status)
                    VALUES (?, ?, ?, ?, ?, ?)''',
                  (session['call_id'],
                   session.get('customer_id'),
                   customer.get('name', ''),
                   customer.get('phone', ''),
                   session['call_type'],
                   'active'))
        conn.commit()
        conn.close()
    
    def _log_call_end(self, session: dict, duration: int):
        transcript_json = json.dumps(session.get('transcript', []))
        action = session.get('last_action', '')
        
        conn = sqlite3.connect(Config.DB_PATH)
        c = conn.cursor()
        c.execute('''UPDATE call_logs 
                    SET status=?, duration=?, transcript=?
                    WHERE call_id=?''',
                  ('completed', duration, transcript_json, session['call_id']))
        conn.commit()
        conn.close()
    
    def _notify_dashboard(self, event: str, data: dict):
        """Push real-time update to dashboard"""
        try:
            self.socketio.emit(event, data, broadcast=True)
        except:
            pass
    
    def _load_settings(self) -> dict:
        try:
            with open('data/settings.json', 'r') as f:
                return json.load(f)
        except:
            return {"name": Config.RESTAURANT_NAME}
    
    # ─────────────────────────────────────────────
    # Reports & Stats
    # ─────────────────────────────────────────────
    
    def get_call_history(self) -> list:
        conn = sqlite3.connect(Config.DB_PATH)
        c = conn.cursor()
        c.execute('''SELECT call_id, customer_name, phone, call_type, status, duration, created_at
                    FROM call_logs ORDER BY created_at DESC LIMIT 50''')
        rows = c.fetchall()
        conn.close()
        
        return [{"call_id": r[0], "customer": r[1], "phone": r[2], 
                 "type": r[3], "status": r[4], "duration": r[5], "time": r[6]}
                for r in rows]
    
    def get_bookings(self) -> list:
        conn = sqlite3.connect(Config.DB_PATH)
        c = conn.cursor()
        c.execute('''SELECT booking_id, customer_name, customer_phone, party_size, 
                    booking_date, booking_time, status, created_at
                    FROM bookings ORDER BY created_at DESC''')
        rows = c.fetchall()
        conn.close()
        
        return [{"id": r[0], "customer": r[1], "phone": r[2], "size": r[3],
                 "date": r[4], "time": r[5], "status": r[6], "booked_at": r[7]}
                for r in rows]
    
    def get_stats(self) -> dict:
        conn = sqlite3.connect(Config.DB_PATH)
        c = conn.cursor()
        
        c.execute("SELECT COUNT(*) FROM call_logs")
        total_calls = c.fetchone()[0]
        
        c.execute("SELECT COUNT(*) FROM call_logs WHERE status='completed'")
        completed = c.fetchone()[0]
        
        c.execute("SELECT COUNT(*) FROM bookings WHERE status='confirmed'")
        bookings = c.fetchone()[0]
        
        c.execute("SELECT AVG(rating) FROM feedback")
        avg_rating = c.fetchone()[0] or 0
        
        c.execute("SELECT AVG(duration) FROM call_logs WHERE duration IS NOT NULL")
        avg_duration = c.fetchone()[0] or 0
        
        conn.close()
        
        return {
            "total_calls": total_calls,
            "completed_calls": completed,
            "total_bookings": bookings,
            "avg_rating": round(avg_rating, 1),
            "avg_duration_seconds": round(avg_duration),
            "active_sessions": len(self.active_sessions),
            "conversion_rate": round((bookings / max(total_calls, 1)) * 100, 1)
        }
