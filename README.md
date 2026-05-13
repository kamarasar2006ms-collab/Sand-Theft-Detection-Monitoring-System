# 🛡️ Sand Theft Detection System v2.0
## Government of Tamil Nadu - PWD Mining Division
## மணல் திருட்டு கண்காணிப்பு அமைப்பு

---

## 📋 System Overview

Complete IoT-based sand theft detection and monitoring system with:
- ✅ **Python Flask Backend** with file-based storage (JSON + CSV)
- ✅ **Real-time WebSocket Communication** (Plain WebSocket server on port 3000)
- ✅ **User Authentication System** (Login/Register)
- ✅ **ESP32 Integration** with multiple sensors
- ✅ **Web Dashboard** for monitoring and control
- ✅ **CSV logs** for device data and alerts

### 🔄 Updated Component Names

| Previous Name | New Name | Hardware Pin |
|--------------|----------|--------------|
| Servo Motor | **Tollgate** | GPIO 5 |
| Relay 1 (LED) | **Alarm** | GPIO 25 |
| Relay 2 (Buzzer) | **Emergency Light** | GPIO 26 |

---

## 🚀 Quick Start

### 1️⃣ Prerequisites

**Required Software:**
- Python 3.8 or higher
- MySQL Server (XAMPP recommended for Windows)
- Arduino IDE (for ESP32)
- Web Browser (Chrome/Firefox/Edge)

### 2️⃣ Installation Steps

#### **Step 1: Install MySQL**

Download and install XAMPP:
- Visit: https://www.apachefriends.org/
- Install XAMPP
- Start MySQL service from XAMPP Control Panel

#### **Step 2: Run the Server**

Simply **double-click** the `start_server.bat` file!

The batch file will automatically:
- ✅ Check if Python is installed
- ✅ Create a virtual environment
- ✅ Install all dependencies
- ✅ Create local data files under `data/`
- ✅ Start the WebSocket server (`ws_server.py`) and Flask server (`server.py`)

**Or run manually:**

```bat
cd E:\sandtheft
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
REM Terminal 1:
python ws_server.py

REM Terminal 2:
python server.py
```

Tip: for non-interactive startup, you can create a `.env` file in `E:\sandtheft`:
```env
WS_HOST=0.0.0.0
WS_PORT=3000
```

#### **Step 3: Access the System**

Open browser and go to:
```
http://localhost:5000/login.html
```

**Default Admin Account:**
```
Officer ID: tn123
Password:   tn123
```

---

## 🔐 User Management

### Login

1. Go to `http://localhost:5000/login.html`
2. Enter Officer ID and Password
3. Select your District
4. Click "Login"

### Register New Account

1. Go to `http://localhost:5000/register.html`
2. Fill in all required fields:
   - Officer ID (unique identifier)
   - Full Name
   - Password (min 6 characters)
   - Confirm Password
   - District
   - Email (optional)
   - Phone (optional)
3. Click "Create Account"
4. Login with your new credentials

---

## 🗄️ Database Schema

The system automatically creates the following tables in MySQL:

### 1. `users` Table
```sql
- id (Primary Key)
- officer_id (Unique)
- password_hash
- name
- district
- email
- phone
- role (officer/admin)
- status (active/inactive)
- created_at
- last_login
```

### 2. `device_data` Table
```sql
- id (Primary Key)
- weight
- vibration
- gps_lat, gps_lng, gps_valid
- tollgate_angle, tollgate_status
- alarm_active
- emergency_light_active
- overload_detected
- vibration_detected
- timestamp
```

### 3. `alerts` Table
```sql
- id (Primary Key)
- alert_type (OVERLOAD/VIBRATION)
- message
- gps_lat, gps_lng, gps_valid
- weight
- acknowledged
- acknowledged_by
- acknowledged_at
- timestamp
```

### 4. `activity_log` Table
```sql
- id (Primary Key)
- officer_id
- action
- details
- ip_address
- timestamp
```

---

## 🔌 ESP32 Configuration

### Hardware Connections

