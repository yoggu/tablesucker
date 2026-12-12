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
  usePlotArea,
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
const CONNECTOR_WIDTH = 20;

type AllPlayersLineChartProps = {
  data: Array<{ game: number } & Record<string, number>>;
  players: Player[];
};

export default function AllPlayersLineChart({
  data,
  players,
}: AllPlayersLineChartProps) {
  return (
    <div className="w-full">
      <ResponsiveContainer
        height={Math.max(350, players.length * AVATAR_STEP + 56)}
      >
        <LineChart
          data={data}
          margin={{
            top: AVATAR_SIZE / 2,
            bottom: 10,
            right: CONNECTOR_WIDTH + AVATAR_SIZE,
          }}
        >
          <YAxis domain={[0, 100]}>
            <Label angle={-90} position="insideLeft">
              Win Rate
            </Label>
          </YAxis>
          <XAxis dataKey="game">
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
          <LineEndAvatars players={players} latest={data.at(-1)} />
        </LineChart>
      </ResponsiveContainer>
      <CustomLegend players={players} />
    </div>
  );
}

function LineEndAvatars({
  players,
  latest,
}: {
  players: Player[];
  latest?: AllPlayersLineChartProps["data"][number];
}) {
  const plot = usePlotArea();
  const xScale = useXAxisScale();
  const yScale = useYAxisScale();
  const x = latest && xScale?.(latest.game);
  if (!plot || !latest || x === undefined || !yScale) return null;

  const endpoints = players
    .flatMap((player, index) => {
      const rate = latest[`player_${player.id}`];
      const y = yScale(rate);
      if (y === undefined) return [];
      return [{ player, rate, y, color: COLORS[index % COLORS.length] }];
    })
    .sort((a, b) => a.y - b.y);

  // Keep the avatars in line order and reserve space below for any ties.
  let nextY = plot.y;
  return endpoints.map(({ player, rate, color, y }, index) => {
    const remaining = endpoints.length - index - 1;
    const maxY = plot.y + plot.height - remaining * AVATAR_STEP;
    const centerY = Math.min(Math.max(y, nextY), maxY);
    nextY = centerY + AVATAR_STEP;
    return (
      <g key={player.id}>
        <line
          x1={x}
          y1={y}
          x2={x + CONNECTOR_WIDTH}
          y2={centerY}
          stroke={color}
          strokeWidth={2}
        />
        <foreignObject
          x={x + CONNECTOR_WIDTH}
          y={centerY - AVATAR_SIZE / 2}
          width={AVATAR_SIZE}
          height={AVATAR_SIZE}
        >
          <ChartAvatar
            player={player}
            color={color}
            title={`${player.name}: ${rate}%`}
          />
        </foreignObject>
      </g>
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
