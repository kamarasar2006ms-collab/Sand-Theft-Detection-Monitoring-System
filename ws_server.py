"""Plain WebSocket server for ESP32 + Dashboard (no MySQL).

- Listens on ws://0.0.0.0:3000/
- Accepts JSON messages with a `type` field:
    - sensor_data: from ESP32
    - control_command: from dashboard
    - esp32_status: from ESP32

Persistence:
- Live device state is written to data/device_state.json (used by server.py)
- Sensor history appended to data/device_data.csv
- Alerts appended to data/alerts.csv

This replaces the old Node.js `server.js` WebSocket backend.
"""

import asyncio
import json
import os
import csv
from datetime import datetime
from typing import Any, Dict, Optional, Set

import websockets


def _env(name: str, default: str = "") -> str:
    value = os.environ.get(name)
    return value if value is not None else default


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
DEVICE_STATE_FILE = os.path.join(DATA_DIR, "device_state.json")
DEVICE_DATA_CSV = os.path.join(DATA_DIR, "device_data.csv")
ALERTS_CSV = os.path.join(DATA_DIR, "alerts.csv")


def _ensure_data_dir():
    os.makedirs(DATA_DIR, exist_ok=True)


def _write_device_state(state: Dict[str, Any]):
    _ensure_data_dir()
    try:
        with open(DEVICE_STATE_FILE, "w", encoding="utf-8") as f:
            json.dump(state, f)
    except Exception:
        pass


def _append_device_row(state: Dict[str, Any]):
    _ensure_data_dir()
    file_exists = os.path.exists(DEVICE_DATA_CSV)
    with open(DEVICE_DATA_CSV, "a", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        if not file_exists:
            writer.writerow(
                [
                    "timestamp",
                    "weight",
                    "vibration",
                    "gps_lat",
                    "gps_lng",
                    "gps_valid",
                    "tollgate_angle",
                    "tollgate_status",
                    "alarm_active",
                    "emergency_light_active",
                    "overload_detected",
                    "vibration_detected",
                ]
            )

        gps = state.get("gps", {}) if isinstance(state.get("gps"), dict) else {}
        toll = state.get("tollgate", {}) if isinstance(state.get("tollgate"), dict) else {}
        alarm = state.get("alarm", {}) if isinstance(state.get("alarm"), dict) else {}
        em = state.get("emergencyLight", {}) if isinstance(state.get("emergencyLight"), dict) else {}

        writer.writerow(
            [
                datetime.now().isoformat(),
                state.get("weight", 0),
                1 if state.get("vibration") else 0,
                gps.get("lat"),
                gps.get("lng"),
                1 if gps.get("valid") else 0,
                toll.get("angle", 0),
                toll.get("status", "closed"),
                1 if alarm.get("active") else 0,
                1 if em.get("active") else 0,
                1 if state.get("overloadDetected") else 0,
                1 if state.get("vibrationDetected") else 0,
            ]
        )


def _append_alert(alert_type: str, message: str, state: Dict[str, Any]):
    _ensure_data_dir()
    file_exists = os.path.exists(ALERTS_CSV)
    with open(ALERTS_CSV, "a", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        if not file_exists:
            writer.writerow(
                [
                    "timestamp",
                    "alert_type",
                    "message",
                    "gps_lat",
                    "gps_lng",
                    "gps_valid",
                    "weight",
                ]
            )
        gps = state.get("gps", {}) if isinstance(state.get("gps"), dict) else {}
        writer.writerow(
            [
                datetime.now().isoformat(),
                alert_type,
                message,
                gps.get("lat"),
                gps.get("lng"),
                1 if gps.get("valid") else 0,
                state.get("weight"),
            ]
        )


device_state: Dict[str, Any] = {
    "weight": 0,
    "vibration": False,
    "gps": {"lat": None, "lng": None, "valid": False},
    "tollgate": {"angle": 0, "status": "closed"},
    "alarm": {"active": False, "lastTriggered": None},
    "emergencyLight": {"active": False, "lastTriggered": None},
    "overloadDetected": False,
    "vibrationDetected": False,
    "lastUpdate": None,
    "alerts": [],
}

clients: Set[websockets.WebSocketServerProtocol] = set()


async def broadcast(message: Dict[str, Any]):
    if not clients:
        return

    payload = json.dumps(message)
    dead = []
    for ws in clients:
        try:
            await ws.send(payload)
        except Exception:
            dead.append(ws)

    for ws in dead:
        clients.discard(ws)


def persist_state_snapshot(state: Dict[str, Any]):
    _write_device_state(state)
    _append_device_row(state)


def update_state_from_sensor_data(data: Dict[str, Any]):
    device_state["weight"] = float(data.get("weight", 0) or 0)
    device_state["vibration"] = bool(data.get("vibration", False))

    if isinstance(data.get("gps"), dict):
        device_state["gps"] = {
            "lat": data["gps"].get("lat"),
            "lng": data["gps"].get("lng"),
            "valid": bool(data["gps"].get("valid", False)),
        }

    if isinstance(data.get("tollgate"), dict):
        device_state["tollgate"] = {
            "angle": int(data["tollgate"].get("angle", 0) or 0),
            "status": data["tollgate"].get("status", "closed"),
        }

    device_state["alarm"]["active"] = bool(data.get("alarm", False))
    device_state["emergencyLight"]["active"] = bool(data.get("emergencyLight", False))
    device_state["overloadDetected"] = bool(data.get("overloadDetected", False))
    device_state["vibrationDetected"] = bool(data.get("vibrationDetected", False))
    device_state["lastUpdate"] = datetime.now().isoformat()


async def handler(ws: websockets.WebSocketServerProtocol, path: Optional[str] = None):
    clients.add(ws)
    try:
        await ws.send(json.dumps({"type": "initial_state", "data": device_state}))

        async for raw in ws:
            try:
                msg = json.loads(raw)
            except Exception:
                continue

            msg_type = msg.get("type")
            if msg_type == "sensor_data":
                update_state_from_sensor_data(msg)
                persist_state_snapshot(device_state)

                if msg.get("overloadDetected"):
                    _append_alert("OVERLOAD", f"Vehicle overload detected: {device_state['weight']}g", device_state)

                if msg.get("vibrationDetected"):
                    _append_alert("VIBRATION", "Unauthorized activity detected", device_state)

                await broadcast({"type": "device_update", "data": device_state})

            elif msg_type == "control_command":
                # Relay control commands to all clients (including ESP32)
                await broadcast(msg)

            elif msg_type == "esp32_status":
                await broadcast({"type": "esp32_status", "message": msg.get("message", "")})

    finally:
        clients.discard(ws)


async def main():
    host = _env("WS_HOST", "0.0.0.0")
    port = int(_env("WS_PORT", "3000"))

    _ensure_data_dir()

    print("\n" + "=" * 60)
    print("  Sand Theft Detection WebSocket Server (Python)")
    print(f"  Listening on ws://{host}:{port}/")
    print("=" * 60 + "\n")

    async with websockets.serve(handler, host, port, ping_interval=20, ping_timeout=20):
        await asyncio.Future()  # run forever


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