```
┌─────────────────┬──────────────┬─────────────────┐
│ Component       │ ESP32 Pin    │ Purpose         │
├─────────────────┼──────────────┼─────────────────┤
│ HX711 DT        │ GPIO 18      │ Weight Data     │
│ HX711 SCK       │ GPIO 19      │ Weight Clock    │
│ Vibration       │ GPIO 4       │ Sensor Input    │
│ Alarm           │ GPIO 25      │ Control Output  │
│ Emergency Light │ GPIO 26      │ Control Output  │
│ Tollgate        │ GPIO 5       │ Servo PWM       │
│ GPS RX          │ GPIO 16      │ GPS Data        │
│ GPS TX          │ GPIO 17      │ GPS Data        │
│ LCD SDA         │ GPIO 21      │ I2C Data        │
│ LCD SCL         │ GPIO 22      │ I2C Clock       │
└─────────────────┴──────────────┴─────────────────┘
```

### Arduino Libraries Required

Install via **Tools → Manage Libraries**:

```
✓ Wire (built-in)
✓ LiquidCrystal_I2C
✓ HX711
✓ TinyGPS++
✓ ESP32Servo
✓ WiFi (ESP32 built-in)
✓ ArduinoJson (by Benoit Blanchon)
✓ python-socketio (for Socket.IO)
```

For Socket.IO, you need:
- WebSockets library by Markus Sattler
- SocketIoClient library

### Update WiFi & Server Settings

Open `esp32_updated.ino` and modify:

```cpp
// WiFi Configuration
const char* ssid = "YOUR_WIFI_NAME";
const char* password = "YOUR_WIFI_PASSWORD";

// Server Configuration  
const char* server_host = "192.168.1.100";  // Your PC's IP
const uint16_t server_port = 5000;           // Flask server port
```

**Find your PC's IP:**
- Windows: Open CMD → type `ipconfig` → look for IPv4 Address
- Example: `192.168.1.100`

---

## 📡 System Architecture

```
┌─────────────────┐
│     ESP32       │
│  + Sensors      │
│  + Actuators    │
└────────┬────────┘
         │
         │ Socket.IO (WiFi)
         ▼
┌─────────────────┐
│  Python Flask   │
│   + SocketIO    │
│   + MySQL DB    │
└────────┬────────┘
         │
         │ HTTP/WebSocket
         ▼
┌─────────────────┐
│  Web Browser    │
│   Dashboard     │
└─────────────────┘
```

---

## 🎯 System Features

### Automatic Detection

#### 1. **Overload Detection** (Weight > 1000g)
- ✅ Alarm activates
- ✅ Emergency light turns on
- ✅ Tollgate closes
- ✅ LCD displays warning
- ✅ Alert saved to database
- ✅ GPS coordinates captured
- ⏱️ Auto-reset after 20 seconds

#### 2. **Vibration Detection**
- ✅ Alarm activates
- ✅ Emergency light turns on
- ✅ Tollgate closes
- ✅ GPS location tracked
- ✅ Alert sent to dashboard
- ⏱️ Auto-reset after 5 seconds

### Manual Controls

From the dashboard, you can:
- 🔓 Open/Close Tollgate
- 🔔 Activate/Deactivate Alarm
- 💡 Turn Emergency Light On/Off
- 📍 View Live GPS Location
- 📊 Monitor Real-time Weight
- 📋 View Alert History
- ✅ Acknowledge Alerts

---

## 🌐 API Endpoints

### Authentication

```
POST   /api/auth/login        - User login
POST   /api/auth/register     - Create new account
POST   /api/auth/logout       - Logout
GET    /api/auth/session      - Check session
```

### Device Data

```
GET    /api/status            - Get current device status
GET    /api/alerts            - Get all alerts
POST   /api/alert/acknowledge/:id - Acknowledge alert
```

### Socket.IO Events

**From ESP32:**
```javascript
socket.emit('sensor_data', {
    weight: 450.5,
    vibration: false,
    tollgate: { angle: 0, status: 'open' },
    alarm: false,
    emergencyLight: false,
    gps: { lat: 11.123, lng: 78.456, valid: true }
});
```

**From Dashboard:**
```javascript
socket.emit('control_command', {
    device: 'tollgate',
    action: 'open'
});
```

**To Clients:**
```javascript
socket.on('device_update', (data) => {
    // Real-time device updates
});
```

---

## 🔧 Configuration

### MySQL Configuration

Edit `server.py` if you have a different MySQL setup:

```python
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': '',  # Enter your MySQL password
    'database': 'sand_theft_db'
}
```

### Port Configuration

Default ports:
- **Web Server:** 5000
- **WebSocket:** 5000 (same as HTTP)

To change port, edit `server.py`:
```python
socketio.run(app, host='0.0.0.0', port=5000)
```

---

