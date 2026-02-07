#!/usr/bin/env python3
"""
Quick script to check ESP32 IP address from serial port
"""
import serial
import serial.tools.list_ports
import re
import sys
import time

def find_esp32_port():
    """Try to find ESP32 port automatically"""
    ports = serial.tools.list_ports.comports()
    for port in ports:
        if 'USB' in port.description or 'Serial' in port.description or 'CH340' in port.description or 'CP210' in port.description:
            return port.device
    return None

def check_ip_from_serial(port_name, baud_rate=115200, timeout=10):
    """Read from serial port and extract IP address"""
    try:
        print(f"Connecting to {port_name} at {baud_rate} baud...")
        ser = serial.Serial(port_name, baud_rate, timeout=1)
        print(f"Connected! Reading serial output (waiting up to {timeout} seconds)...")
        print("-" * 50)
        
        start_time = time.time()
        buffer = ""
        ip_pattern = re.compile(r'\b(?:\d{1,3}\.){3}\d{1,3}\b')
        found_ips = []
        
        while time.time() - start_time < timeout:
            if ser.in_waiting:
                data = ser.read(ser.in_waiting).decode('utf-8', errors='ignore')
                buffer += data
                print(data, end='', flush=True)
                
                # Look for IP addresses
                ips = ip_pattern.findall(buffer)
                for ip in ips:
                    if ip not in found_ips:
                        found_ips.append(ip)
                        # Validate IP (not 0.0.0.0 or 255.255.255.255)
                        parts = ip.split('.')
                        if all(0 <= int(p) <= 255 for p in parts) and ip != "0.0.0.0" and ip != "255.255.255.255":
                            print(f"\n{'='*50}")
                            print(f"✓ FOUND IP ADDRESS: {ip}")
                            print(f"{'='*50}")
                            ser.close()
                            return ip
            time.sleep(0.1)
        
        ser.close()
        
        if found_ips:
            print(f"\n{'='*50}")
            print(f"Possible IP addresses found: {', '.join(found_ips)}")
            print(f"{'='*50}")
            return found_ips[0]
        else:
            print(f"\n{'='*50}")
            print("⚠ No IP address found in serial output")
            print("Make sure your ESP32 code is running and printing the IP address")
            print(f"{'='*50}")
            return None
            
    except serial.SerialException as e:
        print(f"Error: Could not open serial port {port_name}")
        print(f"Details: {e}")
        print("\nTroubleshooting:")
        print("1. Make sure the ESP32 is connected")
        print("2. Close Arduino IDE Serial Monitor if it's open")
        print("3. Check if the port name is correct (COM5)")
        return None
    except KeyboardInterrupt:
        print("\n\nInterrupted by user")
        if 'ser' in locals():
            ser.close()
        return None
    except Exception as e:
        print(f"Error: {e}")
        return None

if __name__ == "__main__":
    port = "COM5"
    
    # Check if port was specified as argument
    if len(sys.argv) > 1:
        port = sys.argv[1]
    else:
        # Try to auto-detect
        auto_port = find_esp32_port()
        if auto_port:
            print(f"Auto-detected port: {auto_port}")
            response = input(f"Use {auto_port}? (Y/n): ").strip().lower()
            if response != 'n':
                port = auto_port
    
    print(f"\nChecking ESP32 IP address on {port}...")
    print("(Make sure your ESP32 is powered on and running WiFi code)")
    print()
    
    ip = check_ip_from_serial(port)
    
    if ip:
        print(f"\n✅ SUCCESS! Your ESP32 IP address is: {ip}")
        print(f"\nUse this IP in the UI dashboard:")
        print(f"  IP Address: {ip}")
        print(f"  Port: 81")
    else:
        print("\n❌ Could not find IP address")
        print("\nTry:")
        print("1. Reset your ESP32 (press reset button)")
        print("2. Make sure your code includes WiFi setup")
        print("3. Check Serial Monitor in Arduino IDE manually")



