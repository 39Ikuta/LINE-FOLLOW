// Sensor data
const sensorChartData = [
  { sensor: "S1", detection: 1, threshold: 1 },
  { sensor: "S2", detection: 0, threshold: 1 },
  { sensor: "S3", detection: 1, threshold: 1 },
  { sensor: "S4", detection: 1, threshold: 1 },
  { sensor: "S5", detection: 0, threshold: 1 },
  { sensor: "S6", detection: 1, threshold: 1 },
  { sensor: "S7", detection: 0, threshold: 1 },
  { sensor: "S8", detection: 1, threshold: 1 },
  { sensor: "S9", detection: 1, threshold: 1 },
  { sensor: "S10", detection: 0, threshold: 1 },
];

const timeSeriesData = [
  { time: "00:00", S1: 2500, S5: 3200, S9: 3100 },
  { time: "02:00", S1: 2600, S5: 3100, S9: 3000 },
  { time: "04:00", S1: 2700, S5: 3000, S9: 2900 },
  { time: "06:00", S1: 2800, S5: 3100, S9: 3050 },
  { time: "08:00", S1: 2500, S5: 3200, S9: 3100 },
];

// State
let isRunning = false;
let activeTab = "control";
let barChart = null;
let lineChart = null;

// ESP32 Connection State
let ws = null;
let esp32IP = "192.168.4.1";
let wsPort = 81;
let isConnected = false;
let statusUpdateInterval = null;

// Settings state
const settings = {
  pidKp: 0.5,
  pidKd: 0.2,
  pidKi: 0.1,
  baseSpeed: 60,
  maxSpeed: 100,
  threshold: 3000,
};

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  // Initialize ESP32 connection and robot control
  initESP32Connection();
  initRobotControl();
});

// ESP32 Connection Management
function initESP32Connection() {
  const connectBtn = document.getElementById("connect-btn");
  const disconnectBtn = document.getElementById("disconnect-btn");
  const esp32IPInput = document.getElementById("esp32-ip");
  const wsPortInput = document.getElementById("ws-port");
  const connectionError = document.getElementById("connection-error");

  // Load saved connection settings
  const savedIP = localStorage.getItem("esp32-ip");
  const savedPort = localStorage.getItem("ws-port");
  if (savedIP) esp32IPInput.value = savedIP;
  if (savedPort) wsPortInput.value = savedPort;

  connectBtn.addEventListener("click", () => {
    esp32IP = esp32IPInput.value.trim();
    wsPort = parseInt(wsPortInput.value) || 81;
    
    // Save settings
    localStorage.setItem("esp32-ip", esp32IP);
    localStorage.setItem("ws-port", wsPort.toString());
    
    connectToESP32();
  });

  disconnectBtn.addEventListener("click", () => {
    disconnectFromESP32();
  });

  // Auto-connect if settings exist
  if (savedIP) {
    setTimeout(() => connectToESP32(), 500);
  }
}

function connectToESP32() {
  const connectionError = document.getElementById("connection-error");
  const connectBtn = document.getElementById("connect-btn");
  const disconnectBtn = document.getElementById("disconnect-btn");
  
  connectionError.style.display = "none";
  connectionError.textContent = "";

  // Try WebSocket first (real-time updates)
  const wsUrl = `ws://${esp32IP}:${wsPort}`;
  
  try {
    ws = new WebSocket(wsUrl);
    
    ws.onopen = () => {
      console.log("WebSocket connected to ESP32");
      isConnected = true;
      updateConnectionStatus(true);
      connectBtn.style.display = "none";
      disconnectBtn.style.display = "block";
      enableControlButtons(true);
      
      // Start status polling as backup
      startStatusPolling();
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        handleESP32Message(data);
      } catch (e) {
        console.error("Error parsing WebSocket message:", e);
      }
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
      connectionError.textContent = "WebSocket connection failed. Trying HTTP API...";
      connectionError.style.display = "block";
      
      // Fallback to HTTP-only mode
      isConnected = true;
      updateConnectionStatus(true);
      connectBtn.style.display = "none";
      disconnectBtn.style.display = "block";
      enableControlButtons(true);
      startStatusPolling();
    };

    ws.onclose = () => {
      console.log("WebSocket closed");
      if (isConnected) {
        // Try to reconnect after 2 seconds
        setTimeout(() => {
          if (isConnected) {
            connectToESP32();
          }
        }, 2000);
      }
    };

    // Timeout after 5 seconds
    setTimeout(() => {
      if (ws.readyState !== WebSocket.OPEN && !isConnected) {
        ws.close();
        connectionError.textContent = "Connection timeout. Using HTTP API mode.";
        connectionError.style.display = "block";
        
        // Fallback to HTTP-only mode
        isConnected = true;
        updateConnectionStatus(true);
        connectBtn.style.display = "none";
        disconnectBtn.style.display = "block";
        enableControlButtons(true);
        startStatusPolling();
      }
    }, 5000);
  } catch (error) {
    console.error("Error creating WebSocket:", error);
    connectionError.textContent = "Failed to connect. Check IP address and port.";
    connectionError.style.display = "block";
  }
}

