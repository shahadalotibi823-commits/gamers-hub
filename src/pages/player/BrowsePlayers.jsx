// P-03 تصفح اللاعبين — FR-P7
import { useEffect, useMemo, useState } from "react";
import { getGames, getPlayers } from "../../services/db";
import { PlayerTile, mainGame } from "../../components/PlayerCard";
import { Button, Card, Icon, PageTitle, Spinner } from "../../components/ui";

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
      <PageTitle title="اللاعبون" subtitle={`${players.length} لاعب على المنصة`}>
        <div className="flex gap-3">
          <div className="relative">
            <Icon name="search" className="absolute right-4 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pr-11 w-64" placeholder="ابحث باسم اللاعب" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="input w-40" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="rank">الأعلى رانك</option>
            <option value="tournaments">الأكثر بطولات</option>
          </select>
        </div>
      </PageTitle>

      <div className="flex flex-wrap gap-2">
        {[{ id: "", gameName: "الكل" }, ...games].map((g) => (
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
        <Card className="p-10 text-center text-muted">ما فيه لاعبين يطابقون البحث.</Card>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {list.slice(0, shown).map((p) => (
            <PlayerTile key={p.id} player={p} games={games} gameId={gameId} />
          ))}
        </div>
      )}

      {shown < list.length && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={() => setShown(shown + PAGE)}>
            عرض المزيد
          </Button>
        </div>
      )}
    </div>
  );
}
