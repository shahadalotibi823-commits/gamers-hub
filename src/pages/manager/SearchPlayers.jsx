// M-02 البحث والفلترة باللعبة والرانك — FR-M2.1 / FR-M2.2
import { useEffect, useMemo, useState } from "react";
import { getGames, getPlayers } from "../../services/db";
import { PlayerRow } from "../../components/PlayerCard";
import { Button, Card, Icon, Spinner } from "../../components/ui";
import { tr } from "../../i18n";

const PAGE = 6;

// يحوّل الفلاتر المختارة لمفاتيح gameKeys مثل "valorant_immortal"
function buildKeys(games, filters) {
  const keys = [];
  for (const gameId of filters.games) {
    const game = games.find((g) => g.id === gameId);
    const chosen = game.ranks.filter((r) => filters.ranks.includes(`${gameId}_${r.id}`));
    (chosen.length ? chosen : game.ranks).forEach((r) => keys.push(`${gameId}_${r.id}`));
  }
  return keys;
}

const EMPTY = { games: [], ranks: [], hasTournament: false };

export default function SearchPlayers() {
  const [games, setGames] = useState([]);
  const [draft, setDraft] = useState(EMPTY); // الفلاتر قبل الضغط على "تطبيق"
  const [applied, setApplied] = useState(EMPTY);
  const [players, setPlayers] = useState(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getGames().then(setGames);
  }, []);

  // البحث في قاعدة البيانات نفسها باستخدام array-contains-any (NFR2)
  useEffect(() => {
    if (!games.length) return;
    let alive = true;
    const keys = buildKeys(games, applied);
    const tooMany = keys.length > 30; // حد Firestore
    getPlayers(tooMany ? [] : keys).then((list) => {
      if (!alive) return;
      let result = tooMany ? list.filter((p) => p.gameKeys?.some((k) => keys.includes(k))) : list;
      if (applied.hasTournament) result = result.filter((p) => p.tournamentIds?.length > 0);
      setPlayers(result);
      setPage(1);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [games, applied]);

  const filtered = useMemo(
    () => (players || []).filter((p) => p.gamerTag.toLowerCase().includes(search.trim().toLowerCase())),
    [players, search],
  );

  // تطبيق فلاتر جديدة ← يرجع يحمّل من قاعدة البيانات
  function apply(next) {
    setLoading(true);
    setApplied({ ...next }); // نسخة جديدة عشان يعيد البحث حتى لو نفس الفلاتر
    setDraft(next);
  }

  const toggle = (list, value) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

  function removeChip(type, value) {
    const next = type === "game"
      ? { ...applied, games: applied.games.filter((g) => g !== value), ranks: applied.ranks.filter((r) => !r.startsWith(`${value}_`)) }
      : { ...applied, ranks: applied.ranks.filter((r) => r !== value) };
    apply(next);
  }

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const firstGame = applied.games.length === 1 ? applied.games[0] : "";

  return (
    <div className="flex flex-col lg:flex-row gap-6 items-start">
      {/* الفلاتر */}
      <Card className="w-full lg:w-72 p-6 flex flex-col gap-5 lg:sticky lg:top-6">
        <div className="flex justify-between items-center">
          <h2 className="m-0 text-xl font-bold">{tr("الفلاتر", "Filters")}</h2>
          <button type="button" className="text-accent text-sm cursor-pointer" onClick={() => apply(EMPTY)}>
            {tr("مسح الكل", "Clear all")}
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <strong className="text-sm">{tr("اللعبة", "Game")}</strong>
          {games.map((g) => (
            <label key={g.id} className="flex items-center justify-between cursor-pointer">
              {g.gameName}
              <input type="checkbox" checked={draft.games.includes(g.id)} onChange={() => setDraft({ ...draft, games: toggle(draft.games, g.id), ranks: draft.ranks.filter((r) => !r.startsWith(`${g.id}_`) || !draft.games.includes(g.id)) })} />
            </label>
          ))}
        </div>

        {draft.games.map((gid) => {
          const game = games.find((g) => g.id === gid);
          return (
            <div key={gid} className="flex flex-col gap-3 border-t border-line pt-5">
              <strong className="text-sm">{tr("الرانك ·", "Rank ·")} {game.gameName}</strong>
              {[...game.ranks].reverse().map((r) => {
                const key = `${gid}_${r.id}`;
                return (
                  <label key={key} className="flex items-center justify-between cursor-pointer">
                    {r.rankName}
                    <input type="checkbox" checked={draft.ranks.includes(key)} onChange={() => setDraft({ ...draft, ranks: toggle(draft.ranks, key) })} />
                  </label>
                );
              })}
            </div>
          );
        })}

        <label className="flex items-center justify-between gap-3 border-t border-line pt-5 cursor-pointer">
          {tr("شارك في بطولة على الأقل", "Played at least one tournament")}
          <input type="checkbox" checked={draft.hasTournament} onChange={(e) => setDraft({ ...draft, hasTournament: e.target.checked })} />
        </label>

        <Button onClick={() => apply(draft)}>{tr("تطبيق الفلاتر", "Apply filters")}</Button>
      </Card>

      {/* النتائج */}
      <div className="flex-1 min-w-0 flex flex-col gap-5 w-full">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="m-0 text-4xl font-bold">{tr("البحث عن لاعبين", "Find Players")}</h1>
            <p className="mt-2 mb-0 text-muted">{loading ? "..." : tr(`${filtered.length} لاعب مطابق للفلاتر`, `${filtered.length} players match the filters`)}</p>
          </div>
          <div className="relative">
            <Icon name="search" className="absolute start-4 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input ps-11 w-72" placeholder={tr("ابحث باسم اللاعب...", "Search by player name...")} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {(applied.games.length > 0 || applied.ranks.length > 0) && (
          <div className="flex flex-wrap gap-2">
            {applied.games.map((gid) => (
              <Chip key={gid} label={games.find((g) => g.id === gid)?.gameName} onRemove={() => removeChip("game", gid)} />
            ))}
            {applied.ranks.map((key) => {
              const [gid, rid] = key.split("_");
              const rank = games.find((g) => g.id === gid)?.ranks.find((r) => r.id === rid);
              return <Chip key={key} label={rank?.rankName} onRemove={() => removeChip("rank", key)} />;
            })}
          </div>
        )}

        {loading ? (
          <Spinner />
        ) : filtered.length === 0 ? (
          <Card className="p-12 flex flex-col items-center gap-3 text-center">
            <span className="h-14 w-14 grid place-items-center rounded-2xl bg-bg text-muted">
              <Icon name="search" size={26} />
            </span>
            <h3 className="m-0 text-xl font-bold">{tr("ما لقينا لاعبين بهذي الفلاتر", "No players found with these filters")}</h3>
            <p className="m-0 text-muted">{tr("جرّب توسّع الرانك أو تشيل بعض الفلاتر.", "Try widening the rank range or removing some filters.")}</p>
            <Button variant="outline" onClick={() => { apply(EMPTY); setSearch(""); }}>
              {tr("مسح الفلاتر", "Clear filters")}
            </Button>
          </Card>
        ) : (
          <>
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.slice((page - 1) * PAGE, page * PAGE).map((p) => (
                <PlayerRow key={p.id} player={p} games={games} gameId={firstGame} />
              ))}
            </div>
            {pages > 1 && (
              <div className="flex justify-center gap-2">
                {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                  <button key={n} type="button" onClick={() => setPage(n)} className={`h-11 w-11 rounded-xl border font-game font-bold cursor-pointer ${page === n ? "bg-primary border-primary" : "border-line"}`}>
                    {n}
                  </button>
                ))}
                {page < pages && (
                  <Button variant="outline" onClick={() => setPage(page + 1)}>
                    {tr("التالي", "Next")}
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Chip({ label, onRemove }) {
  return (
    <button type="button" onClick={onRemove} className="rounded-full bg-primary/25 text-primary-soft px-3 py-1 text-[13px] font-semibold cursor-pointer">
      × {label}
    </button>
  );
}