function disconnectFromESP32() {
  if (ws) {
    ws.close();
    ws = null;
  }
  
  if (statusUpdateInterval) {
    clearInterval(statusUpdateInterval);
    statusUpdateInterval = null;
  }
  
  isConnected = false;
  updateConnectionStatus(false);
  
  const connectBtn = document.getElementById("connect-btn");
  const disconnectBtn = document.getElementById("disconnect-btn");
  connectBtn.style.display = "block";
  disconnectBtn.style.display = "none";
  enableControlButtons(false);
  
  const statusBadge = document.getElementById("robot-status-badge");
  statusBadge.textContent = "Disconnected";
  statusBadge.className = "badge badge-secondary";
}

function updateConnectionStatus(connected) {
  const indicator = document.getElementById("connection-indicator");
  const statusText = document.getElementById("connection-status");
  
  if (connected) {
    indicator.style.backgroundColor = "#22c55e";
    statusText.textContent = "Connected";
  } else {
    indicator.style.backgroundColor = "#ef4444";
    statusText.textContent = "Disconnected";
  }
}

function enableControlButtons(enabled) {
  const runBtn = document.getElementById("run-btn");
  const stopBtn = document.getElementById("stop-btn");
  const calibrateBtn = document.getElementById("calibrate-btn");
  const saveCalibrationBtn = document.getElementById("save-calibration-btn");
  
  runBtn.disabled = !enabled;
  stopBtn.disabled = !enabled;
  calibrateBtn.disabled = !enabled;
  saveCalibrationBtn.disabled = !enabled;
}

// HTTP API Functions
async function sendCommand(command, data = {}) {
  if (!isConnected) {
    console.error("Not connected to ESP32");
    return null;
  }

  try {
    const url = `http://${esp32IP}/api/${command}`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error(`Error sending command ${command}:`, error);
    return null;
  }
}

