import zmq
import serial
import threading
import time

# ───────── Serial Setup ─────────
ser = serial.Serial('/dev/ttyUSB0', 9600, timeout=1)
time.sleep(2)

# ───────── ZMQ Setup ─────────
context = zmq.Context()

# 1️⃣ Subscribe to laptop commands
sub_sock = context.socket(zmq.SUB)
sub_sock.connect("tcp://172.20.10.3:5555")  # laptop's PUB
sub_sock.setsockopt_string(zmq.SUBSCRIBE, "")

# 2️⃣ Publish sensor data
pub_sock = context.socket(zmq.PUB)
pub_sock.bind("tcp://*:5556")  # Pi publishes to laptop
print("Pi ready: listening for commands and publishing data")

# ───────── Command Listener Thread ─────────
def command_listener():
    while True:
        cmd = sub_sock.recv_string()
        print(f"Received command: {cmd}")
        ser.write((cmd + "\n").encode())

threading.Thread(target=command_listener, daemon=True).start()

# ───────── Sensor Publisher Loop ─────────
while True:
    if ser.in_waiting > 0:
        line = ser.readline().decode().strip()
        if line:
            print(f"Publishing: {line}")
            pub_sock.send_string(line)

