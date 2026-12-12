"use client";

import { useState } from "react";
import { Player } from "@/types/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  CartesianGrid,
  Label,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  useXAxisScale,
} from "recharts";

// Color palette for player lines (bright, high contrast on dark bg)
const COLORS = [
  "#60A5FA", // sky-400
  "#F472B6", // pink-400
  "#34D399", // emerald-400
  "#FBBF24", // amber-400
  "#A78BFA", // violet-400
  "#FB923C", // orange-400
  "#22D3EE", // cyan-400
  "#F87171", // red-400
];

const AVATAR_SIZE = 20;
const AVATAR_STEP = AVATAR_SIZE + 1;
const MIN_PLOT_HEIGHT = 300;
const X_AXIS_HEIGHT = 38;
const TOP_MARGIN = AVATAR_SIZE / 2;
const BOTTOM_MARGIN = 10;

type PlayerSeries = { player: Player; color: string };

type AllPlayersLineChartProps = {
  data: Array<{ game: number } & Record<string, number>>;
  players: Player[];
};

export default function AllPlayersLineChart({
  data,
  players,
}: AllPlayersLineChartProps) {
  const [hiddenIds, setHiddenIds] = useState<Set<number>>(() => new Set());
  const series = players.map((player, index) => ({
    player,
    color: COLORS[index % COLORS.length],
  }));
  const visibleSeries = series.filter(
    ({ player }) => !hiddenIds.has(player.id),
  );
  const latest = data.at(-1);
  const { avatars, width, plotHeight } = layoutAvatars(visibleSeries, latest);

  function togglePlayer(id: number) {
    setHiddenIds((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="w-full">
      <div className="overflow-x-auto">
        <ResponsiveContainer
          minWidth={160 + width}
          height={plotHeight + X_AXIS_HEIGHT + TOP_MARGIN + BOTTOM_MARGIN}
        >
          <LineChart
            data={data}
            margin={{ top: TOP_MARGIN, bottom: BOTTOM_MARGIN, right: width }}
          >
            <YAxis domain={[0, 100]}>
              <Label angle={-90} position="insideLeft">
                Win Rate
              </Label>
            </YAxis>
            <XAxis dataKey="game" height={X_AXIS_HEIGHT} tickMargin={10}>
              <Label offset={-10} position="insideBottom">
                Game
              </Label>
            </XAxis>
            <Tooltip content={<CustomTooltip players={players} />} />
            <CartesianGrid stroke="#334155" />
            {visibleSeries.map(({ player, color }) => (
              <Line
                key={player.id}
                strokeWidth={2}
                dataKey={`player_${player.id}`}
                stroke={color}
                name={player.name}
                isAnimationActive={false}
                connectNulls
                dot={false}
              />
            ))}
            {latest && <LineEndAvatars avatars={avatars} game={latest.game} />}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <CustomLegend
        series={series}
        hiddenIds={hiddenIds}
        onToggle={togglePlayer}
      />
    </div>
  );
}

function layoutAvatars(
  series: PlayerSeries[],
  latest?: AllPlayersLineChartProps["data"][number],
) {
  // Only exact ties share a row. Keep the original line colour for each player.
  const rows = new Map<number, PlayerSeries[]>();
  series.forEach((entry) => {
    const rate = latest?.[`player_${entry.player.id}`];
    if (rate === undefined) return;
    const row = rows.get(rate) ?? [];
    // Recharts draws the last line on top, so put its avatar at the endpoint.
    row.unshift(entry);
    rows.set(rate, row);
  });

  const rates = Array.from(rows.keys()).sort((a, b) => b - a);
  const plotHeight = Math.max(
    MIN_PLOT_HEIGHT,
    (rates.length - 1) * AVATAR_STEP,
  );
  const targets = rates.map((rate) => ((100 - rate) * plotHeight) / 100);

  // Pack in both directions and average to split the displacement evenly.
  const down = [...targets];
  const up = [...targets];
  for (let i = 1; i < rates.length; i++) {
    down[i] = Math.max(targets[i], down[i - 1] + AVATAR_STEP);
  }
  for (let i = rates.length - 2; i >= 0; i--) {
    up[i] = Math.min(targets[i], up[i + 1] - AVATAR_STEP);
  }

  let columns = 0;
  const avatars = rates.flatMap((rate, i) => {
    const row = rows.get(rate)!;
    columns = Math.max(columns, row.length);
    const min = i * AVATAR_STEP;
    const max = plotHeight - (rates.length - 1 - i) * AVATAR_STEP;
    const y = Math.max(min, Math.min(max, (down[i] + up[i]) / 2));
    return row.map((entry, column) => ({ ...entry, rate, column, y }));
  });
  return { avatars, width: columns * AVATAR_STEP, plotHeight };
}

function LineEndAvatars({
  avatars,
  game,
}: {
  avatars: ReturnType<typeof layoutAvatars>["avatars"];
  game: number;
}) {
  const x = useXAxisScale()?.(game);
  if (x === undefined) return null;

  return avatars.map(({ player, rate, color, column, y }) => (
    <foreignObject
      key={player.id}
      x={x + column * AVATAR_STEP}
      y={TOP_MARGIN + y - AVATAR_SIZE / 2}
      width={AVATAR_SIZE}
      height={AVATAR_SIZE}
    >
      <ChartAvatar
        player={player}
        color={color}
        title={`${player.name}: ${rate}%`}
        compact
      />
    </foreignObject>
  ));
}

function ChartAvatar({
  player,
  color,
  title,
  compact = false,
}: {
  player: Player;
  color: string;
  title?: string;
  compact?: boolean;
}) {
  return (
    <Avatar
      className={compact ? "size-full border-2" : "size-6 border-2"}
      style={{ borderColor: color }}
      title={title}
    >
      <AvatarImage src={player.image_url ?? ""} alt={player.name} />
      <AvatarFallback className={compact ? "text-[10px]" : "text-xs"}>
        {player.name.slice(0, 2).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  );
}

type CustomTooltipProps = {
  active?: boolean;
  payload?: Array<{ value?: number; dataKey?: string; color?: string }>;
  label?: string | number;
  players: Player[];
};

const CustomTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  label,
  players,
}) => {
  if (active && payload && payload.length) {
    // Sort by win rate descending
    const sortedPayload = [...payload].sort(
      (a, b) => (b.value as number) - (a.value as number),
    );

    return (
      <div className="bg-muted rounded-lg px-3 py-2">
        <p className="mb-2 font-semibold">{`Game ${label}`}</p>
        <div className="flex flex-col gap-2">
          {sortedPayload.map((entry) => {
            const playerId = parseInt(
              (entry.dataKey as string).replace("player_", ""),
              10,
            );
            const player = players.find((p) => p.id === playerId);
            if (!player || entry.value === undefined) return null;

            return (
              <div
                key={player.id}
                className="flex items-center gap-2"
                style={{ color: entry.color }}
              >
                <Avatar className="h-6 w-6">
                  <AvatarImage src={player.image_url ?? ""} />
                  <AvatarFallback className="text-xs">
                    {player.name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm">{player.name}</span>
                <span className="ml-auto text-sm font-medium">
                  {entry.value}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return null;
};

type CustomLegendProps = {
  series: PlayerSeries[];
  hiddenIds: ReadonlySet<number>;
  onToggle: (id: number) => void;
};

function CustomLegend({ series, hiddenIds, onToggle }: CustomLegendProps) {
  return (
    <div
      role="group"
      aria-label="Players in chart"
      className="flex flex-wrap justify-center gap-y-1 pt-4"
    >
      {series.map(({ player, color }) => (
        <button
          key={player.id}
          type="button"
          aria-label={player.name}
          aria-pressed={!hiddenIds.has(player.id)}
          onClick={() => onToggle(player.id)}
          className="hover:bg-hover flex cursor-pointer items-center gap-2 rounded-md p-2 text-sm transition-colors focus-visible:outline-2 aria-[pressed=false]:line-through aria-[pressed=false]:opacity-50"
          style={{ color }}
        >
          <ChartAvatar player={player} color={color} />
          <span>{player.name}</span>
        </button>
      ))}
    </div>
  );
}
