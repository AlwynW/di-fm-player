import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useListenStatsQuery, useResetListenStats } from "../hooks/useChannels";
import {
  formatLastListened,
  formatListenMinutes,
} from "../lib/formatListenTime";
import type { ChannelStats } from "../types";
import { SegmentedControl } from "./SegmentedControl";
import { useToast } from "./Toast";
import { difm } from "../lib/difm";

const CHART_COLORS = [
  "#588df3",
  "#3a6fe0",
  "#7da5f7",
  "#2d5bb8",
  "#9bb8fa",
  "#1e4494",
  "#6b93f5",
  "#4a7ae8",
  "#a8c4fb",
  "#3568c9",
  "#527ee6",
  "#789ef8",
  "#456dc2",
];

type StatsMetric = "minutes" | "starts";
type ChartType = "column" | "donut";

interface ChartRow {
  name: string;
  value: number;
  fill: string;
}

function metricValue(ch: ChannelStats, metric: StatsMetric): number {
  return metric === "minutes" ? ch.totalPlayMinutes : ch.startCount;
}

function buildChartRows(
  channels: Record<string, ChannelStats>,
  metric: StatsMetric,
): ChartRow[] {
  const sorted = Object.values(channels).sort(
    (a, b) => metricValue(b, metric) - metricValue(a, metric),
  );
  const top = sorted.slice(0, 12);
  const rest = sorted.slice(12);
  const otherValue = rest.reduce((sum, s) => sum + metricValue(s, metric), 0);

  const rows: ChartRow[] = top
    .filter((s) => metricValue(s, metric) > 0)
    .map((s, i) => ({
      name: s.name,
      value: metricValue(s, metric),
      fill: CHART_COLORS[i % CHART_COLORS.length],
    }));

  if (otherValue > 0) {
    rows.push({
      name: "Other",
      value: otherValue,
      fill: CHART_COLORS[12 % CHART_COLORS.length],
    });
  }

  return rows;
}

function formatMetricValue(value: number, metric: StatsMetric): string {
  return metric === "minutes" ? formatListenMinutes(value) : `${value} times`;
}

function ChartTooltip({
  active,
  payload,
  metric,
}: {
  active?: boolean;
  payload?: Array<{ payload: ChartRow }>;
  metric: StatsMetric;
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded border border-line bg-surface px-2 py-1 text-xs shadow-lg">
      <div className="font-medium text-fg">{row.name}</div>
      <div className="text-muted">{formatMetricValue(row.value, metric)}</div>
    </div>
  );
}

interface ListenStatsViewProps {
  onBack: () => void;
}