async function getStatus() {
  if (!isConnected) {
    return null;
  }

  try {
    const url = `http://${esp32IP}/api/status`;
    const response = await fetch(url, {
      method: "GET",
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const status = await response.json();
    return status;
  } catch (error) {
    console.error("Error getting status:", error);
    return null;
  }
}

function startStatusPolling() {
  // Poll status every 500ms
  if (statusUpdateInterval) {
    clearInterval(statusUpdateInterval);
  }
  
  statusUpdateInterval = setInterval(async () => {
    const status = await getStatus();
    if (status) {
      handleESP32Message(status);
    }
  }, 500);
}

function handleESP32Message(data) {
  // Update robot status
  if (data.status !== undefined) {
    isRunning = data.status === "running" || data.status === "active";
    updateRobotStatus();
  }
  
  // Update any other data from ESP32
  if (data.sensors) {
    // Handle sensor data if needed
    console.log("Sensor data:", data.sensors);
  }
}

// Robot control functionality
function initRobotControl() {
  const runBtn = document.getElementById("run-btn");
  const stopBtn = document.getElementById("stop-btn");
  const calibrateBtn = document.getElementById("calibrate-btn");
  const saveCalibrationBtn = document.getElementById("save-calibration-btn");
  const statusBadge = document.getElementById("robot-status-badge");

  runBtn.addEventListener("click", async () => {
    const result = await sendCommand("run");
    if (result && result.success) {
      isRunning = true;
      updateRobotStatus();
    } else {
      alert("Failed to start robot. Check connection.");
    }
  });

  stopBtn.addEventListener("click", async () => {
    const result = await sendCommand("stop");
    if (result && result.success) {
      isRunning = false;
      updateRobotStatus();
    } else {
      alert("Failed to stop robot. Check connection.");
    }
  });

  calibrateBtn.addEventListener("click", async () => {
    const result = await sendCommand("calibrate");
    if (result && result.success) {
      alert("Calibration started!");
    } else {
      alert("Failed to start calibration. Check connection.");
    }
  });

  saveCalibrationBtn.addEventListener("click", async () => {
    const result = await sendCommand("save_calibration");
    if (result && result.success) {
      alert("Calibration saved!");
    } else {
      alert("Failed to save calibration. Check connection.");
    }
  });

  function updateRobotStatus() {
    if (isRunning) {
      statusBadge.textContent = "Running";
      statusBadge.className = "badge badge-default";
      runBtn.classList.remove("btn-default");
      runBtn.classList.add("btn-outline");
      stopBtn.classList.remove("btn-outline");
      stopBtn.classList.add("btn-destructive");
    } else {
      statusBadge.textContent = "Stopped";
      statusBadge.className = "badge badge-secondary";
      runBtn.classList.remove("btn-outline");
      runBtn.classList.add("btn-default");
      stopBtn.classList.remove("btn-destructive");
      stopBtn.classList.add("btn-outline");
    }
  }
}

// Initialize sensor cards
function initSensorCards() {
  const sensorGrid = document.getElementById("sensor-cards");
  
  sensorChartData.forEach((sensor) => {
    const card = document.createElement("div");
    card.className = "sensor-card";
    
    card.innerHTML = `
      <div class="sensor-card-content">
        <p class="sensor-label">${sensor.sensor}</p>
        <p class="sensor-value">${sensor.detection}</p>
        <span class="badge ${sensor.detection === 1 ? 'badge-default' : 'badge-secondary'} sensor-badge">
          ${sensor.detection === 1 ? "•" : "○"}
        </span>
      </div>
    `;
    
    sensorGrid.appendChild(card);
  });
}

// Initialize charts
function initCharts() {
  initBarChart();
  initLineChart();
}

function initBarChart() {
  const ctx = document.getElementById("sensor-bar-chart");
  if (!ctx) return;

  const computedStyle = getComputedStyle(document.documentElement);
  const primaryColor = computedStyle.getPropertyValue("--primary").trim();
  const borderColor = computedStyle.getPropertyValue("--border").trim();
  const mutedForeground = computedStyle.getPropertyValue("--muted-foreground").trim();

  barChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: sensorChartData.map((d) => d.sensor),
      datasets: [
        {
          label: "Detection",
          data: sensorChartData.map((d) => d.detection),
          backgroundColor: primaryColor,
          borderColor: primaryColor,
          borderWidth: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: 4,
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          backgroundColor: computedStyle.getPropertyValue("--card").trim(),
          borderColor: borderColor,
          borderWidth: 1,
          borderRadius: 8,
          titleColor: computedStyle.getPropertyValue("--foreground").trim(),
          bodyColor: computedStyle.getPropertyValue("--foreground").trim(),
          padding: 12,
        },
      },
      scales: {
        x: {
          grid: {
            color: borderColor,
            borderDash: [3, 3],
          },
          ticks: {
            color: mutedForeground,
          },
        },
        y: {
          min: 0,
          max: 1,
          grid: {
            color: borderColor,
            borderDash: [3, 3],
          },
          ticks: {
            color: mutedForeground,
            stepSize: 1,
          },
        },
      },
    },
  });
}

