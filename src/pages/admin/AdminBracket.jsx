// T-04 البراكت بعد التوليد التلقائي (مع الـ Byes) — FR-A4.1 / FR-A4.2
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getMatches, getTournament } from "../../services/db";
import { bracketSize, globalMatchNumber, roundName } from "../../services/bracket";
import BracketView from "../../components/BracketView";
import { Alert, Button, Card, Spinner, StatusBadge } from "../../components/ui";
import { tr } from "../../i18n";

export default function AdminBracket() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    Promise.all([getTournament(id), getMatches(id)]).then(([t, matches]) => setData({ t, matches }));
  }, [id]);

  if (!data) return <Spinner />;
  const { t, matches } = data;

  if (!matches.length) {
    return (
      <Card className="p-10 text-center flex flex-col items-center gap-4">
        <p className="m-0 text-muted">{tr("ما تولد البراكت للحين. لازم يتسكر التسجيل أول.", "The bracket hasn't been generated yet. Registration must close first.")}</p>
        <Button to={`/admin/tournaments/${id}`}>{tr("متابعة التسجيلات", "Manage registrations")}</Button>
      </Card>
    );
  }

  const players = t.bracketPlayers || t.registeredCount;
  const byes = bracketSize(players) - players;
  const ready = selected && selected.player1Id && selected.player2Id && selected.status === "Scheduled";
  const base = `/admin/tournaments/${id}/matches/${selected?.id}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-sm text-muted">{tr("البطولات /", "Tournaments /")} {t.name}</div>
          <div className="flex items-center gap-3 mt-1">
            <h1 className="m-0 text-4xl font-bold">{tr("البراكت", "Bracket")}</h1>
            <StatusBadge status={t.status} />
          </div>
        </div>
        <div className="flex flex-wrap gap-5 text-sm text-muted">
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded bg-primary" /> {tr("متأهل", "Advanced")}
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded border border-dashed border-muted" /> {tr("BYE · تأهل تلقائي", "BYE · Auto-advanced")}
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded border border-accent" /> {tr("المباراة القادمة", "Next match")}
          </span>
        </div>
      </div>

      <Alert type="info">
        {tr("اكتمل", "Filled")} <strong>{players}</strong> {tr("من", "of")} <strong>{bracketSize(players)}</strong> {tr("لاعبين", "players")}
        {byes > 0 ? (
          <>
            {tr("، فأضاف النظام", ", so the system added")} <strong>{byes} BYE</strong> {tr("للمصنفين الأعلى.", "to the top seeds.")}
          </>
        ) : (
          "."
        )}{" "}
        {t.status !== "Completed" && tr("اضغط على أي مباراة لتحديد موعدها أو إدخال نتيجتها.", "Click any match to schedule it or enter its result.")}
      </Alert>

      <Card className="p-6">
        <BracketView tournament={t} matches={matches} onMatchClick={t.status === "In Progress" ? setSelected : null} />
      </Card>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/70 grid place-items-center p-4" onClick={() => setSelected(null)}>
          <div className="w-full max-w-sm bg-surface border border-line rounded-2xl p-7 flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
            <div className="text-sm text-muted">
              M{globalMatchNumber(selected, t.totalRounds, players)} · {roundName(selected.roundNumber, t.totalRounds)}
            </div>
            <h2 className="m-0 font-game text-2xl font-bold" dir="ltr">
              {selected.player1Name || "TBD"} vs {selected.player2Name || "TBD"}
            </h2>
            {selected.status === "Completed" ? (
              <Alert type="success">{tr("المباراة انتهت (", "Match finished (")}{selected.result}).</Alert>
            ) : !ready ? (
              <Alert type="info">{tr("المباراة تنتظر نتيجة المباريات السابقة.", "This match is waiting for the previous matches' results.")}</Alert>
            ) : (
              <>
                <Button onClick={() => navigate(`${base}/schedule`)}>{tr("تحديد الموعد", "Schedule")}</Button>
                <Button variant="accent" onClick={() => navigate(`${base}/result`)}>
                  {tr("إدخال النتيجة", "Enter result")}
                </Button>
              </>
            )}
            <Button variant="outline" onClick={() => setSelected(null)}>
              {tr("إغلاق", "Close")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
