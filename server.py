"""Sand Theft Detection Backend Server (Python, no MySQL).

This Flask app serves the web UI and provides REST APIs.

Persistence is file-based:
- Users: data/users.json
- Live device state: data/device_state.json (written by ws_server.py)
- Alerts: data/alerts.csv
- Activity log: data/activity_log.csv

Real-time ESP32 communication (plain WebSocket) is handled by `ws_server.py` on port 3000.
"""

from flask import Flask, request, jsonify, session, send_file
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
import json
import os
import csv
from typing import Optional
from functools import wraps

# ============================================
# Flask Application Setup
# ============================================

app = Flask(__name__)
app.config['SECRET_KEY'] = 'tamil-nadu-sand-theft-detection-2024'
app.config['SESSION_COOKIE_NAME'] = 'sandtheft_session'
CORS(app, supports_credentials=True)

# ============================================
# File-based Storage
# ============================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")

USERS_FILE = os.path.join(DATA_DIR, "users.json")
DEVICE_STATE_FILE = os.path.join(DATA_DIR, "device_state.json")
ALERTS_CSV = os.path.join(DATA_DIR, "alerts.csv")
ACTIVITY_CSV = os.path.join(DATA_DIR, "activity_log.csv")


def _ensure_data_dir():
    os.makedirs(DATA_DIR, exist_ok=True)


def _load_users():
    _ensure_data_dir()
    if not os.path.exists(USERS_FILE):
        # Default admin user
        users = {
            "tn123": {
                "officer_id": "tn123",
                "password_hash": generate_password_hash("tn123"),
                "name": "Admin Officer",
                "district": "Chennai",
                "email": None,
                "phone": None,
                "role": "admin",
                "status": "active",
                "created_at": datetime.now().isoformat(),
                "last_login": None,
            }
        }
        with open(USERS_FILE, "w", encoding="utf-8") as f:
            json.dump(users, f, indent=2)
        return users

    with open(USERS_FILE, "r", encoding="utf-8") as f:
        return json.load(f) or {}


def _save_users(users):
    _ensure_data_dir()
    with open(USERS_FILE, "w", encoding="utf-8") as f:
        json.dump(users, f, indent=2)