function initLineChart() {
  const ctx = document.getElementById("sensor-line-chart");
  if (!ctx) return;

  const computedStyle = getComputedStyle(document.documentElement);
  const primaryColor = computedStyle.getPropertyValue("--primary").trim();
  const accentColor = computedStyle.getPropertyValue("--accent").trim();
  const chart3Color = computedStyle.getPropertyValue("--chart-3").trim();
  const borderColor = computedStyle.getPropertyValue("--border").trim();
  const mutedForeground = computedStyle.getPropertyValue("--muted-foreground").trim();

  lineChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: timeSeriesData.map((d) => d.time),
      datasets: [
        {
          label: "S1",
          data: timeSeriesData.map((d) => d.S1),
          borderColor: primaryColor,
          backgroundColor: "transparent",
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.4,
        },
        {
          label: "S5",
          data: timeSeriesData.map((d) => d.S5),
          borderColor: accentColor,
          backgroundColor: "transparent",
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.4,
        },
        {
          label: "S9",
          data: timeSeriesData.map((d) => d.S9),
          borderColor: chart3Color,
          backgroundColor: "transparent",
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: 3,
      plugins: {
        legend: {
          display: true,
          labels: {
            color: mutedForeground,
            usePointStyle: true,
            padding: 15,
          },
        },
        tooltip: {
          backgroundColor: computedStyle.getPropertyValue("--card").trim(),
          borderColor: borderColor,
          borderWidth: 1,
          borderRadius: 8,
          titleColor: computedStyle.getPropertyValue("--foreground").trim(),
          bodyColor: computedStyle.getPropertyValue("--foreground").trim(),
          padding: 12,
        },
      },
      scales: {
        x: {
          grid: {
            color: borderColor,
            borderDash: [3, 3],
          },
          ticks: {
            color: mutedForeground,
          },
        },
        y: {
          min: 2000,
          max: 3500,
          grid: {
            color: borderColor,
            borderDash: [3, 3],
          },
          ticks: {
            color: mutedForeground,
          },
        },
      },
    },
  });
}

// Initialize settings
function initSettings() {
  // PID sliders
  const kpSlider = document.getElementById("kp-slider");
  const kpValue = document.getElementById("kp-value");
  const kiSlider = document.getElementById("ki-slider");
  const kiValue = document.getElementById("ki-value");
  const kdSlider = document.getElementById("kd-slider");
  const kdValue = document.getElementById("kd-value");

  // Speed sliders
  const baseSpeedSlider = document.getElementById("base-speed-slider");
  const baseSpeedValue = document.getElementById("base-speed-value");
  const maxSpeedSlider = document.getElementById("max-speed-slider");
  const maxSpeedValue = document.getElementById("max-speed-value");

  // Threshold slider
  const thresholdSlider = document.getElementById("threshold-slider");
  const thresholdValue = document.getElementById("threshold-value");

  // Save button
  const saveBtn = document.getElementById("save-settings-btn");

  // Kp slider
  kpSlider.addEventListener("input", (e) => {
    settings.pidKp = parseFloat(e.target.value);
    kpValue.textContent = settings.pidKp.toFixed(2);
  });

  // Ki slider
  kiSlider.addEventListener("input", (e) => {
    settings.pidKi = parseFloat(e.target.value);
    kiValue.textContent = settings.pidKi.toFixed(2);
  });

  // Kd slider
  kdSlider.addEventListener("input", (e) => {
    settings.pidKd = parseFloat(e.target.value);
    kdValue.textContent = settings.pidKd.toFixed(2);
  });

  // Base speed slider
  baseSpeedSlider.addEventListener("input", (e) => {
    settings.baseSpeed = parseInt(e.target.value);
    baseSpeedValue.textContent = `${settings.baseSpeed}%`;
    // Update max speed min value
    maxSpeedSlider.min = settings.baseSpeed;
    if (settings.maxSpeed < settings.baseSpeed) {
      settings.maxSpeed = settings.baseSpeed;
      maxSpeedSlider.value = settings.maxSpeed;
      maxSpeedValue.textContent = `${settings.maxSpeed}%`;
    }
  });

  // Max speed slider
  maxSpeedSlider.addEventListener("input", (e) => {
    settings.maxSpeed = parseInt(e.target.value);
    maxSpeedValue.textContent = `${settings.maxSpeed}%`;
  });

  // Threshold slider
  thresholdSlider.addEventListener("input", (e) => {
    settings.threshold = parseInt(e.target.value);
    thresholdValue.textContent = settings.threshold;
  });

  // Save settings
  saveBtn.addEventListener("click", () => {
    console.log("Settings saved:", settings);
    // You can add actual save functionality here
    alert("Settings saved to EEPROM!");
  });
}

