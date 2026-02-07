"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { AlertCircle } from "lucide-react"

export function SettingsPanel() {
  const [pidKp, setPidKp] = useState([0.5])
  const [pidKd, setPidKd] = useState([0.2])
  const [pidKi, setPidKi] = useState([0.1])
  const [baseSpeed, setBaseSpeed] = useState([60])
  const [maxSpeed, setMaxSpeed] = useState([100])
  const [threshold, setThreshold] = useState([3000])

  const handleSaveSettings = () => {
    console.log("Settings saved:", {
      pidKp: pidKp[0],
      pidKd: pidKd[0],
      pidKi: pidKi[0],
      baseSpeed: baseSpeed[0],
      maxSpeed: maxSpeed[0],
      threshold: threshold[0],
    })
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* PID Constants */}
      <Card>
        <CardHeader>
          <CardTitle>PID Constants</CardTitle>
          <CardDescription>Adjust motor control tuning</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Kp */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Kp (Proportional)</Label>
              <span className="text-lg font-semibold text-primary">{pidKp[0].toFixed(2)}</span>
            </div>
            <Slider value={pidKp} onValueChange={setPidKp} min={0} max={2} step={0.01} className="w-full" />
          </div>

          {/* Ki */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Ki (Integral)</Label>
              <span className="text-lg font-semibold text-primary">{pidKi[0].toFixed(2)}</span>
            </div>
            <Slider value={pidKi} onValueChange={setPidKi} min={0} max={1} step={0.01} className="w-full" />
          </div>

          {/* Kd */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Kd (Derivative)</Label>
              <span className="text-lg font-semibold text-primary">{pidKd[0].toFixed(2)}</span>
            </div>
            <Slider value={pidKd} onValueChange={setPidKd} min={0} max={1} step={0.01} className="w-full" />
          </div>
        </CardContent>
      </Card>

      {/* Speed Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Speed Control</CardTitle>
          <CardDescription>Motor speed limits</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Base Speed */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Base Speed</Label>
              <span className="text-lg font-semibold text-primary">{baseSpeed[0]}%</span>
            </div>
            <Slider value={baseSpeed} onValueChange={setBaseSpeed} min={0} max={100} step={1} className="w-full" />
          </div>

          {/* Max Speed */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Max Speed</Label>
              <span className="text-lg font-semibold text-primary">{maxSpeed[0]}%</span>
            </div>
            <Slider
              value={maxSpeed}
              onValueChange={setMaxSpeed}
              min={baseSpeed[0]}
              max={100}
              step={1}
              className="w-full"
            />
          </div>
        </CardContent>
      </Card>

      {/* Sensor Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Sensor Settings</CardTitle>
          <CardDescription>Line detection parameters</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Detection Threshold */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Detection Threshold</Label>
              <span className="text-lg font-semibold text-primary">{threshold[0]}</span>
            </div>
            <Slider value={threshold} onValueChange={setThreshold} min={0} max={4095} step={50} className="w-full" />
            <p className="text-xs text-muted-foreground">Range: 0-4095</p>
          </div>
        </CardContent>
      </Card>

      {/* System Info */}
      <Card>
        <CardHeader>
          <CardTitle>System Information</CardTitle>
          <CardDescription>ESP32 device details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b border-border">
              <span className="text-muted-foreground">Device ID</span>
              <span className="font-mono">ESP32-001</span>
            </div>
            <div className="flex justify-between py-2 border-b border-border">
              <span className="text-muted-foreground">Firmware</span>
              <span className="font-mono">v2.1.0</span>
            </div>
            <div className="flex justify-between py-2 border-b border-border">
              <span className="text-muted-foreground">Network</span>
              <span className="font-mono">192.168.4.1</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-muted-foreground">RSSI</span>
              <span className="font-mono">-45 dBm</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save & Reset Actions */}
      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle>Actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row gap-3">
          <Button size="lg" className="flex-1" onClick={handleSaveSettings}>
            Save Settings to EEPROM
          </Button>
          <Button size="lg" variant="outline" className="flex-1 bg-transparent">
            Load Default Settings
          </Button>
          <Button size="lg" variant="destructive" className="flex-1">
            Factory Reset
          </Button>
        </CardContent>
      </Card>

      {/* Info Alert */}
      <Card className="md:col-span-2 bg-accent/5 border-accent/20">
        <CardContent className="pt-6 flex gap-3">
          <AlertCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-medium text-foreground">Settings are stored in NVS/EEPROM</p>
            <p className="text-sm text-muted-foreground">
              All settings are automatically reloaded after device reboot. Use the save button to persist changes.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
