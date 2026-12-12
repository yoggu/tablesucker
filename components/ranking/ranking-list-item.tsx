import { cn } from "@/lib/utils";
import { HTMLAttributes } from "react";

export default function RankingListItem({
  children,
  className,
}: HTMLAttributes<HTMLLIElement>) {
  return (
    <li
      className={cn(
        "animate-fade-in grid grid-cols-6 items-center gap-4 border-b border-border pb-4 last:border-0 last:pb-0",
        className,
      )}
    >
      {children}
    </li>
  );
}
