# ESP32 Line Following Robot API Specification

This document describes the API endpoints and WebSocket protocol that your ESP32 must implement to work with the UI dashboard.

## Connection Methods

The UI supports two connection methods:
1. **WebSocket** (preferred) - Real-time bidirectional communication
2. **HTTP REST API** (fallback) - Polling-based communication

## HTTP REST API Endpoints

All API endpoints should be accessible at `http://<ESP32_IP>/api/<endpoint>`

### 1. POST `/api/run`
Starts the line following robot.

**Request:**
```json
POST /api/run
Content-Type: application/json

{}
```

**Response:**
```json
{
  "success": true,
  "message": "Robot started",
  "status": "running"
}
```

**Error Response:**
```json
{
  "success": false,
  "message": "Error message here"
}
```

### 2. POST `/api/stop`
Stops the line following robot.

**Request:**
```json
POST /api/stop
Content-Type: application/json

{}
```

**Response:**
```json
{
  "success": true,
  "message": "Robot stopped",
  "status": "stopped"
}
```

### 3. POST `/api/calibrate`
Starts sensor calibration process.

**Request:**
```json
POST /api/calibrate
Content-Type: application/json

{}
```

**Response:**
```json
{
  "success": true,
  "message": "Calibration started",
  "status": "calibrating"
}
```

### 4. POST `/api/save_calibration`
Saves the current calibration values to EEPROM/NVS.

**Request:**
```json
POST /api/save_calibration
Content-Type: application/json

{}
```

**Response:**
```json
{
  "success": true,
  "message": "Calibration saved"
}
```

### 5. GET `/api/status`
Returns the current robot status and sensor data.

**Request:**
```
GET /api/status
```

**Response:**
```json
{
  "status": "running",  // "running", "stopped", "calibrating"
  "sensors": [
    {"id": 0, "value": 2500, "detected": 1},
    {"id": 1, "value": 3200, "detected": 0},
    {"id": 2, "value": 2800, "detected": 1},
    // ... more sensors
  ],
  "timestamp": 1234567890
}
```

**Status Values:**
- `"stopped"` - Robot is stopped
- `"running"` - Robot is following the line
- `"calibrating"` - Robot is calibrating sensors
- `"active"` - Alternative to "running" (also accepted)

## WebSocket Protocol

The UI connects to `ws://<ESP32_IP>:<port>` (default port: 81)

### Connection
- Client connects to WebSocket server
- Server should send welcome message on connection

### Message Format
All messages are JSON strings.

### Server → Client Messages

#### Status Update
Sent periodically or when status changes:
```json
{
  "type": "status",
  "status": "running",
  "sensors": [
    {"id": 0, "value": 2500, "detected": 1},
    {"id": 1, "value": 3200, "detected": 0}
  ],
  "timestamp": 1234567890
}
```

#### Calibration Progress
Sent during calibration:
```json
{
  "type": "calibration",
  "progress": 50,  // 0-100
  "message": "Calibrating sensor 5..."
}
```

### Client → Server Messages

The UI may send commands via WebSocket (optional):
```json
{
  "type": "command",
  "action": "run"  // "run", "stop", "calibrate", "save_calibration"
}
```

## Example ESP32 Arduino Code Structure

