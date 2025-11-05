import zmq
import threading

context = zmq.Context()

# ───────── 1️⃣ Receive commands from Node ─────────
pull_sock = context.socket(zmq.PULL)
pull_sock.bind("tcp://*:5558")  # must BIND since Node connects

# ───────── 2️⃣ Publish commands to Pi ─────────
pub_sock = context.socket(zmq.PUB)
pub_sock.bind("tcp://*:5555")

# ───────── 3️⃣ Receive sensor data from Pi ─────────
sub_sock = context.socket(zmq.SUB)
sub_sock.connect("tcp://172.20.10.3:5556")  # Pi IP
sub_sock.setsockopt_string(zmq.SUBSCRIBE, "")

# ───────── 4️⃣ Forward sensor data to Node ─────────
push_sock = context.socket(zmq.PUSH)
push_sock.bind("tcp://*:5557")

print("✅ Laptop bridge ready")

# ───────── THREAD: Receive commands from Node ─────────
def handle_commands():
    while True:
        cmd = pull_sock.recv_string()
        print(f"📨 Command from Node: {cmd}")
        pub_sock.send_string(cmd)
        print(f"➡️ Sent command to Pi: {cmd}")

threading.Thread(target=handle_commands, daemon=True).start()

# ───────── MAIN LOOP: Forward Pi sensor data ─────────
while True:
    msg = sub_sock.recv_string()
    print(f"📡 Sensor data: {msg}")
    push_sock.send_string(msg)

