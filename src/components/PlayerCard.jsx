/* eslint-disable react-refresh/only-export-components */
import { Link } from "react-router-dom";
import { describeGame } from "../services/db";
import { Avatar, Badge, Card } from "./ui";
import { cityLabel, tr } from "../i18n";

// أفضل لعبة للاعب (الأعلى رانك) أو لعبة معينة لو فيه فلتر
export function mainGame(player, games, gameId) {
  const list = player.games.map((g) => ({ ...g, ...describeGame(games, g.gameId, g.rankId) }));
  if (gameId) return list.find((g) => g.gameId === gameId) || list[0];
  return list.sort((a, b) => b.rankOrder - a.rankOrder)[0];
}

// كرت عمودي (صفحة اللاعبين)
export function PlayerTile({ player, games, gameId }) {
  const g = mainGame(player, games, gameId);
  const count = player.tournamentIds?.length || 0;
  return (
    <Link to={`/players/${player.id}`} className="min-w-0">
      <Card className="p-5 h-full min-w-0 flex flex-col items-center gap-3 text-center hover:border-primary transition">
        <Avatar name={player.gamerTag} size={72} />
        <div className="font-game font-bold text-xl max-w-full truncate">{player.gamerTag}</div>
        {g ? <Badge wrap>{`${g.gameName} · ${g.rankName}`}</Badge> : <Badge color="gray">{tr("بدون ألعاب", "No games")}</Badge>}
        <div className="text-sm text-muted">{count ? tr(`${count} بطولات`, `${count} tournaments`) : tr("لا توجد بطولات بعد", "No tournaments yet")}</div>
        {player.available ? <Badge color="green">{tr("متاح", "Available")}</Badge> : <span className="text-sm text-muted">{tr("في فريق", "In a team")}</span>}
      </Card>
    </Link>
  );
}

// كرت أفقي (صفحة بحث المدير)
export function PlayerRow({ player, games, gameId }) {
  const g = mainGame(player, games, gameId);
  const count = player.tournamentIds?.length || 0;
  return (
    <Card className="p-6 flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <Avatar name={player.gamerTag} size={56} />
        <div>
          <div className="font-game font-bold text-xl">{player.gamerTag}</div>
          <div className="text-sm text-muted">{[cityLabel(player.city), player.age && tr(`${player.age} سنة`, `${player.age} yrs`)].filter(Boolean).join(" · ") || "—"}</div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 rounded-xl bg-bg px-4 py-3">
        <span className="font-game font-bold min-w-0">{g?.gameName || "—"}</span>
        {g && <Badge wrap>{g.rankName}</Badge>}
      </div>
      <div className="flex justify-between text-sm">
        <span className="text-muted">{tr("بطولات", "Tournaments")}</span>
        <span className="font-bold">{count}</span>
      </div>
      <Link to={`/players/${player.id}`} className="h-11 rounded-xl border border-line grid place-items-center font-semibold hover:bg-bg">
        {tr("عرض البروفايل", "View profile")}
      </Link>
    </Card>
  );
}
