"use client";

import { useSyncExternalStore } from "react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from "recharts";

export type RadarPoint = { label: string; value: number };

const subscribe = () => () => {};

// "Pauk" dijagram proseka po kategorijama (skala 0-5).
export function RatingRadar({ data }: { data: RadarPoint[] }) {
  // Recharts crta samo u browseru: do tada prikazujemo prazno mesto (bez hydration greške).
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  return (
    <div
      role="img"
      aria-label={`Dijagram proseka: ${data
        .map((d) => `${d.label} ${d.value}`)
        .join(", ")}`}
      className="h-64 w-full"
    >
      {mounted && (
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={data} outerRadius="70%">
            <PolarGrid stroke="var(--border)" />
            <PolarAngleAxis
              dataKey="label"
              tick={{ fill: "var(--foreground)", fontSize: 14 }}
            />
            <PolarRadiusAxis domain={[0, 5]} tickCount={6} tick={false} axisLine={false} />
            <Radar
              dataKey="value"
              stroke="var(--primary)"
              fill="var(--primary)"
              fillOpacity={0.25}
              isAnimationActive={false}
            />
          </RadarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
