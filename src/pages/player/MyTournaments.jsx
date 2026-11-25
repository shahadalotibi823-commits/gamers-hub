// P-06 بطولاتي: الجدول والنتائج — FR-P6
import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { getMatches, getMyRegistration, getPlayer, getTournament } from "../../services/db";
import { placementLabel, roundName } from "../../services/bracket";
import { Badge, Button, Card, Spinner, StatusBadge, Tabs, formatDate, toDate } from "../../components/ui";
import { tr } from "../../i18n";

export default function MyTournaments() {
  const { user } = useAuth();
  const [items, setItems] = useState(null);
  const [tab, setTab] = useState("current");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    async function load() {
      const player = await getPlayer(user.uid);
      const list = await Promise.all(
        (player?.tournamentIds || []).map(async (tid) => {
          const [t, reg, matches] = await Promise.all([getTournament(tid), getMyRegistration(tid, user.uid), getMatches(tid)]);
          if (!t || reg?.status !== "Registered") return null;
          const mine = matches.filter((m) => m.player1Id === user.uid || m.player2Id === user.uid);
          return { t, reg, matches: mine };
        }),
      );
      setItems(list.filter(Boolean).sort((a, b) => toDate(b.t.startDate) - toDate(a.t.startDate)));
    }
    load();
  }, [user.uid]);

  // العد التنازلي يتحدث كل دقيقة
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  if (!items) return <Spinner />;

  const current = items.filter((i) => !["Completed", "Cancelled"].includes(i.t.status));
  const previous = items.filter((i) => ["Completed", "Cancelled"].includes(i.t.status));

  // أقرب مباراة جاية لها موعد
  const upcoming = current
    .flatMap((i) => i.matches.map((m) => ({ ...m, t: i.t })))
    .filter((m) => m.status === "Scheduled" && m.matchDate && toDate(m.matchDate) > now)
    .sort((a, b) => toDate(a.matchDate) - toDate(b.matchDate))[0];

  const shown = tab === "current" ? current : previous;

  return (
    <div className="flex flex-col gap-8">
      <h1 className="m-0 text-4xl font-bold">{tr("بطولاتي", "My Tournaments")}</h1>

      {upcoming && <NextMatch match={upcoming} me={user.uid} now={now} />}

      <div>
        <Tabs
          active={tab}
          onChange={setTab}
          tabs={[
            { id: "current", label: tr("الحالية", "Current"), count: current.length },
            { id: "previous", label: tr("السابقة", "Past"), count: previous.length },
          ]}
        />
        {shown.length === 0 ? (
          <Card className="p-10 text-center text-muted flex flex-col items-center gap-4">
            {tab === "current" ? tr("ما أنت مسجّل في بطولات حالية.", "You're not registered in any current tournaments.") : tr("ما عندك بطولات سابقة للحين.", "You don't have any past tournaments yet.")}
            {tab === "current" && <Button to="/tournaments">{tr("تصفح البطولات", "Browse tournaments")}</Button>}
          </Card>
        ) : (
          <div className="flex flex-col gap-5">
            {shown.map((item) => (
              <TournamentBlock key={item.t.id} item={item} me={user.uid} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function NextMatch({ match: m, me, now }) {
  const opponent = m.player1Id === me ? m.player2Name : m.player1Name;
  const myName = m.player1Id === me ? m.player1Name : m.player2Name;
  const diff = Math.max(0, toDate(m.matchDate) - now);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);

  return (
    <div className="rounded-2xl border border-accent/60 bg-surface p-7 flex flex-wrap items-center justify-between gap-6">
      <div className="flex flex-col gap-3">
        <span className="text-accent font-semibold text-sm">{tr("مباراتك القادمة", "Your next match")}</span>
        <div className="flex items-center gap-3 font-game font-bold text-3xl">
          <span>{myName}</span>
          <span className="text-muted text-xl">vs</span>
          <span className="text-muted">{opponent}</span>
        </div>
        <span className="text-sm text-muted">
          {m.t.name} · {roundName(m.roundNumber, m.t.totalRounds)} · {formatDate(m.matchDate, true)}
        </span>
      </div>
      <div className="flex items-center gap-3">
        {[
          [minutes, tr("دقيقة", "min")],
          [hours, tr("ساعة", "hr")],
          [days, tr("يوم", "days")],
        ].map(([v, l]) => (
          <div key={l} className="w-20 rounded-xl bg-bg py-3 text-center">
            <div className="font-game font-bold text-3xl">{v}</div>
            <div className="text-xs text-muted">{l}</div>
          </div>
        ))}
        <Button to={`/tournaments/${m.t.id}/bracket`} className="ms-3">
          {tr("عرض البراكت", "View bracket")}
        </Button>
      </div>
    </div>
  );
}

function TournamentBlock({ item: { t, reg, matches }, me }) {
  const place = reg.finalPlacement;
  const header = (
    <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="m-0 text-xl font-bold">{t.name}</h2>
        <StatusBadge status={t.status === "Open" ? "Open" : t.status} />
        {place === 1 && <Badge color="amber">{tr("المركز الأول", "1st place")}</Badge>}
        {place > 1 && t.status === "Completed" && <Badge color="gray">{placementLabel(place)}</Badge>}
      </div>
      <span className="font-game font-bold text-primary-soft uppercase">{t.gameName}</span>
    </div>
  );

  if (!t.bracketGenerated) {
    return (
      <Card className="pb-6">
        {header}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 pt-4">
          <p className="m-0 text-muted">
            {t.status === "Cancelled" ? tr(`البطولة ملغاة. ${t.cancelReason || ""}`, `Tournament cancelled. ${t.cancelReason || ""}`) : tr(`أنت مسجّل. يتولد الجدول بعد إغلاق التسجيل في ${formatDate(t.registrationDeadline)}.`, `You're registered. The bracket is generated after registration closes on ${formatDate(t.registrationDeadline)}.`)}
          </p>
          <Button variant="outline" to={`/tournaments/${t.id}`}>
            {tr("تفاصيل البطولة", "Tournament details")}
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      {header}
      <div className="overflow-x-auto mt-4">
        <table className="w-full text-start border-collapse [&_th]:text-start min-w-[560px]">
          <thead>
            <tr className="text-sm text-muted">
              <th className="font-medium px-6 py-3">{tr("الجولة", "Round")}</th>
              <th className="font-medium px-6 py-3">{tr("الخصم", "Opponent")}</th>
              <th className="font-medium px-6 py-3">{tr("الموعد", "Date & time")}</th>
              <th className="font-medium px-6 py-3">{tr("النتيجة", "Score")}</th>
              <th className="font-medium px-6 py-3">{tr("الحالة", "Status")}</th>
            </tr>
          </thead>
          <tbody>
            {matches.map((m) => {
              const amP1 = m.player1Id === me;
              const opponentName = amP1 ? m.player2Name : m.player1Name;
              const [s1, s2] = (m.result || "").split("-").map((s) => s.trim());
              const score = m.status === "Completed" && m.result !== "W/O" ? (amP1 ? `${s1} - ${s2}` : `${s2} - ${s1}`) : "—";
              let badge;
              if (m.status === "Bye") badge = <Badge color="gray">{tr("تأهل تلقائي", "Auto-advanced")}</Badge>;
              else if (m.status === "Completed") badge = m.winnerId === me ? <Badge color="green">{tr("فوز", "Win")}</Badge> : <Badge color="red">{tr("خسارة", "Loss")}</Badge>;
              else if (!opponentName) badge = <Badge color="amber">{tr("بانتظار", "Waiting")}</Badge>;
              else badge = <Badge color="blue">{m.matchDate ? tr("مجدولة", "Scheduled") : tr("بدون موعد", "Not scheduled")}</Badge>;
              return (
                <tr key={m.id} className="border-t border-line">
                  <td className="px-6 py-3.5">{roundName(m.roundNumber, t.totalRounds)}</td>
                  <td className="px-6 py-3.5 font-game font-bold">{m.status === "Bye" ? <span className="text-muted">BYE</span> : opponentName || <span className="text-muted font-sans font-normal">{tr("يتحدد لاحقًا", "To be decided")}</span>}</td>
                  <td className="px-6 py-3.5">{m.matchDate ? formatDate(m.matchDate, true) : "—"}</td>
                  <td className="px-6 py-3.5 font-game font-bold" dir="ltr">{score}</td>
                  <td className="px-6 py-3.5">{badge}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
