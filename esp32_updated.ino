#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include "HX711.h"
#include <TinyGPS++.h>
#include <HardwareSerial.h>
#include <ESP32Servo.h>
#include <WiFi.h>
#include <WebSocketsClient.h>
#include <ArduinoJson.h>

// ============================================
// WiFi Configuration
// ============================================
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// WebSocket Server Configuration
const char* ws_host = "192.168.1.100";  // Your server IP
const uint16_t ws_port = 3000;

// ============================================
// PIN DEFINITIONS
// ============================================
#define DT 18
#define SCK 19
#define VIBRATION_PIN 4

// UPDATED: Relay names changed
#define ALARM_PIN 25              // Previously RELAY_LED
#define EMERGENCY_LIGHT_PIN 26    // Previously RELAY_BUZZER

// UPDATED: Servo renamed to Tollgate
#define TOLLGATE_PIN 5            // Previously SERVO_PIN

// ============================================
// OBJECTS
// ============================================
HX711 scale;
LiquidCrystal_I2C lcd(0x27, 16, 2);
TinyGPSPlus gps;
HardwareSerial gpsSerial(2);
Servo tollgate;                   // Previously myServo
WebSocketsClient webSocket;

// ============================================
// VARIABLES
// ============================================
float calibration_factor = -202.43;
float weight = 0;
bool overloadTriggered = false;
unsigned long tollgateStartTime = 0;
unsigned long lastWSUpdate = 0;
const unsigned long WS_UPDATE_INTERVAL = 1000; // Send data every 1 second

// ============================================
// WebSocket Event Handler
// ============================================
void webSocketEvent(WStype_t type, uint8_t * payload, size_t length) {
  switch(type) {
    case WStype_DISCONNECTED:
      Serial.println("[WebSocket] Disconnected");
      break;
      
    case WStype_CONNECTED:
      Serial.println("[WebSocket] Connected to server");
      // Send initial connection message
      sendStatus("ESP32 connected and ready");
      break;
      
    case WStype_TEXT:
      Serial.printf("[WebSocket] Received: %s\n", payload);
      handleWebSocketMessage((char*)payload);
      break;
      
    case WStype_ERROR:
      Serial.println("[WebSocket] Error");
      break;
  }
}

// ============================================
// Handle incoming WebSocket commands
// ============================================
void handleWebSocketMessage(char* payload) {
  StaticJsonDocument<512> doc;
  DeserializationError error = deserializeJson(doc, payload);
  
  if (error) {
    Serial.println("[JSON] Parse error");
    return;
  }
  
  const char* type = doc["type"];
  
  if (strcmp(type, "control_command") == 0) {
    const char* device = doc["device"];
    const char* action = doc["action"];
    
    if (strcmp(device, "tollgate") == 0) {
      if (strcmp(action, "open") == 0) {
        tollgate.write(0);
        Serial.println("[Control] Tollgate opened");
      } else if (strcmp(action, "close") == 0) {
        tollgate.write(90);
        Serial.println("[Control] Tollgate closed");
      } else if (strcmp(action, "set_angle") == 0) {
        int angle = doc["angle"] | 90;
        angle = constrain(angle, 0, 180);
        tollgate.write(angle);
        Serial.printf("[Control] Tollgate angle set to %d\n", angle);
      }
    } else if (strcmp(device, "alarm") == 0) {
      if (strcmp(action, "on") == 0) {
        digitalWrite(ALARM_PIN, HIGH);
      } else if (strcmp(action, "off") == 0) {
        digitalWrite(ALARM_PIN, LOW);
      }
    } else if (strcmp(device, "emergency_light") == 0) {
      if (strcmp(action, "on") == 0) {
        digitalWrite(EMERGENCY_LIGHT_PIN, HIGH);
      } else if (strcmp(action, "off") == 0) {
        digitalWrite(EMERGENCY_LIGHT_PIN, LOW);
      }
    }
  }
}

