"use client";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer } from "recharts";

export function ConfidenceRadar({ data }: { data: { subject: string; confidence: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <RadarChart data={data} outerRadius="70%">
        <PolarGrid /><PolarAngleAxis dataKey="subject" /><PolarRadiusAxis domain={[0, 100]} tick={false} />
        <Radar dataKey="confidence" stroke="#063B2B" fill="#10A875" fillOpacity={0.4} />
      </RadarChart>
    </ResponsiveContainer>
  );
}
