# How to Connect to Your ESP32 and Find Its IP Address

This guide will help you connect your ESP32 to the UI dashboard and find its IP address.

## Method 1: ESP32 in Access Point (AP) Mode (Recommended for First Time)

In AP mode, the ESP32 creates its own WiFi network that you can connect to directly.

### Step 1: Upload Code to ESP32

Upload this basic code to your ESP32 to create an access point:

```cpp
#include <WiFi.h>

const char* ssid = "LineFollower_Robot";
const char* password = "12345678";  // Optional, can be empty for open network

void setup() {
  Serial.begin(115200);
  delay(1000);
  
  // Create Access Point
  WiFi.mode(WIFI_AP);
  WiFi.softAP(ssid, password);
  
  IPAddress IP = WiFi.softAPIP();
  Serial.print("AP IP address: ");
  Serial.println(IP);
  Serial.print("SSID: ");
  Serial.println(ssid);
  Serial.println("Connect to this network and use the IP above in the UI");
}

void loop() {
  delay(1000);
}
```

### Step 2: Find the IP Address

1. **From Serial Monitor:**
   - Open Arduino IDE Serial Monitor (115200 baud)
   - Upload the code
   - The IP address will be printed (usually `192.168.4.1`)

2. **From Your Computer:**
   - Connect your computer/phone to the WiFi network: `LineFollower_Robot`
   - Open Command Prompt (Windows) or Terminal (Mac/Linux)
   - Type: `ipconfig` (Windows) or `ifconfig` (Mac/Linux)
   - Look for the gateway IP address (usually `192.168.4.1`)

### Step 3: Connect in the UI

1. Open the dashboard UI
2. Enter IP address: `192.168.4.1` (or the IP shown in Serial Monitor)
3. Enter WebSocket port: `81` (default)
4. Click **Connect**

---

## Method 2: ESP32 Connected to Your WiFi (Station Mode)

In Station mode, the ESP32 connects to your existing WiFi network.

### Step 1: Upload Code to ESP32

```cpp
#include <WiFi.h>

const char* ssid = "YOUR_WIFI_NAME";      // Your WiFi network name
const char* password = "YOUR_WIFI_PASSWORD";  // Your WiFi password

void setup() {
  Serial.begin(115200);
  delay(1000);
  
  // Connect to WiFi
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);
  
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  
  Serial.println();
  Serial.print("Connected! IP address: ");
  Serial.println(WiFi.localIP());
  Serial.print("Use this IP in the UI dashboard");
}

void loop() {
  delay(1000);
}
```

### Step 2: Find the IP Address

1. **From Serial Monitor:**
   - Open Serial Monitor (115200 baud)
   - The IP address will be printed after "Connected!"

2. **From Your Router:**
   - Log into your router's admin panel (usually `192.168.1.1` or `192.168.0.1`)
   - Look for connected devices
   - Find your ESP32 (might show as "ESP32" or MAC address)

3. **Using Network Scanner:**
   - Use apps like "Fing" (mobile) or "Advanced IP Scanner" (Windows)
   - Scan your network for devices
   - Look for ESP32 device

4. **Using Command Line:**
   ```bash
   # Windows
   arp -a
   
   # Mac/Linux
   arp -a | grep -i esp
   ```

### Step 3: Connect in the UI

1. Make sure your computer is on the same WiFi network as the ESP32
2. Open the dashboard UI
3. Enter the IP address shown in Serial Monitor
4. Enter WebSocket port: `81`
5. Click **Connect**

---

## Method 3: Using mDNS (Bonjour) - Advanced

If your ESP32 supports mDNS, you can use a hostname instead of IP:

```cpp
#include <WiFi.h>
#include <ESPmDNS.h>

void setup() {
  // ... WiFi connection code ...
  
  if (MDNS.begin("linefollower")) {
    Serial.println("mDNS responder started");
    Serial.println("Access at: http://linefollower.local");
  }
}
```

Then use `linefollower.local` as the IP address in the UI (if your system supports mDNS).

---

## Troubleshooting

### Can't Find IP Address?

1. **Check Serial Monitor:**
   - Make sure Serial Monitor is set to 115200 baud
   - Look for "IP address:" message

2. **Check WiFi Connection:**
   - For AP mode: Make sure you're connected to the ESP32's network
   - For Station mode: Make sure ESP32 is connected to WiFi (check Serial Monitor)

3. **Try Default IPs:**
   - AP mode default: `192.168.4.1`
   - Station mode: Check your router's DHCP range (usually `192.168.1.x` or `192.168.0.x`)

### Can't Connect from UI?

1. **Check IP Address:**
   - Make sure you're using the correct IP from Serial Monitor
   - Try pinging the IP: `ping 192.168.4.1` (replace with your IP)

2. **Check Firewall:**
   - Windows Firewall might block connections
   - Temporarily disable firewall to test

3. **Check Network:**
   - For Station mode: Make sure your computer and ESP32 are on the same WiFi network
   - For AP mode: Make sure you're connected to the ESP32's network

4. **Check ESP32 Code:**
   - Make sure your ESP32 has the web server running
   - Check Serial Monitor for any error messages

### Connection Timeout?