```cpp
#include <WiFi.h>
#include <WebSocketsServer.h>
#include <ArduinoJson.h>
#include <AsyncTCP.h>
#include <ESPAsyncWebServer.h>

AsyncWebServer server(80);
WebSocketsServer webSocket(81);

String robotStatus = "stopped";
bool isCalibrating = false;

void setup() {
  // Initialize WiFi
  WiFi.softAP("LineFollower", "password123");
  IPAddress IP = WiFi.softAPIP();
  Serial.print("AP IP address: ");
  Serial.println(IP);

  // Setup API endpoints
  server.on("/api/run", HTTP_POST, handleRun);
  server.on("/api/stop", HTTP_POST, handleStop);
  server.on("/api/calibrate", HTTP_POST, handleCalibrate);
  server.on("/api/save_calibration", HTTP_POST, handleSaveCalibration);
  server.on("/api/status", HTTP_GET, handleStatus);
  
  server.begin();
  
  // Setup WebSocket
  webSocket.begin();
  webSocket.onEvent(webSocketEvent);
}

void handleRun(AsyncWebServerRequest *request) {
  robotStatus = "running";
  // Start line following logic here
  
  AsyncResponseStream *response = request->beginResponseStream("application/json");
  DynamicJsonDocument doc(1024);
  doc["success"] = true;
  doc["message"] = "Robot started";
  doc["status"] = robotStatus;
  serializeJson(doc, *response);
  request->send(response);
}

void handleStop(AsyncWebServerRequest *request) {
  robotStatus = "stopped";
  // Stop motors here
  
  AsyncResponseStream *response = request->beginResponseStream("application/json");
  DynamicJsonDocument doc(1024);
  doc["success"] = true;
  doc["message"] = "Robot stopped";
  doc["status"] = robotStatus;
  serializeJson(doc, *response);
  request->send(response);
}

void handleCalibrate(AsyncWebServerRequest *request) {
  robotStatus = "calibrating";
  isCalibrating = true;
  // Start calibration process
  
  AsyncResponseStream *response = request->beginResponseStream("application/json");
  DynamicJsonDocument doc(1024);
  doc["success"] = true;
  doc["message"] = "Calibration started";
  doc["status"] = robotStatus;
  serializeJson(doc, *response);
  request->send(response);
}

void handleSaveCalibration(AsyncWebServerRequest *request) {
  // Save calibration to EEPROM/NVS
  // EEPROM.put(0, calibrationData);
  
  AsyncResponseStream *response = request->beginResponseStream("application/json");
  DynamicJsonDocument doc(1024);
  doc["success"] = true;
  doc["message"] = "Calibration saved";
  serializeJson(doc, *response);
  request->send(response);
}

void handleStatus(AsyncWebServerRequest *request) {
  AsyncResponseStream *response = request->beginResponseStream("application/json");
  DynamicJsonDocument doc(2048);
  doc["status"] = robotStatus;
  
  JsonArray sensors = doc.createNestedArray("sensors");
  for (int i = 0; i < NUM_SENSORS; i++) {
    JsonObject sensor = sensors.createNestedObject();
    sensor["id"] = i;
    sensor["value"] = readSensor(i);
    sensor["detected"] = (readSensor(i) > THRESHOLD) ? 1 : 0;
  }
  
  doc["timestamp"] = millis();
  serializeJson(doc, *response);
  request->send(response);
}

void webSocketEvent(uint8_t num, WStype_t type, uint8_t * payload, size_t length) {
  if (type == WStype_CONNECTED) {
    Serial.printf("Client connected: %u\n", num);
    // Send initial status
    sendStatusUpdate();
  } else if (type == WStype_DISCONNECTED) {
    Serial.printf("Client disconnected: %u\n", num);
  } else if (type == WStype_TEXT) {
    // Handle incoming message
    DynamicJsonDocument doc(1024);
    deserializeJson(doc, payload);
    
    String action = doc["action"];
    if (action == "run") handleRunCommand();
    else if (action == "stop") handleStopCommand();
    // ... etc
  }
}

void sendStatusUpdate() {
  DynamicJsonDocument doc(2048);
  doc["type"] = "status";
  doc["status"] = robotStatus;
  
  JsonArray sensors = doc.createNestedArray("sensors");
  for (int i = 0; i < NUM_SENSORS; i++) {
    JsonObject sensor = sensors.createNestedObject();
    sensor["id"] = i;
    sensor["value"] = readSensor(i);
    sensor["detected"] = (readSensor(i) > THRESHOLD) ? 1 : 0;
  }
  
  doc["timestamp"] = millis();
  
  String output;
  serializeJson(doc, output);
  webSocket.broadcastTXT(output);
}

void loop() {
  webSocket.loop();
  
  // Send status updates every 500ms
  static unsigned long lastUpdate = 0;
  if (millis() - lastUpdate > 500) {
    sendStatusUpdate();
    lastUpdate = millis();
  }
  
  // Your line following logic here
  if (robotStatus == "running") {
    // PID control, motor control, etc.
  }
}
```

## Required Libraries

For ESP32:
- `WiFi` (built-in)
- `WebSocketsServer` (install via Library Manager)
- `ArduinoJson` (install via Library Manager)
- `ESPAsyncWebServer` (install via Library Manager)
- `AsyncTCP` (install via Library Manager)

## Testing

You can test the API using curl:

```bash
# Test status endpoint
curl http://192.168.4.1/api/status

# Test run command
curl -X POST http://192.168.4.1/api/run -H "Content-Type: application/json" -d "{}"

# Test stop command
curl -X POST http://192.168.4.1/api/stop -H "Content-Type: application/json" -d "{}"
```

## Notes

1. The UI polls `/api/status` every 500ms if WebSocket is not available
2. All JSON responses should include proper Content-Type headers
3. Handle CORS if needed (the UI runs from file:// or localhost)
4. The UI automatically falls back to HTTP-only mode if WebSocket fails
5. Sensor data format: array of objects with `id`, `value`, and `detected` fields
6. Status should be one of: "stopped", "running", "calibrating", or "active"