## 🐛 Troubleshooting

### Server Won't Start

**Error:** `ModuleNotFoundError: No module named 'flask'`

**Solution:** Install dependencies
```bash
pip install -r requirements.txt
```

---

### MySQL Connection Error

**Error:** `Error connecting to MySQL`

**Solutions:**
1. Start MySQL from XAMPP Control Panel
2. Check MySQL is running: `services.msc` → MySQL
3. Verify credentials in `server.py`
4. Test connection: `mysql -u root -p`

---

### ESP32 Won't Connect

**Problem:** ESP32 not connecting to WiFi

**Solutions:**
1. Check WiFi SSID and password in code
2. Ensure 2.4GHz WiFi (ESP32 doesn't support 5GHz)
3. Check Serial Monitor for error messages
4. Try moving ESP32 closer to router

---

### Dashboard Shows "Disconnected"

**Solutions:**
1. Verify server is running (`start_server.bat`)
2. Check browser console (F12) for errors
3. Ensure firewall allows port 5000
4. Try refreshing the page

---

## 📊 Usage Guide

### Daily Operations

1. **Start System**
   - Double-click `start_server.bat`
   - Power on ESP32
   - Login to dashboard

2. **Monitor Activity**
   - Watch real-time sensor data
   - Check for alerts
   - View GPS locations

3. **Respond to Alerts**
   - Click "Acknowledge" on alerts
   - Review GPS coordinates
   - Take appropriate action

4. **Manual Controls**
   - Open/close tollgate as needed
   - Test alarm and light
   - Verify system status

---

## 🔒 Security Best Practices

### For Production Deployment:

1. **Change Default Password**
   ```python
   # Update tn123 password in database
   ```

2. **Use Strong Passwords**
   - Minimum 8 characters
   - Mix of letters, numbers, symbols

3. **Enable HTTPS**
   - Get SSL certificate
   - Configure Flask for HTTPS

4. **Database Security**
   - Use strong MySQL password
   - Limit network access
   - Regular backups

5. **Firewall Rules**
   - Restrict port 5000 to authorized IPs
   - Use VPN for remote access

---

## 📞 Support

**Department:** Public Works Department - Mining & Geology Wing

**Technical Support:**
- Email: support@tnpwd.gov.in
- Phone: +91-44-XXXX-XXXX

**For Issues:**
1. Check this README
2. Review error logs in terminal
3. Contact technical support

---

## 📝 Change Log

### Version 2.0.0 (Current)
- ✅ Migrated from Node.js to Python Flask
- ✅ Added MySQL database integration
- ✅ Implemented user authentication system
- ✅ Added user registration functionality
- ✅ Renamed components (Servo→Tollgate, etc.)
- ✅ Created start_server.bat for easy startup
- ✅ Enhanced alert management
- ✅ Improved activity logging

---

## 📄 File Structure

```
E:\sandtheft\
│
├── server.py                      # Python Flask backend
├── requirements.txt               # Python dependencies
├── start_server.bat              # Windows startup script
│
├── login.html                    # Login page
├── register.html                 # Registration page
├── device-control.html           # Device control dashboard
│
├── websocket-client-python.js    # Frontend WebSocket client
├── styles.css                    # Stylesheets
│
├── esp32_updated.ino             # ESP32 Arduino code
│
├── README.md                     # This file
└── SETUP_GUIDE.md               # Detailed setup guide
```

---

## ✅ Quick Checklist

- [ ] Python 3.8+ installed
- [ ] MySQL/XAMPP installed and running
- [ ] Dependencies installed (`pip install -r requirements.txt`)
- [ ] Server started (`start_server.bat`)
- [ ] ESP32 code uploaded
- [ ] WiFi credentials configured in ESP32
- [ ] Server IP configured in ESP32
- [ ] Logged in to dashboard
- [ ] All sensors working
- [ ] Tested manual controls

---

## 📜 License

© 2024 Government of Tamil Nadu  
Public Works Department - Mining & Geology Wing

This software is developed for official government use.  
Unauthorized access, use, or distribution is prohibited.

---

## 🙏 Acknowledgments

Developed for the Government of Tamil Nadu  
To combat illegal sand mining and protect natural resources

**System Version:** 2.0.0  
**Last Updated:** April 2026  
**Maintained by:** PWD Mining Division IT Team

---

**For the latest updates and documentation, visit:**  
http://localhost:5000 (when server is running)

---
