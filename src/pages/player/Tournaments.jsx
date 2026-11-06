// P-04 البطولات المتاحة
import { useEffect, useState } from "react";
import { effectiveStatus, getGames, listTournaments } from "../../services/db";
import TournamentCard from "../../components/TournamentCard";
import { Card, PageTitle, Spinner, Tabs } from "../../components/ui";

const GROUPS = {
  open: ["Open"],
  live: ["Closed", "In Progress"],
  done: ["Completed", "Cancelled"],
};

export default function Tournaments() {
  const [tournaments, setTournaments] = useState(null);
  const [games, setGames] = useState([]);
  const [tab, setTab] = useState("open");
  const [gameId, setGameId] = useState("");

  useEffect(() => {
    Promise.all([listTournaments(), getGames()]).then(([t, g]) => {
      setTournaments(t);
      setGames(g);
    });
  }, []);

  if (!tournaments) return <Spinner />;

  const inGroup = (t, group) => GROUPS[group].includes(effectiveStatus(t));
  const byGame = tournaments.filter((t) => !gameId || t.gameId === gameId);
  const list = byGame.filter((t) => inGroup(t, tab));

  return (
    <div className="flex flex-col gap-2">
      <PageTitle title="البطولات" subtitle="سجّل في البطولات المفتوحة وتابع اللي شاركت فيها." />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs
          active={tab}
          onChange={setTab}
          tabs={[
            { id: "open", label: "مفتوحة", count: byGame.filter((t) => inGroup(t, "open")).length },
            { id: "live", label: "جارية", count: byGame.filter((t) => inGroup(t, "live")).length },
            { id: "done", label: "منتهية", count: byGame.filter((t) => inGroup(t, "done")).length },
          ]}
        />
        <select className="input w-44 h-11 mb-6" value={gameId} onChange={(e) => setGameId(e.target.value)}>
          <option value="">كل الألعاب</option>
          {games.map((g) => (
            <option key={g.id} value={g.id}>
              {g.gameName}
            </option>
          ))}
        </select>
      </div>

      {list.length === 0 ? (
        <Card className="p-10 text-center text-muted">ما فيه بطولات هنا حاليًا.</Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {list.map((t) => (
            <TournamentCard key={t.id} tournament={t} />
          ))}
        </div>
      )}
    </div>
  );
}
