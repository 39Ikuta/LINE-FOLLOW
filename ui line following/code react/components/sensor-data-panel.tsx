"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { Badge } from "@/components/ui/badge"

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
]

const timeSeriesData = [
  { time: "00:00", S1: 2500, S5: 3200, S9: 3100 },
  { time: "02:00", S1: 2600, S5: 3100, S9: 3000 },
  { time: "04:00", S1: 2700, S5: 3000, S9: 2900 },
  { time: "06:00", S1: 2800, S5: 3100, S9: 3050 },
  { time: "08:00", S1: 2500, S5: 3200, S9: 3100 },
]

export function SensorDataPanel() {
  return (
    <div className="space-y-6">
      {/* Sensor Detection Cards */}
      <div className="grid grid-cols-5 md:grid-cols-10 gap-2">
        {sensorChartData.map((sensor) => (
          <Card key={sensor.sensor} className="bg-card/50">
            <CardContent className="p-2">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">{sensor.sensor}</p>
                <p className="text-lg font-bold text-primary">{sensor.detection}</p>
                <Badge variant={sensor.detection === 1 ? "default" : "secondary"} className="text-xs">
                  {sensor.detection === 1 ? "•" : "○"}
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Sensor Bar Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Sensor Detection</CardTitle>
          <CardDescription>Binary detection state (0 = empty, 1 = line detected)</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={sensorChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="sensor" stroke="var(--color-muted-foreground)" />
              <YAxis stroke="var(--color-muted-foreground)" domain={[0, 1]} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--color-card)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "8px",
                }}
              />
              <Bar dataKey="detection" fill="var(--color-primary)" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Time Series Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Sensor Data Over Time</CardTitle>
          <CardDescription>Real-time sensor trend (selected sensors)</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={timeSeriesData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="time" stroke="var(--color-muted-foreground)" />
              <YAxis stroke="var(--color-muted-foreground)" domain={[2000, 3500]} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--color-card)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "8px",
                }}
              />
              <Line type="monotone" dataKey="S1" stroke="var(--color-primary)" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="S5" stroke="var(--color-accent)" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="S9" stroke="var(--color-chart-3)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Calibration Status */}
      <Card>
        <CardHeader>
          <CardTitle>Calibration Status</CardTitle>
          <CardDescription>Line detection configuration</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">Detection Threshold</p>
                <p className="text-2xl font-bold text-primary">3000</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">Last Calibrated</p>
                <p className="text-2xl font-bold text-accent">2h ago</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
