// A-01 لوحة تحكم الأدمن
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { countPlayers, getPendingMatches, listManagerRequests, listTournaments, syncTournaments } from "../../services/db";
import { roundName } from "../../services/bracket";
import TournamentsTable from "./TournamentsTable";
import { Button, Card, Icon, Spinner, formatTime, toDate } from "../../components/ui";
import { locale, tr } from "../../i18n";

export default function Dashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    async function load() {
      // أول شي: نطبق الإغلاق التلقائي وتوليد البراكت (FR-A3.1 / FR-A4.1)
      const tournaments = await syncTournaments(await listTournaments());
      const [requests, players, pending] = await Promise.all([listManagerRequests(), countPlayers(), getPendingMatches(tournaments)]);
      setData({ tournaments, requests, players, pending });
    }
    load();
  }, []);

  if (!data) return <Spinner />;

  const { tournaments, requests, players, pending } = data;
  const active = tournaments.filter((t) => ["Open", "Closed", "In Progress"].includes(t.status));
  const openCount = tournaments.filter((t) => t.status === "Open").length;
  const pendingRequests = requests.filter((r) => r.status === "Pending").length;
  const today = new Date().toDateString();
  const todayMatches = pending
    .filter((m) => m.matchDate && toDate(m.matchDate).toDateString() === today)
    .sort((a, b) => toDate(a.matchDate) - toDate(b.matchDate));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 text-4xl font-bold">{tr("أهلًا، الأدمن", "Welcome, Admin")}</h1>
          <p className="mt-2 mb-0 text-muted">
            {new Date().toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <Button to="/admin/tournaments/new">
          <Icon name="plus" /> {tr("إنشاء بطولة", "Create tournament")}
        </Button>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label={tr("البطولات النشطة", "Active tournaments")} value={active.length} footer={tr(`${openCount} مفتوحة للتسجيل`, `${openCount} open for registration`)} footerCls="text-green-400" />
        <StatCard label={tr("طلبات مدراء معلقة", "Pending manager requests")} value={pendingRequests} valueCls="text-amber-400" footer={tr("مراجعة الطلبات ←", "Review requests →")} to="/admin/requests" highlight={pendingRequests > 0} />
        <StatCard label={tr("اللاعبون المسجلون", "Registered players")} value={players} footer={tr("على المنصة", "on the platform")} />
        <StatCard label={tr("مباريات تنتظر نتيجة", "Matches awaiting results")} value={pending.length} valueCls="text-accent" footer={tr("إدخال النتائج ←", "Enter results →")} to={pending[0] ? `/admin/tournaments/${pending[0].tournament.id}/matches/${pending[0].id}/result` : "/admin/tournaments"} />
      </div>

      <div className="grid xl:grid-cols-[1fr_300px] gap-6 items-start">
        <Card className="overflow-hidden">
          <div className="flex justify-between items-center px-6 pt-6 pb-2">
            <h2 className="m-0 text-xl font-bold">{tr("البطولات", "Tournaments")}</h2>
            <Link to="/admin/tournaments" className="text-accent text-sm">
              {tr("عرض الكل", "View all")}
            </Link>
          </div>
          <TournamentsTable tournaments={tournaments.slice(0, 6)} />
        </Card>

        <Card className="p-6 flex flex-col gap-3">
          <div className="flex justify-between items-center">
            <h2 className="m-0 text-xl font-bold">{tr("مباريات اليوم", "Today's matches")}</h2>
            <span className="rounded-full bg-blue-500/15 text-blue-300 px-2.5 text-sm font-game font-bold">{todayMatches.length}</span>
          </div>
          {todayMatches.length === 0 && <p className="m-0 text-muted text-sm">{tr("ما فيه مباريات مجدولة اليوم.", "No matches scheduled today.")}</p>}
          {todayMatches.map((m) => (
            <Link key={`${m.tournament.id}-${m.id}`} to={`/admin/tournaments/${m.tournament.id}/matches/${m.id}/result`} className="rounded-xl bg-bg px-4 py-3 flex justify-between gap-2 hover:ring-1 hover:ring-primary">
              <div>
                <div className="font-game font-bold">
                  {m.player1Name} vs {m.player2Name}
                </div>
                <div className="text-xs text-muted">
                  {m.tournament.name} · {roundName(m.roundNumber, m.tournament.totalRounds)}
                </div>
              </div>
              <span className="text-xs text-muted whitespace-nowrap">{formatTime(m.matchDate)}</span>
            </Link>
          ))}
        </Card>
      </div>
    </div>
  );
}

function StatCard({ label, value, valueCls = "", footer, footerCls = "text-muted", to, highlight }) {
  return (
    <Card className={`p-6 flex flex-col gap-2 ${highlight ? "border-amber-500/60" : ""}`}>
      <span className="text-sm text-muted">{label}</span>
      <span className={`font-game font-bold text-4xl ${valueCls}`}>{value}</span>
      {to ? (
        <Link to={to} className="text-sm text-accent">
          {footer}
        </Link>
      ) : (
        <span className={`text-sm ${footerCls}`}>{footer}</span>
      )}
    </Card>
  );
}