// ============================================
// Send sensor data to server
// ============================================
void sendSensorData() {
  StaticJsonDocument<1024> doc;
  doc["type"] = "sensor_data";
  doc["weight"] = weight;
  doc["vibration"] = digitalRead(VIBRATION_PIN) == HIGH;
  
  // Tollgate data (renamed from servo)
  JsonObject tollgateObj = doc.createNestedObject("tollgate");
  int tollgateAngle = tollgate.read();
  tollgateObj["angle"] = tollgateAngle;
  tollgateObj["status"] = (tollgateAngle > 45) ? "closed" : "open";
  
  // Alarm (renamed from relay1/LED)
  doc["alarm"] = digitalRead(ALARM_PIN) == HIGH;
  
  // Emergency Light (renamed from relay2/buzzer)
  doc["emergencyLight"] = digitalRead(EMERGENCY_LIGHT_PIN) == HIGH;
  
  // GPS data
  JsonObject gpsObj = doc.createNestedObject("gps");
  if (gps.location.isValid()) {
    gpsObj["lat"] = gps.location.lat();
    gpsObj["lng"] = gps.location.lng();
    gpsObj["valid"] = true;
  } else {
    gpsObj["lat"] = nullptr;
    gpsObj["lng"] = nullptr;
    gpsObj["valid"] = false;
  }
  
  // Event flags
  doc["overloadDetected"] = overloadTriggered;
  doc["vibrationDetected"] = digitalRead(VIBRATION_PIN) == HIGH;
  
  String jsonString;
  serializeJson(doc, jsonString);
  webSocket.sendTXT(jsonString);
}

// ============================================
// Send status message
// ============================================
void sendStatus(const char* message) {
  StaticJsonDocument<256> doc;
  doc["type"] = "esp32_status";
  doc["status"] = "online";
  doc["message"] = message;
  
  String jsonString;
  serializeJson(doc, jsonString);
  webSocket.sendTXT(jsonString);
}

// ============================================
// SETUP
// ============================================
void setup() {
  Serial.begin(115200);
  Serial.println("\n\n=================================");
  Serial.println("Sand Theft Detection System v2.0");
  Serial.println("=================================\n");

  // HX711 Load Cell
  Serial.println("[Init] Initializing HX711...");
  scale.begin(DT, SCK);
  scale.set_scale(calibration_factor);
  scale.tare();
  Serial.println("[Init] HX711 ready");

  // Vibration Sensor
  pinMode(VIBRATION_PIN, INPUT);
  Serial.println("[Init] Vibration sensor ready");

  // Alarm (renamed from RELAY_LED)
  pinMode(ALARM_PIN, OUTPUT);
  digitalWrite(ALARM_PIN, LOW);
  Serial.println("[Init] Alarm ready");

  // Emergency Light (renamed from RELAY_BUZZER)
  pinMode(EMERGENCY_LIGHT_PIN, OUTPUT);
  digitalWrite(EMERGENCY_LIGHT_PIN, LOW);
  Serial.println("[Init] Emergency light ready");

  // LCD Display
  lcd.init();
  lcd.backlight();
  Serial.println("[Init] LCD display ready");

  // Tollgate (renamed from Servo)
  tollgate.attach(TOLLGATE_PIN);
  tollgate.write(0);  // Open position
  Serial.println("[Init] Tollgate ready (position: OPEN)");

  // GPS Module
  gpsSerial.begin(9600, SERIAL_8N1, 16, 17);
  Serial.println("[Init] GPS module ready");

  // WiFi Connection
  Serial.print("[WiFi] Connecting to ");
  Serial.println(ssid);
  WiFi.begin(ssid, password);
  
  lcd.setCursor(0, 0);
  lcd.print("Connecting WiFi");
  
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n[WiFi] Connected!");
    Serial.print("[WiFi] IP Address: ");
    Serial.println(WiFi.localIP());
    
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("WiFi Connected");
    lcd.setCursor(0, 1);
    lcd.print(WiFi.localIP());
    delay(2000);
  } else {
    Serial.println("\n[WiFi] Connection failed - running in offline mode");
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("WiFi Failed");
    lcd.setCursor(0, 1);
    lcd.print("Offline Mode");
    delay(2000);
  }

  // WebSocket Connection
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("[WebSocket] Connecting to ");
    Serial.print(ws_host);
    Serial.print(":");
    Serial.println(ws_port);
    
    webSocket.begin(ws_host, ws_port, "/");
    webSocket.onEvent(webSocketEvent);
    webSocket.setReconnectInterval(5000);
    
    Serial.println("[WebSocket] Client initialized");
  }

  // Ready
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("System Ready");
  lcd.setCursor(0, 1);
  lcd.print("Monitoring...");
  delay(2000);
  lcd.clear();
  
  Serial.println("\n[System] All systems operational\n");
}

