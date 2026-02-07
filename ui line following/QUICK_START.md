# Quick Start: Connect ESP32 to UI

## Fastest Method (5 minutes)

### 1. Upload This Code to ESP32

```cpp
#include <WiFi.h>

const char* ssid = "LineFollower_Robot";
const char* password = "12345678";

void setup() {
  Serial.begin(115200);
  WiFi.mode(WIFI_AP);
  WiFi.softAP(ssid, password);
  
  Serial.print("IP address: ");
  Serial.println(WiFi.softAPIP());
}

void loop() {
  delay(1000);
}
```

### 2. Find IP Address

1. Open **Arduino IDE Serial Monitor** (115200 baud)
2. Look for: `IP address: 192.168.4.1`
3. **That's your IP!** (Usually `192.168.4.1`)

### 3. Connect Your Computer

1. Connect your computer/phone to WiFi: **LineFollower_Robot**
2. Password: **12345678**

### 4. Open UI and Connect

1. Open the dashboard UI (`index.html`)
2. Enter IP: **192.168.4.1**
3. Enter Port: **81**
4. Click **Connect**

Done! ✅

---

## If IP is Different

If Serial Monitor shows a different IP (like `192.168.4.2`), use that IP instead.

---

## Troubleshooting

**Can't see IP?**
- Check Serial Monitor baud rate: **115200**
- Look for "IP address:" message

**Can't connect?**
- Make sure you're connected to WiFi: **LineFollower_Robot**
- Try pinging: `ping 192.168.4.1` (in Command Prompt/Terminal)

**Still not working?**
- See full guide: `HOW_TO_CONNECT_ESP32.md`