1. **Check WebSocket Port:**
   - Default is `81`
   - Make sure your ESP32 WebSocket server is running on this port

2. **Try HTTP-Only Mode:**
   - The UI will automatically fall back to HTTP if WebSocket fails
   - Check the connection error message in the UI

---

## Quick Test: Ping Your ESP32

Once you have the IP address, test the connection:

```bash
# Windows Command Prompt
ping 192.168.4.1

# Mac/Linux Terminal
ping 192.168.4.1
```

If you get replies, the ESP32 is reachable!

---

## Recommended Setup for Development

**For Testing/Development:**
- Use **AP Mode** (Method 1) - Easier, always same IP (`192.168.4.1`)

**For Production:**
- Use **Station Mode** (Method 2) - Connects to your WiFi, more flexible

---

## Example: Complete ESP32 Setup with Web Server

Here's a complete example that creates both HTTP API and WebSocket:

```cpp
#include <WiFi.h>
#include <WebSocketsServer.h>
#include <ESPAsyncWebServer.h>
#include <ArduinoJson.h>

// AP Mode Configuration
const char* ssid = "LineFollower_Robot";
const char* password = "12345678";

// OR Station Mode Configuration (uncomment to use)
// const char* ssid = "YOUR_WIFI_NAME";
// const char* password = "YOUR_WIFI_PASSWORD";

AsyncWebServer server(80);
WebSocketsServer webSocket(81);

String robotStatus = "stopped";

void setup() {
  Serial.begin(115200);
  delay(1000);
  
  // AP Mode
  WiFi.mode(WIFI_AP);
  WiFi.softAP(ssid, password);
  
  // OR Station Mode (uncomment to use)
  // WiFi.mode(WIFI_STA);
  // WiFi.begin(ssid, password);
  // while (WiFi.status() != WL_CONNECTED) {
  //   delay(500);
  //   Serial.print(".");
  // }
  
  IPAddress IP = WiFi.softAPIP();  // For AP mode
  // IPAddress IP = WiFi.localIP();  // For Station mode
  
  Serial.println();
  Serial.print("IP address: ");
  Serial.println(IP);
  Serial.println("Use this IP in the UI dashboard!");
  
  // Setup API endpoints
  server.on("/api/status", HTTP_GET, handleStatus);
  server.on("/api/run", HTTP_POST, handleRun);
  server.on("/api/stop", HTTP_POST, handleStop);
  server.on("/api/calibrate", HTTP_POST, handleCalibrate);
  server.on("/api/save_calibration", HTTP_POST, handleSaveCalibration);
  
  server.begin();
  
  // Setup WebSocket
  webSocket.begin();
  webSocket.onEvent(webSocketEvent);
  
  Serial.println("Server started!");
}

void loop() {
  webSocket.loop();
  delay(10);
}

void handleStatus(AsyncWebServerRequest *request) {
  AsyncResponseStream *response = request->beginResponseStream("application/json");
  DynamicJsonDocument doc(1024);
  doc["status"] = robotStatus;
  doc["timestamp"] = millis();
  serializeJson(doc, *response);
  request->send(response);
}

void handleRun(AsyncWebServerRequest *request) {
  robotStatus = "running";
  AsyncResponseStream *response = request->beginResponseStream("application/json");
  DynamicJsonDocument doc(1024);
  doc["success"] = true;
  doc["status"] = robotStatus;
  serializeJson(doc, *response);
  request->send(response);
}

void handleStop(AsyncWebServerRequest *request) {
  robotStatus = "stopped";
  AsyncResponseStream *response = request->beginResponseStream("application/json");
  DynamicJsonDocument doc(1024);
  doc["success"] = true;
  doc["status"] = robotStatus;
  serializeJson(doc, *response);
  request->send(response);
}

void handleCalibrate(AsyncWebServerRequest *request) {
  robotStatus = "calibrating";
  AsyncResponseStream *response = request->beginResponseStream("application/json");
  DynamicJsonDocument doc(1024);
  doc["success"] = true;
  doc["status"] = robotStatus;
  serializeJson(doc, *response);
  request->send(response);
}

void handleSaveCalibration(AsyncWebServerRequest *request) {
  AsyncResponseStream *response = request->beginResponseStream("application/json");
  DynamicJsonDocument doc(1024);
  doc["success"] = true;
  doc["message"] = "Calibration saved";
  serializeJson(doc, *response);
  request->send(response);
}

void webSocketEvent(uint8_t num, WStype_t type, uint8_t * payload, size_t length) {
  if (type == WStype_CONNECTED) {
    Serial.printf("Client connected: %u\n", num);
    sendStatusUpdate();
  }
}

void sendStatusUpdate() {
  DynamicJsonDocument doc(1024);
  doc["type"] = "status";
  doc["status"] = robotStatus;
  doc["timestamp"] = millis();
  
  String output;
  serializeJson(doc, output);
  webSocket.broadcastTXT(output);
}
```

**Required Libraries:**
- `ESPAsyncWebServer` (by me-no-dev)
- `AsyncTCP` (by me-no-dev)
- `WebSocketsServer` (by Links2004)
- `ArduinoJson` (by Benoit Blanchon)

Install these from Arduino Library Manager (Sketch → Include Library → Manage Libraries)


