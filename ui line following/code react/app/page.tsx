"use client"

import { RobotControlPanel } from "@/components/robot-control-panel"
import { Wifi } from "lucide-react"

export default function DashboardPage() {

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Wifi className="w-6 h-6 text-primary" />
              </div>
              <h1 className="text-2xl font-bold text-balance">Robot Dashboard</h1>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm text-muted-foreground">Connected</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Control Panel - Static, always visible */}
        <div className="space-y-6">
          <RobotControlPanel />
        </div>
      </main>
    </div>
  )
}
