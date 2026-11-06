/* eslint-disable react-refresh/only-export-components */
import { Link } from "react-router-dom";
import { describeGame } from "../services/db";
import { Avatar, Badge, Card } from "./ui";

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
    <Link to={`/players/${player.id}`}>
      <Card className="p-6 h-full flex flex-col items-center gap-3 text-center hover:border-primary transition">
        <Avatar name={player.gamerTag} size={72} />
        <div className="font-game font-bold text-xl">{player.gamerTag}</div>
        {g ? <Badge>{`${g.gameName} · ${g.rankName}`}</Badge> : <Badge color="gray">بدون ألعاب</Badge>}
        <div className="text-sm text-muted">{count ? `${count} بطولات` : "لا توجد بطولات بعد"}</div>
        {player.available ? <Badge color="green">متاح</Badge> : <span className="text-sm text-muted">في فريق</span>}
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
          <div className="text-sm text-muted">{[player.city, player.age && `${player.age} سنة`].filter(Boolean).join(" · ") || "—"}</div>
        </div>
      </div>
      <div className="flex items-center justify-between rounded-xl bg-bg px-4 py-3">
        <span className="font-game font-bold">{g?.gameName || "—"}</span>
        {g && <Badge>{g.rankName}</Badge>}
      </div>
      <div className="flex justify-between text-sm">
        <span className="text-muted">بطولات</span>
        <span className="font-bold">{count}</span>
      </div>
      <Link to={`/players/${player.id}`} className="h-11 rounded-xl border border-line grid place-items-center font-semibold hover:bg-bg">
        عرض البروفايل
      </Link>
    </Card>
  );
}