def _append_activity(officer_id: str, action: str, details: str, ip_address: Optional[str]):
    _ensure_data_dir()
    file_exists = os.path.exists(ACTIVITY_CSV)
    with open(ACTIVITY_CSV, "a", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        if not file_exists:
            writer.writerow(["timestamp", "officer_id", "action", "details", "ip_address"])
        writer.writerow([datetime.now().isoformat(), officer_id, action, details, ip_address or ""])


def _read_device_state():
    _ensure_data_dir()
    if not os.path.exists(DEVICE_STATE_FILE):
        return None
    try:
        with open(DEVICE_STATE_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def _read_recent_alerts(limit: int = 100):
    _ensure_data_dir()
    if not os.path.exists(ALERTS_CSV):
        return []

    rows = []
    try:
        with open(ALERTS_CSV, "r", newline="", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for r in reader:
                rows.append(r)
    except Exception:
        return []

    return rows[-limit:][::-1]

# ============================================
# Authentication Decorator
# ============================================

def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return jsonify({'success': False, 'message': 'Authentication required'}), 401
        return f(*args, **kwargs)
    return decorated_function

# ============================================
# Device State (In-Memory Cache)
# ============================================

device_state = {
    'weight': 0,
    'vibration': False,
    'gps': {'lat': None, 'lng': None, 'valid': False},
    'tollgate': {'angle': 0, 'status': 'closed'},
    'alarm': {'active': False, 'lastTriggered': None},
    'emergencyLight': {'active': False, 'lastTriggered': None},
    'overloadDetected': False,
    'vibrationDetected': False,
    'lastUpdate': None
}

# ============================================
# Authentication Routes
# ============================================

@app.route('/api/auth/login', methods=['POST'])
def login():
    """User login"""
    data = request.get_json()
    officer_id = data.get('officer_id')
    password = data.get('password')
    district = data.get('district')
    
    if not officer_id or not password:
        return jsonify({'success': False, 'message': 'Officer ID and password required'}), 400
    
    users = _load_users()
    user = users.get(officer_id)

    if user and user.get("status") == "active" and check_password_hash(user.get('password_hash', ''), password):
        user["last_login"] = datetime.now().isoformat()
        users[officer_id] = user
        _save_users(users)

        _append_activity(officer_id, "login", f"Logged in from {district}", request.remote_addr)

        # Set session
        session['user_id'] = officer_id
        session['officer_id'] = user['officer_id']
        session['name'] = user['name']
        session['district'] = user.get('district') or district
        session['role'] = user.get('role', 'officer')

        return jsonify({
            'success': True,
            'message': 'Login successful',
            'user': {
                'officerId': user['officer_id'],
                'name': user['name'],
                'district': user.get('district') or district,
                'role': user.get('role', 'officer')
            }
        })

    return jsonify({'success': False, 'message': 'Invalid credentials'}), 401

@app.route('/api/auth/register', methods=['POST'])
def register():
    """Register new user"""
    data = request.get_json()
    
    officer_id = data.get('officer_id')
    password = data.get('password')
    name = data.get('name')
    district = data.get('district')
    email = data.get('email')
    phone = data.get('phone')
    
    if not all([officer_id, password, name, district]):
        return jsonify({'success': False, 'message': 'All required fields must be filled'}), 400
    
    users = _load_users()
    if officer_id in users:
        return jsonify({'success': False, 'message': 'Officer ID already exists'}), 400

    password_hash = generate_password_hash(password)
    users[officer_id] = {
        "officer_id": officer_id,
        "password_hash": password_hash,
        "name": name,
        "district": district,
        "email": email,
        "phone": phone,
        "role": "officer",
        "status": "active",
        "created_at": datetime.now().isoformat(),
        "last_login": None,
    }
    _save_users(users)

    _append_activity(officer_id, "register", f"New user registered: {name}", request.remote_addr)

    return jsonify({'success': True, 'message': 'Registration successful. Please login.'})

@app.route('/api/auth/logout', methods=['POST'])
@login_required
def logout():
    """User logout"""
    officer_id = session.get('officer_id')
    
    if officer_id:
        _append_activity(officer_id, "logout", "Logged out", request.remote_addr)
    
    session.clear()
    return jsonify({'success': True, 'message': 'Logged out successfully'})

@app.route('/api/auth/session', methods=['GET'])
def check_session():
    """Check if user is logged in"""
    if 'user_id' in session:
        return jsonify({
            'success': True,
            'authenticated': True,
            'user': {
                'officerId': session.get('officer_id'),
                'name': session.get('name'),
                'district': session.get('district'),
                'role': session.get('role')
            }
        })
    else:
        return jsonify({'success': True, 'authenticated': False})

# ============================================
# Device Data Routes
# ============================================

@app.route('/api/status', methods=['GET'])
@login_required
def get_status():
    """Get current device status"""
    latest = _read_device_state()
    if latest and isinstance(latest, dict):
        device_state.update(latest)

    alerts = _read_recent_alerts(limit=50)

    return jsonify({'success': True, 'data': device_state, 'alerts': alerts})

@app.route('/api/alerts', methods=['GET'])
@login_required
def get_alerts():
    """Get all alerts"""
    alerts = _read_recent_alerts(limit=100)
    return jsonify({'success': True, 'alerts': alerts, 'count': len(alerts)})

@app.route('/api/alert/acknowledge/<int:alert_id>', methods=['POST'])
@login_required
def acknowledge_alert(alert_id):
    """Acknowledge an alert"""
    # File-based alert store doesn't support acknowledgement updates.
    return jsonify({'success': False, 'message': 'Acknowledge not supported in CSV mode'}), 400

# ============================================
# Static File Routes
# ============================================

@app.route('/')
def index():
    return send_file('index.html')

@app.route('/index.html')
def index_html():
    return send_file('index.html')

@app.route('/login.html')
def login_html():
    return send_file('login.html')

@app.route('/register.html')
def register_html():
    return send_file('register.html')

@app.route('/dashboard')
def dashboard():
    return send_file('dashboard.html')

@app.route('/dashboard.html')
def dashboard_html():
    return send_file('dashboard.html')

@app.route('/device-control')
def device_control():
    return send_file('device-control.html')

@app.route('/device-control.html')
def device_control_html():
    return send_file('device-control.html')

@app.route('/profile')
def profile():
    return send_file('profile.html')

@app.route('/profile.html')
def profile_html():
    return send_file('profile.html')

# ============================================
# Main
# ============================================

if __name__ == '__main__':
    print('\n' + '='*60)
    print('  Sand Theft Detection Backend Server')
    print('  Government of Tamil Nadu - PWD Mining Division')
    print('='*60)
    print('\n[System] Initializing...\n')
    
    _ensure_data_dir()
    _load_users()
    
    print('='*60)
    print('  Server running on http://localhost:5000')
    print('  WebSocket server ready')
    print('='*60)
    print('\n  Default Login:')
    print('  Officer ID: tn123')
    print('  Password: tn123')
    print('\n' + '='*60 + '\n')
    
    # Run server
    app.run(host='0.0.0.0', port=5000, debug=True)
