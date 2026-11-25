// P-03 تصفح اللاعبين — FR-P7
import { useEffect, useMemo, useState } from "react";
import { getGames, getPlayers } from "../../services/db";
import { PlayerTile, mainGame } from "../../components/PlayerCard";
import { Button, Card, Icon, PageTitle, Spinner } from "../../components/ui";
import { tr } from "../../i18n";

const PAGE = 15;

export default function BrowsePlayers() {
  const [players, setPlayers] = useState(null);
  const [games, setGames] = useState([]);
  const [gameId, setGameId] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("rank");
  const [shown, setShown] = useState(PAGE);

  useEffect(() => {
    Promise.all([getPlayers(), getGames()]).then(([p, g]) => {
      setPlayers(p);
      setGames(g);
    });
  }, []);

  const list = useMemo(() => {
    if (!players) return [];
    let result = players.filter((p) => p.gamerTag.toLowerCase().includes(search.trim().toLowerCase()));
    if (gameId) result = result.filter((p) => p.games.some((g) => g.gameId === gameId));
    const rankOf = (p) => mainGame(p, games, gameId)?.rankOrder || 0;
    if (sort === "rank") result.sort((a, b) => rankOf(b) - rankOf(a));
    if (sort === "tournaments") result.sort((a, b) => (b.tournamentIds?.length || 0) - (a.tournamentIds?.length || 0));
    return result;
  }, [players, games, gameId, search, sort]);

  if (!players) return <Spinner />;

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title={tr("اللاعبون", "Players")} subtitle={tr(`${players.length} لاعب على المنصة`, `${players.length} players on the platform`)}>
        <div className="flex gap-3">
          <div className="relative">
            <Icon name="search" className="absolute start-4 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input ps-11 w-64" placeholder={tr("ابحث باسم اللاعب", "Search by player name")} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="input w-40" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="rank">{tr("الأعلى رانك", "Highest rank")}</option>
            <option value="tournaments">{tr("الأكثر بطولات", "Most tournaments")}</option>
          </select>
        </div>
      </PageTitle>

      <div className="flex flex-wrap gap-2">
        {[{ id: "", gameName: tr("الكل", "All") }, ...games].map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setGameId(g.id)}
            className={`h-10 px-5 rounded-full font-game font-semibold border cursor-pointer ${gameId === g.id ? "bg-primary border-primary text-white" : "border-line text-muted hover:text-ink"}`}
          >
            {g.gameName}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <Card className="p-10 text-center text-muted">{tr("ما فيه لاعبين يطابقون البحث.", "No players match your search.")}</Card>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4">
          {list.slice(0, shown).map((p) => (
            <PlayerTile key={p.id} player={p} games={games} gameId={gameId} />
          ))}
        </div>
      )}

      {shown < list.length && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={() => setShown(shown + PAGE)}>
            {tr("عرض المزيد", "Show more")}
          </Button>
        </div>
      )}
    </div>
  );
}
