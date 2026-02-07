"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"

export function RobotControlPanel() {
  const [isRunning, setIsRunning] = useState(false)
  const [isConnected, setIsConnected] = useState(false)
  const [esp32IP, setEsp32IP] = useState("192.168.4.1")
  const [wsPort, setWsPort] = useState(81)
  const [connectionError, setConnectionError] = useState("")
  const wsRef = useRef<WebSocket | null>(null)
  const statusIntervalRef = useRef<NodeJS.Timeout | null>(null)

  // Load saved settings on mount
  useEffect(() => {
    const savedIP = localStorage.getItem("esp32-ip")
    const savedPort = localStorage.getItem("ws-port")
    if (savedIP) setEsp32IP(savedIP)
    if (savedPort) setWsPort(parseInt(savedPort))
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close()
      }
      if (statusIntervalRef.current) {
        clearInterval(statusIntervalRef.current)
      }
    }
  }, [])

  const connectToESP32 = () => {
    setConnectionError("")
    
    // Save settings
    localStorage.setItem("esp32-ip", esp32IP)
    localStorage.setItem("ws-port", wsPort.toString())

    // Try WebSocket first
    const wsUrl = `ws://${esp32IP}:${wsPort}`
    
    try {
      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        console.log("WebSocket connected to ESP32")
        setIsConnected(true)
        startStatusPolling()
      }

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          handleESP32Message(data)
        } catch (e) {
          console.error("Error parsing WebSocket message:", e)
        }
      }

      ws.onerror = (error) => {
        console.error("WebSocket error:", error)
        setConnectionError("WebSocket connection failed. Using HTTP API mode.")
        setIsConnected(true)
        startStatusPolling()
      }

      ws.onclose = () => {
        console.log("WebSocket closed")
        if (isConnected) {
          setTimeout(() => {
            if (isConnected) {
              connectToESP32()
            }
          }, 2000)
        }
      }

      // Timeout after 5 seconds
      setTimeout(() => {
        if (ws.readyState !== WebSocket.OPEN && !isConnected) {
          ws.close()
          setConnectionError("Connection timeout. Using HTTP API mode.")
          setIsConnected(true)
          startStatusPolling()
        }
      }, 5000)
    } catch (error) {
      console.error("Error creating WebSocket:", error)
      setConnectionError("Failed to connect. Check IP address and port.")
    }
  }

  const disconnectFromESP32 = () => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    
    if (statusIntervalRef.current) {
      clearInterval(statusIntervalRef.current)
      statusIntervalRef.current = null
    }
    
    setIsConnected(false)
    setIsRunning(false)
  }

  const sendCommand = async (command: string, data = {}) => {
    if (!isConnected) {
      console.error("Not connected to ESP32")
      return null
    }

    try {
      const url = `http://${esp32IP}/api/${command}`
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result
    } catch (error) {
      console.error(`Error sending command ${command}:`, error)
      return null
    }
  }

  const getStatus = async () => {
    if (!isConnected) {
      return null
    }

    try {
      const url = `http://${esp32IP}/api/status`
      const response = await fetch(url, {
        method: "GET",
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const status = await response.json()
      return status
    } catch (error) {
      console.error("Error getting status:", error)
      return null
    }
  }

  const startStatusPolling = () => {
    if (statusIntervalRef.current) {
      clearInterval(statusIntervalRef.current)
    }
    
    statusIntervalRef.current = setInterval(async () => {
      const status = await getStatus()
      if (status) {
        handleESP32Message(status)
      }
    }, 500)
  }

  const handleESP32Message = (data: any) => {
    if (data.status !== undefined) {
      setIsRunning(data.status === "running" || data.status === "active")
    }
  }

  const handleRun = async () => {
    const result = await sendCommand("run")
    if (result && result.success) {
      setIsRunning(true)
    } else {
      alert("Failed to start robot. Check connection.")
    }
  }

  const handleStop = async () => {
    const result = await sendCommand("stop")
    if (result && result.success) {
      setIsRunning(false)
    } else {
      alert("Failed to stop robot. Check connection.")
    }
  }

  const handleCalibrate = async () => {
    const result = await sendCommand("calibrate")
    if (result && result.success) {
      alert("Calibration started!")
    } else {
      alert("Failed to start calibration. Check connection.")
    }
  }

  const handleSaveCalibration = async () => {
    const result = await sendCommand("save_calibration")
    if (result && result.success) {
      alert("Calibration saved!")
    } else {
      alert("Failed to save calibration. Check connection.")
    }
  }

  return (
    <div className="space-y-6">
      {/* Connection Settings Card */}
      <Card>
        <CardHeader>
          <CardTitle>ESP32 Connection</CardTitle>
          <CardDescription>Connect to your line following robot</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 items-end">
            <div className="flex-1">
              <Label htmlFor="esp32-ip">ESP32 IP Address</Label>
              <Input
                id="esp32-ip"
                type="text"
                placeholder="192.168.4.1"
                value={esp32IP}
                onChange={(e) => setEsp32IP(e.target.value)}
                disabled={isConnected}
              />
            </div>
            <div className="flex-1">
              <Label htmlFor="ws-port">WebSocket Port</Label>
              <Input
                id="ws-port"
                type="number"
                placeholder="81"
                value={wsPort}
                onChange={(e) => setWsPort(parseInt(e.target.value) || 81)}
                disabled={isConnected}
              />
            </div>
            {!isConnected ? (
              <Button onClick={connectToESP32}>Connect</Button>
            ) : (
              <Button variant="outline" onClick={disconnectFromESP32}>
                Disconnect
              </Button>
            )}
          </div>
          {connectionError && (
            <Alert variant="destructive" className="mt-3">
              <AlertDescription>{connectionError}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Robot Status Card */}
      <Card className="bg-card/50">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Robot Status</CardTitle>
              <CardDescription>Real-time control interface</CardDescription>
            </div>
            <Badge variant={isRunning ? "default" : "secondary"} className="text-base py-2 px-3">
              {isRunning ? "Running" : "Stopped"}
            </Badge>
          </div>
        </CardHeader>
      </Card>

      {/* Actions Card */}
      <Card>
        <CardHeader>
          <CardTitle>Actions</CardTitle>
          <CardDescription>Robot control commands</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Button
              size="lg"
              className="w-full"
              onClick={handleRun}
              variant={isRunning ? "outline" : "default"}
              disabled={!isConnected}
            >
              Run
            </Button>
            <Button
              size="lg"
              className="w-full"
              onClick={handleStop}
              variant={isRunning ? "destructive" : "outline"}
              disabled={!isConnected}
            >
              Stop
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="w-full bg-transparent"
              onClick={handleCalibrate}
              disabled={!isConnected}
            >
              Calibrate
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="w-full bg-transparent"
              onClick={handleSaveCalibration}
              disabled={!isConnected}
            >
              Save Calibration
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
