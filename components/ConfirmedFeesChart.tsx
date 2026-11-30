"use client";

import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import SafeResponsiveContainer from "@/components/charts/SafeResponsiveContainer";
import { formatSatVb } from "@/lib/feeBands";
import type { ConfirmedFeePoint } from "@/lib/bitcoinProviders";
import { useTranslation } from "@/lib/i18n";

export default function ConfirmedFeesChart({ points, compact = false }: {
  points: ConfirmedFeePoint[];
  compact?: boolean;
}) {
  const { locale, t } = useTranslation();
  const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" });
  const data = points.map(point => ({ ...point, range: [point.lower, point.upper] }));
  return (
    <div className={compact ? "h-24 w-full min-w-0" : "h-80 w-full min-w-0"}>
      <SafeResponsiveContainer width="100%" height="100%" minHeight={compact ? 64 : 260}>
        <AreaChart data={data} margin={{ top: 8, right: 12, left: compact ? 0 : 8, bottom: 0 }}>
          <CartesianGrid stroke="#1e293b" strokeDasharray="3 4" vertical={false} />
          <XAxis type="number" dataKey="timestamp" domain={["dataMin", "dataMax"]} hide={compact}
            tickFormatter={value => time.format(value)} minTickGap={45} stroke="#64748b" />
          <YAxis hide={compact} domain={[0, "auto"]} stroke="#64748b" unit=" sat/vB" width={85} />
          <Tooltip labelFormatter={value => time.format(Number(value))}
            contentStyle={{ backgroundColor: "#020617", borderColor: "#334155" }}
            formatter={(value, name) => [
              `${Array.isArray(value) ? value.map(item => formatSatVb(Number(item))).join("–") : formatSatVb(Number(value))} sat/vB`,
              String(name),
            ]} />
          <Area type="linear" dataKey="range" stroke="none" fill="#38bdf8" fillOpacity={0.18}
            name={t.fees.percentileRange} isAnimationActive={false} />
          <Area type="linear" dataKey="median" stroke="#22d3ee" strokeWidth={2} fill="none"
            name={t.fees.medianConfirmed} isAnimationActive={false} />
        </AreaChart>
      </SafeResponsiveContainer>
    </div>
  );
}