export function ListenStatsView({ onBack }: ListenStatsViewProps) {
  const { data, isLoading } = useListenStatsQuery();
  const resetMutation = useResetListenStats();
  const { showToast } = useToast();
  const [metric, setMetric] = useState<StatsMetric>("minutes");
  const [chartType, setChartType] = useState<ChartType>("column");
  const [resetArmed, setResetArmed] = useState(false);
  const resetArmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const disarmReset = () => {
    setResetArmed(false);
    if (resetArmTimer.current) clearTimeout(resetArmTimer.current);
  };

  const handleReset = async () => {
    if (!resetArmed) {
      setResetArmed(true);
      resetArmTimer.current = setTimeout(disarmReset, 3000);
      return;
    }
    disarmReset();
    try {
      await resetMutation.mutateAsync();
      showToast("Listen stats reset.");
    } catch (err) {
      showToast("Could not reset stats.");
      console.error(err);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onBack();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onBack]);

  const channels = data?.channels ?? {};
  const chartRows = useMemo(
    () => buildChartRows(channels, metric),
    [channels, metric],
  );
  const hasStats = useMemo(
    () =>
      Object.values(channels).some(
        (ch) => ch.startCount > 0 || ch.totalPlayMinutes > 0,
      ),
    [channels],
  );
  const hasChartData = chartRows.length > 0;

  const summary = useMemo(() => {
    const entries = Object.values(channels);
    const totalMinutes = entries.reduce((s, c) => s + c.totalPlayMinutes, 0);
    const totalStarts = entries.reduce((s, c) => s + c.startCount, 0);
    const topByMinutes = [...entries].sort(
      (a, b) => b.totalPlayMinutes - a.totalPlayMinutes,
    )[0];
    const topByStarts = [...entries].sort(
      (a, b) => b.startCount - a.startCount,
    )[0];
    return {
      totalMinutes,
      totalStarts,
      channelCount: entries.length,
      topByMinutes: topByMinutes?.name ?? "—",
      topByStarts: topByStarts?.name ?? "—",
    };
  }, [channels]);

  const metricLabel =
    metric === "minutes" ? "Total play minutes" : "Times played";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <button
          type="button"
          onClick={onBack}
          className="no-drag grid h-7 w-7 shrink-0 place-items-center rounded text-faint transition hover:bg-hover hover:text-fg"
          title="Back to player"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <h2 className="min-w-0 flex-1 text-sm font-semibold text-fg">
          Listen stats
        </h2>
        <button
          type="button"
          onClick={() => void handleReset()}
          disabled={resetMutation.isPending || isLoading || !hasStats}
          title={resetArmed ? undefined : "Reset stats"}
          className={`no-drag shrink-0 rounded transition disabled:cursor-default disabled:opacity-40 ${
            resetArmed
              ? "px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-red-500 hover:bg-red-500/10"
              : "grid h-7 w-7 place-items-center text-faint hover:bg-red-500/10 hover:text-red-500"
          }`}
        >
          {resetArmed ? (
            "Confirm reset"
          ) : (
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 6h18" />
              <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
            </svg>
          )}
        </button>
      </div>

      <div className="di-scroll flex-1 overflow-y-auto px-4 py-4">
        {isLoading ? (
          <p className="text-center text-sm text-muted">Loading…</p>
        ) : !hasStats ? (
          <p className="py-8 text-center text-sm text-muted">
            No listening stats yet. Play a channel to start tracking.
          </p>
        ) : (
          <>
            <div className="mb-4 grid grid-cols-2 gap-1">
              <SummaryCell
                label="Total time"
                value={formatListenMinutes(summary.totalMinutes)}
              />
              <SummaryCell
                label="Total starts"
                value={String(summary.totalStarts)}
              />
              <SummaryCell
                label="Channels"
                value={String(summary.channelCount)}
              />
              <SummaryCell
                label={metric === "minutes" ? "Most listened" : "Most started"}
                value={
                  metric === "minutes"
                    ? summary.topByMinutes
                    : summary.topByStarts
                }
              />
            </div>

            <div className="mb-3 flex flex-col gap-2">
              <SegmentedControl
                value={metric}
                onChange={setMetric}
                options={[
                  { value: "minutes", label: "Play minutes" },
                  { value: "starts", label: "Times played" },
                ]}
              />
              <SegmentedControl
                value={chartType}
                onChange={setChartType}
                options={[
                  { value: "column", label: "Column" },
                  { value: "donut", label: "Donut" },
                ]}
              />
            </div>

            <section>
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
                {metricLabel}
              </h3>
              <div
                className={
                  chartType === "column" ? "h-56 w-full" : "mx-auto h-64 w-full"
                }
              >
                {hasChartData ? (
                  <ResponsiveContainer width="100%" height="100%">
                    {chartType === "column" ? (
                      <BarChart
                        data={chartRows}
                        margin={{ top: 8, right: 8, left: 8, bottom: 8 }}
                      >
                        <XAxis dataKey="name" hide />
                        <YAxis hide />
                        <Tooltip
                          content={<ChartTooltip metric={metric} />}
                          cursor={{ fill: "var(--hover)" }}
                        />
                        <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={40}>
                          {chartRows.map((row) => (
                            <Cell key={row.name} fill={row.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    ) : (
                      <PieChart>
                        <Pie
                          data={chartRows}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius="52%"
                          outerRadius="78%"
                          paddingAngle={2}
                          stroke="var(--surface)"
                          strokeWidth={2}
                          label={false}
                        >
                          {chartRows.map((row) => (
                            <Cell key={row.name} fill={row.fill} />
                          ))}
                        </Pie>
                        <Tooltip content={<ChartTooltip metric={metric} />} />
                      </PieChart>
                    )}
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center px-4 text-center text-xs text-muted">
                    No chart data for this metric yet. Try times played, or keep
                    listening to build up minutes.
                  </div>
                )}
              </div>
            </section>

            <section className="mt-5">
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
                All channels
              </h3>
              <div className="overflow-hidden rounded-lg bg-surface">
                <table className="w-full table-fixed text-xs">
                  <thead>
                    <tr className="border-b border-line">
                      <th className="px-3 py-2 text-left text-[10px] font-bold uppercase tracking-widest text-faint">
                        Channel
                      </th>
                      <th
                        className={`w-[4.5rem] px-2 py-2 text-right text-[10px] font-bold uppercase tracking-widest ${
                          metric === "minutes" ? "text-accent" : "text-faint"
                        }`}
                      >
                        Time
                      </th>
                      <th
                        className={`w-[3.25rem] px-2 py-2 text-right text-[10px] font-bold uppercase tracking-widest ${
                          metric === "starts" ? "text-accent" : "text-faint"
                        }`}
                      >
                        Starts
                      </th>
                      <th className="w-[5.5rem] px-3 py-2 text-right text-[10px] font-bold uppercase tracking-widest text-faint">
                        Last
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(channels)
                      .sort(
                        ([, a], [, b]) =>
                          metricValue(b, metric) - metricValue(a, metric),
                      )
                      .map(([key, ch]) => (
                        <tr
                          key={key}
                          className="border-b border-line/60 last:border-0 transition hover:bg-hover/40"
                        >
                          <td className="truncate px-3 py-2 font-medium text-fg">
                            {ch.name}
                          </td>
                          <td
                            className={`px-2 py-2 text-right tabular-nums ${
                              metric === "minutes"
                                ? "font-medium text-accent"
                                : "text-muted"
                            }`}
                          >
                            {formatListenMinutes(ch.totalPlayMinutes)}
                          </td>
                          <td
                            className={`px-2 py-2 text-right tabular-nums ${
                              metric === "starts"
                                ? "font-medium text-accent"
                                : "text-muted"
                            }`}
                          >
                            {ch.startCount}
                          </td>
                          <td className="truncate px-3 py-2 text-right text-muted">
                            {formatLastListened(ch.lastListenedAt)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
        <StatsFooter />
      </div>
    </div>
  );
}

function StatsFooter() {
  const { showToast } = useToast();

  const handleReveal = async () => {
    try {
      await difm.revealListenStatsFile();
    } catch (err) {
      showToast("Could not open stats file.");
      console.error(err);
    }
  };

  return (
    <footer className="mt-6 border-t border-line pt-4 text-xs leading-relaxed text-muted">
      <p>
        Listen stats are stored on this device only and are not synchronized
        across computers or installs.
      </p>
      <button
        type="button"
        onClick={() => void handleReveal()}
        className="mt-2 text-accent underline-offset-2 transition hover:underline"
      >
        Show listen-stats.json in File Explorer
      </button>
    </footer>
  );
}

function SummaryCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-surface px-2 py-1.5">
      <div className="text-[10px] font-bold uppercase tracking-widest text-faint">
        {label}
      </div>
      <div className="mt-0.5 truncate text-sm font-medium text-fg">{value}</div>
    </div>
  );
}
