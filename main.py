"""
RestaurantVoiceAI - Main Entry Point
Zero-cost AI calling agent for restaurants
GitHub: github.com/yourname/restaurant-voice-ai
"""

import os
import json
import asyncio
from flask import Flask, render_template, request, jsonify
from flask_socketio import SocketIO, emit
from call_handler import CallHandler
from agent.brain import RestaurantBrain
from speech.stt import SpeechToText
from speech.tts import TextToSpeech
from config import Config

app = Flask(__name__)
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'restaurant-ai-secret-2024')
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='threading')

# Initialize core components
brain = RestaurantBrain()
stt = SpeechToText()
tts = TextToSpeech()
call_handler = CallHandler(brain, stt, tts, socketio)

# ─────────────────────────────────────────────
# REST API Routes
# ─────────────────────────────────────────────

@app.route('/')
def dashboard():
    """Main dashboard"""
    return render_template('dashboard.html')

@app.route('/api/customers', methods=['GET'])
def get_customers():
    """Get all customers"""
    with open('data/customers.json', 'r') as f:
        customers = json.load(f)
    return jsonify(customers)

@app.route('/api/customers/<int:customer_id>', methods=['GET'])
def get_customer(customer_id):
    """Get single customer"""
    with open('data/customers.json', 'r') as f:
        customers = json.load(f)
    customer = next((c for c in customers if c['id'] == customer_id), None)
    if customer:
        return jsonify(customer)
    return jsonify({'error': 'Customer not found'}), 404

@app.route('/api/call/start', methods=['POST'])
def start_call():
    """Initiate AI call to customer"""
    data = request.json
    customer_id = data.get('customer_id')
    call_type = data.get('type', 'booking')  # booking | recall | feedback | offer
    
    result = call_handler.initiate_call(customer_id, call_type)
    return jsonify(result)

@app.route('/api/call/history', methods=['GET'])
def get_call_history():
    """Get all call logs"""
    history = call_handler.get_call_history()
    return jsonify(history)

@app.route('/api/bookings', methods=['GET'])
def get_bookings():
    """Get all bookings made by AI"""
    bookings = call_handler.get_bookings()
    return jsonify(bookings)

@app.route('/api/stats', methods=['GET'])
def get_stats():
    """Get system statistics"""
    stats = call_handler.get_stats()
    return jsonify(stats)

@app.route('/api/settings', methods=['GET', 'POST'])
def settings():
    """Restaurant settings"""
    if request.method == 'POST':
        data = request.json
        with open('data/settings.json', 'w') as f:
            json.dump(data, f, indent=2)
        return jsonify({'status': 'saved'})
    
    with open('data/settings.json', 'r') as f:
        settings_data = json.load(f)
    return jsonify(settings_data)

# ─────────────────────────────────────────────
# WebSocket Events (Real-time voice processing)
# ─────────────────────────────────────────────

@socketio.on('connect')
def handle_connect():
    print(f"Client connected: {request.sid}")
    emit('connected', {'status': 'ok', 'message': 'Restaurant AI Online'})

@socketio.on('disconnect')
def handle_disconnect():
    print(f"Client disconnected: {request.sid}")
    call_handler.end_session(request.sid)

@socketio.on('audio_chunk')
def handle_audio(data):
    """
    Receive audio chunk from browser microphone (WebRTC)
    Process: Audio → STT → Brain → TTS → Send back
    """
    session_id = request.sid
    audio_bytes = data.get('audio')
    
    # Process through pipeline
    result = call_handler.process_audio_turn(session_id, audio_bytes)
    
    if result:
        emit('ai_response', {
            'text': result['text'],
            'audio': result['audio'],
            'action': result.get('action'),  # booking_confirmed, etc.
            'data': result.get('data', {})
        })

@socketio.on('start_session')
def start_session(data):
    """Start a new voice conversation session"""
    customer_id = data.get('customer_id')
    call_type = data.get('type', 'booking')
    
    session = call_handler.create_session(request.sid, customer_id, call_type)
    
    # Generate and send opening message
    opening = call_handler.get_opening_message(session)
    emit('ai_response', opening)

@socketio.on('text_input')
def handle_text_input(data):
    """
    For testing: accept text instead of audio
    """
    session_id = request.sid
    user_text = data.get('text', '')
    
    result = call_handler.process_text_turn(session_id, user_text)
    
    if result:
        emit('ai_response', {
            'text': result['text'],
            'audio': result.get('audio'),
            'action': result.get('action'),
            'data': result.get('data', {})
        })

@socketio.on('end_session')
def end_session(data):
    """End conversation session"""
    call_handler.end_session(request.sid)
    emit('session_ended', {'message': 'Call ended. Thank you!'})

# ─────────────────────────────────────────────
# Main
# ─────────────────────────────────────────────

if __name__ == '__main__':
    print("=" * 50)
    print("  RestaurantVoiceAI — Starting Server")
    print("  Dashboard: http://localhost:5000")
    print("  Zero Cost | Open Source | GitHub Ready")
    print("=" * 50)
    socketio.run(app, host='0.0.0.0', port=5000, debug=True)
