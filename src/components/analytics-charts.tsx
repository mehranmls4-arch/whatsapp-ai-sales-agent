"use client";

import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const COLORS = ["#7A4A2B", "#B8792C", "#3F6B4A", "#9C4A3B", "#4A5568", "#C9A876"];

export function StageFunnelChart({ data }: { data: { stage: string; count: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ left: -20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD5" vertical={false} />
        <XAxis dataKey="stage" tick={{ fontSize: 12, fill: "#5B564D" }} />
        <YAxis tick={{ fontSize: 12, fill: "#5B564D" }} allowDecimals={false} />
        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: "#E4DFD5" }} />
        <Bar dataKey="count" fill="#7A4A2B" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ProductCategoryPie({ data }: { data: { name: string; value: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
          {data.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: "#E4DFD5" }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function ConversationsOverTimeChart({ data }: { data: { date: string; count: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ left: -20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD5" vertical={false} />
        <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#5B564D" }} />
        <YAxis tick={{ fontSize: 12, fill: "#5B564D" }} allowDecimals={false} />
        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: "#E4DFD5" }} />
        <Line type="monotone" dataKey="count" stroke="#3F6B4A" strokeWidth={2} dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