// ============================================
// MAIN LOOP
// ============================================
void loop() {
  // WebSocket loop
  webSocket.loop();

  // -------- WEIGHT MEASUREMENT --------
  weight = scale.get_units(15);

  // Filter noise
  if (weight < 20 && weight > -20) {
    weight = 0;
  }

  // -------- VIBRATION DETECTION --------
  int vibration = digitalRead(VIBRATION_PIN);

  // -------- GPS UPDATE --------
  while (gpsSerial.available()) {
    gps.encode(gpsSerial.read());
  }

  // -------- SERIAL MONITORING --------
  Serial.print("Weight: ");
  Serial.print(weight);
  Serial.print(" g | Vibration: ");
  Serial.print(vibration == HIGH ? "DETECTED" : "NO");
  Serial.print(" | Tollgate: ");
  Serial.println(tollgate.read() > 45 ? "CLOSED" : "OPEN");

  // -------- CONDITION 1: OVERLOAD DETECTION --------
  if (weight > 1000 && !overloadTriggered) {

    Serial.println("\n⚠️  OVERLOAD DETECTED ⚠️");

    // Activate alarm
    digitalWrite(ALARM_PIN, HIGH);
    
    // Activate emergency light
    digitalWrite(EMERGENCY_LIGHT_PIN, HIGH);

    // Display warning on LCD
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("OVERLOAD VEHICLE");
    lcd.setCursor(0, 1);
    lcd.print("PLEASE CHECK");

    // Close tollgate
    tollgate.write(90);
    
    overloadTriggered = true;
    tollgateStartTime = millis();

    // Send alert to server
    if (WiFi.status() == WL_CONNECTED) {
      sendSensorData();
    }
  }

  // -------- TOLLGATE AUTO-OPEN TIMER (20 seconds) --------
  if (overloadTriggered && millis() - tollgateStartTime > 20000) {
    tollgate.write(0);  // Open tollgate
    digitalWrite(ALARM_PIN, LOW);
    digitalWrite(EMERGENCY_LIGHT_PIN, LOW);
    overloadTriggered = false;
    
    Serial.println("[System] Overload timer expired - tollgate opened");
  }

  // -------- CONDITION 2: VIBRATION DETECTION --------
  if (vibration == HIGH) {

    Serial.println("\n⚠️  VIBRATION DETECTED ⚠️");
    Serial.println("[Alert] Possible unauthorized activity");

    // Activate alarm
    digitalWrite(ALARM_PIN, HIGH);
    
    // Activate emergency light
    digitalWrite(EMERGENCY_LIGHT_PIN, HIGH);

    // Close tollgate
    tollgate.write(90);

    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("NEW ACTIVITY");
    lcd.setCursor(0, 1);
    lcd.print("TRACKING GPS");

    // Get GPS coordinates
    if (gps.location.isValid()) {
      float lat = gps.location.lat();
      float lng = gps.location.lng();

      Serial.print("📍 Latitude: ");
      Serial.println(lat, 6);
      Serial.print("📍 Longitude: ");
      Serial.println(lng, 6);
      Serial.print("🗺️  Map: https://maps.google.com/?q=");
      Serial.print(lat, 6);
      Serial.print(",");
      Serial.println(lng, 6);
    } else {
      Serial.println("❌ GPS not fixed yet");
    }

    // Send alert to server
    if (WiFi.status() == WL_CONNECTED) {
      sendSensorData();
    }

    delay(5000);   // Keep alarm active for 5 seconds

    // Deactivate alarm and open tollgate
    tollgate.write(0);
    digitalWrite(ALARM_PIN, LOW);
    digitalWrite(EMERGENCY_LIGHT_PIN, LOW);
  }

  // -------- NORMAL DISPLAY --------
  if (weight <= 1000 && vibration == LOW && !overloadTriggered) {
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("Weight:");
    lcd.setCursor(0, 1);
    lcd.print(weight);
    lcd.print(" g");
  }

  // -------- SEND DATA TO SERVER --------
  if (WiFi.status() == WL_CONNECTED && millis() - lastWSUpdate > WS_UPDATE_INTERVAL) {
    sendSensorData();
    lastWSUpdate = millis();
  }

  delay(500);
}
