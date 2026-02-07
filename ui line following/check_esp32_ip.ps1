# PowerShell script to check ESP32 IP address from COM5
# Usage: .\check_esp32_ip.ps1 [COM_PORT]

param(
    [string]$Port = "COM5"
)

Write-Host ""
Write-Host "Checking ESP32 IP address on $Port..." -ForegroundColor Cyan
Write-Host "(Make sure your ESP32 is powered on and running WiFi code)" -ForegroundColor Yellow
Write-Host ""

try {
    # Load System.IO.Ports
    Add-Type -AssemblyName System.IO.Ports
    
    # Create serial port
    $serialPort = New-Object System.IO.Ports.SerialPort
    $serialPort.PortName = $Port
    $serialPort.BaudRate = 115200
    $serialPort.Parity = [System.IO.Ports.Parity]::None
    $serialPort.DataBits = 8
    $serialPort.StopBits = [System.IO.Ports.StopBits]::One
    $serialPort.ReadTimeout = 1000
    $serialPort.Open()
    
    Write-Host "Connected! Reading serial output (waiting up to 10 seconds)..." -ForegroundColor Green
    Write-Host "--------------------------------------------------"
    
    $buffer = ""
    $startTime = Get-Date
    $timeout = 10
    $foundIP = $null
    
    while (((Get-Date) - $startTime).TotalSeconds -lt $timeout) {
        if ($serialPort.BytesToRead -gt 0) {
            $data = $serialPort.ReadExisting()
            $buffer += $data
            Write-Host $data -NoNewline
            
            # Look for IP address pattern
            if ($buffer -match '\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\b') {
                $ip = $matches[1]
                # Validate IP
                $parts = $ip -split '\.'
                $valid = $true
                foreach ($part in $parts) {
                    $num = [int]$part
                    if ($num -lt 0 -or $num -gt 255) {
                        $valid = $false
                        break
                    }
                }
                if ($valid -and $ip -ne "0.0.0.0" -and $ip -ne "255.255.255.255") {
                    $foundIP = $ip
                    break
                }
            }
        }
        Start-Sleep -Milliseconds 100
    }
    
    $serialPort.Close()
    
    Write-Host ""
    Write-Host "=================================================="
    
    if ($foundIP) {
        Write-Host "FOUND IP ADDRESS: $foundIP" -ForegroundColor Green
        Write-Host "=================================================="
        Write-Host ""
        Write-Host "SUCCESS! Your ESP32 IP address is: $foundIP" -ForegroundColor Green
        Write-Host ""
        Write-Host "Use this IP in the UI dashboard:" -ForegroundColor Cyan
        Write-Host "  IP Address: $foundIP" -ForegroundColor White
        Write-Host "  Port: 81" -ForegroundColor White
    } else {
        Write-Host "No IP address found in serial output" -ForegroundColor Yellow
        Write-Host "=================================================="
        Write-Host ""
        Write-Host "Try:" -ForegroundColor Yellow
        Write-Host "1. Reset your ESP32 (press reset button)" -ForegroundColor White
        Write-Host "2. Make sure your code includes WiFi setup" -ForegroundColor White
        Write-Host "3. Check Serial Monitor in Arduino IDE manually" -ForegroundColor White
    }
    
} catch {
    Write-Host ""
    Write-Host "Error: Could not open serial port $Port" -ForegroundColor Red
    Write-Host "Details: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
    Write-Host "Troubleshooting:" -ForegroundColor Yellow
    Write-Host "1. Make sure the ESP32 is connected to $Port" -ForegroundColor White
    Write-Host "2. Close Arduino IDE Serial Monitor if it is open" -ForegroundColor White
    Write-Host "3. Check Device Manager to verify the port name" -ForegroundColor White
    Write-Host "4. Try running as Administrator" -ForegroundColor White
}
