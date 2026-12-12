import { GameDetails } from "@/types/types";
import { cn, getWinRateRanking, MIN_WIN_RATE_GAMES } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import PlayerAvatar from "@/components/ui/player-avatar";
import RankingList from "@/components/ranking/ranking-list";
import RankingListItem from "@/components/ranking/ranking-list-item";

type WinRateListProps = {
  games: GameDetails[];
};

export default function WinRateList({ games }: WinRateListProps) {
  const winRates = getWinRateRanking(games);

  return (
    <RankingList>
      {winRates.map(({ winRate, player, games: played, qualified }, index) => (
        <RankingListItem
          key={player.id}
          className={cn(
            !qualified && "text-muted-foreground",
            qualified &&
              winRates[index + 1]?.qualified === false &&
              "mb-2 border-muted-foreground/60 pb-6",
          )}
        >
          <div className="col-span-4 flex items-center gap-2 wrap-anywhere">
            <PlayerAvatar
              player={player}
              showName
              showCrown={qualified && index === 0}
              className={qualified ? undefined : "opacity-70 grayscale"}
              link
            />
            {!qualified && (
              <Badge
                variant="outline"
                className="shrink-0 text-muted-foreground tabular-nums"
                title={`Play ${MIN_WIN_RATE_GAMES} games this season to qualify`}
              >
                {played}/{MIN_WIN_RATE_GAMES}
                <span className="sr-only">
                  {" "}games played towards qualification this season
                </span>
              </Badge>
            )}
          </div>
          <span className="col-span-2 text-center">{winRate}%</span>
        </RankingListItem>
      ))}
    </RankingList>
  );
}
