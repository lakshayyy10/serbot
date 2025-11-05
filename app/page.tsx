"use client";
import { useEffect, useState } from "react";
import Spectrograph from "../components/Spectrograph";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface SensorData {
  temperature: number;
  humidity: number;
  mq8: number;
  timestamp: string;
}

export default function App() {
  const [data, setData] = useState<SensorData[]>([]);
  const [latest, setLatest] = useState<SensorData | null>(null);

  useEffect(() => {
    const ws = new WebSocket("ws://localhost:3000/ws");

    ws.onmessage = (event) => {
      const parsed = parseSensorData(event.data);
      if (parsed) {
        setLatest(parsed);
        setData((prev) => [...prev.slice(-50), parsed]);
      }
    };

    ws.onopen = () => console.log("WebSocket connected");
    ws.onclose = () => console.log("WebSocket closed");

    return () => ws.close();
  }, []);

  const parseSensorData = (raw: string): SensorData | null => {
    try {
      const t = parseFloat(raw.split("TEMP:")[1].split(",")[0]);
      const h = parseFloat(raw.split("HUM:")[1].split(",")[0]);
      const mq = parseInt(raw.split("MQ8:")[1]);
      return { temperature: t, humidity: h, mq8: mq, timestamp: new Date().toLocaleTimeString() };
    } catch {
      return null;
    }
  };

const runTest = async (test: string) => {
  try {
    const res = await fetch("/command", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ test }),
    });

    if (res.ok) {
      console.log(`${test} sent`);
      alert(`${test} sent to server`);
    } else {
      alert(`Failed to send ${test}`);
    }
  } catch (err) {
    console.error(err);
    alert("Error sending test command");
  }
};

  return (
    <div className="min-h-screen bg-black text-white p-6">
      <div className="grid grid-cols-2 gap-6">
        <div>
          <h2 className="text-xl font-semibold mb-3">Sensors</h2>
          <div className="flex flex-col gap-2">
            <SensorCard label="Temperature" value={latest?.temperature} unit="°C" />
            <SensorCard label="Humidity" value={latest?.humidity} unit="%" />
            <SensorCard label="MQ8 Gas" value={latest?.mq8} />
          </div>
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-3">Spectroscopy</h2>
          <Spectrograph />
        </div>
      </div>

      <div className="flex gap-4 mt-6">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            onClick={() => runTest(`TEST${n}`)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-md"
          >
            TEST {n}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-10 mt-12">
        <Chart title="VOC" data={data} dataKey="mq8" color="#00FFAA" />
        <Chart title="NO₂" data={data} dataKey="humidity" color="#FF7F00" />
      </div>
    </div>
  );
}

function SensorCard({ label, value, unit }: { label: string; value?: number; unit?: string }) {
  return (
    <div className="border rounded-md p-4 bg-zinc-900 border-gray-700">
      <strong className="block mb-1 text-sm text-gray-400">{label}</strong>
      {value !== undefined ? (
        <span className="text-2xl font-semibold">
          {value} {unit}
        </span>
      ) : (
        <span className="text-gray-500">Waiting for data...</span>
      )}
    </div>
  );
}

function Chart({
  title,
  data,
  dataKey,
  color,
}: {
  title: string;
  data: any[];
  dataKey: string;
  color: string;
}) {
  return (
    <div>
      <h3 className="mb-2 text-gray-300">{title}</h3>
      <div className="border border-gray-700 rounded-md h-64 p-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#444" />
            <XAxis dataKey="timestamp" stroke="#888" />
            <YAxis stroke="#888" />
            <Tooltip />
            <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

