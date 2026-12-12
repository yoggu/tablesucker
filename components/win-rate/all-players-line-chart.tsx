"use client";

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
  useYAxisScale,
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

const AVATAR_SIZE = 24;
const AVATAR_STEP = AVATAR_SIZE + 4;
const AVATAR_GAP = 8;
const PLOT_HEIGHT = 300;
const X_AXIS_HEIGHT = 30;
const TOP_MARGIN = AVATAR_SIZE / 2;
const BOTTOM_MARGIN = 10;

type AllPlayersLineChartProps = {
  data: Array<{ game: number } & Record<string, number>>;
  players: Player[];
};

export default function AllPlayersLineChart({
  data,
  players,
}: AllPlayersLineChartProps) {
  const latest = data.at(-1);
  const { avatars, width } = layoutAvatars(players, latest);

  return (
    <div className="w-full">
      <div className="overflow-x-auto">
        <ResponsiveContainer
          minWidth={160 + width}
          height={PLOT_HEIGHT + X_AXIS_HEIGHT + TOP_MARGIN + BOTTOM_MARGIN}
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
            <XAxis dataKey="game" height={X_AXIS_HEIGHT}>
              <Label offset={-10} position="insideBottom">
                Game
              </Label>
            </XAxis>
            <Tooltip content={<CustomTooltip players={players} />} />
            <CartesianGrid stroke="#334155" />
            {players.map((player, index) => (
              <Line
                key={player.id}
                strokeWidth={2}
                dataKey={`player_${player.id}`}
                stroke={COLORS[index % COLORS.length]}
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
      <CustomLegend players={players} />
    </div>
  );
}

function layoutAvatars(
  players: Player[],
  latest?: AllPlayersLineChartProps["data"][number],
) {
  // Only move avatars horizontally: their height always represents the real rate.
  const lastRates: number[] = [];
  const avatars = players
    .flatMap((player, index) => {
      const rate = latest?.[`player_${player.id}`];
      if (rate === undefined) return [];
      return [{ player, rate, color: COLORS[index % COLORS.length] }];
    })
    .sort((a, b) => b.rate - a.rate)
    .map((entry) => {
      const free = lastRates.findIndex(
        (rate) => ((rate - entry.rate) * PLOT_HEIGHT) / 100 >= AVATAR_STEP,
      );
      const column = free === -1 ? lastRates.length : free;
      lastRates[column] = entry.rate;
      return { ...entry, column };
    });
  return { avatars, width: AVATAR_GAP + lastRates.length * AVATAR_STEP };
}

function LineEndAvatars({
  avatars,
  game,
}: {
  avatars: ReturnType<typeof layoutAvatars>["avatars"];
  game: number;
}) {
  const x = useXAxisScale()?.(game);
  const yScale = useYAxisScale();
  if (x === undefined || !yScale) return null;

  return avatars.map(({ player, rate, color, column }) => {
    const y = yScale(rate);
    if (y === undefined) return null;
    return (
      <foreignObject
        key={player.id}
        x={x + AVATAR_GAP + column * AVATAR_STEP}
        y={y - AVATAR_SIZE / 2}
        width={AVATAR_SIZE}
        height={AVATAR_SIZE}
      >
        <ChartAvatar
          player={player}
          color={color}
          title={`${player.name}: ${rate}%`}
        />
      </foreignObject>
    );
  });
}

function ChartAvatar({
  player,
  color,
  title,
}: {
  player: Player;
  color: string;
  title?: string;
}) {
  return (
    <Avatar
      className="size-6 border-2"
      style={{ borderColor: color }}
      title={title}
    >
      <AvatarImage src={player.image_url ?? ""} alt={player.name} />
      <AvatarFallback className="text-xs">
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
  players: Player[];
};

const CustomLegend: React.FC<CustomLegendProps> = ({ players }) => {
  return (
    <div className="flex flex-wrap justify-center gap-4 pt-6">
      {players.map((player, index) => (
        <div key={player.id} className="flex items-center gap-2">
          <ChartAvatar player={player} color={COLORS[index % COLORS.length]} />
          <span
            className="text-sm"
            style={{ color: COLORS[index % COLORS.length] }}
          >
            {player.name}
          </span>
        </div>
      ))}
    </div>
  );
};
