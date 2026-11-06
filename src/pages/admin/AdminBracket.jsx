// T-04 البراكت بعد التوليد التلقائي (مع الـ Byes) — FR-A4.1 / FR-A4.2
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getMatches, getTournament } from "../../services/db";
import { bracketSize, globalMatchNumber, roundName } from "../../services/bracket";
import BracketView from "../../components/BracketView";
import { Alert, Button, Card, Spinner, StatusBadge } from "../../components/ui";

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
        <p className="m-0 text-muted">ما تولد البراكت للحين. لازم يتسكر التسجيل أول.</p>
        <Button to={`/admin/tournaments/${id}`}>متابعة التسجيلات</Button>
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
          <div className="text-sm text-muted">البطولات / {t.name}</div>
          <div className="flex items-center gap-3 mt-1">
            <h1 className="m-0 text-4xl font-bold">البراكت</h1>
            <StatusBadge status={t.status} />
          </div>
        </div>
        <div className="flex flex-wrap gap-5 text-sm text-muted">
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded bg-primary" /> متأهل
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded border border-dashed border-muted" /> BYE · تأهل تلقائي
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded border border-accent" /> المباراة القادمة
          </span>
        </div>
      </div>

      <Alert type="info">
        اكتمل <strong>{players}</strong> من <strong>{bracketSize(players)}</strong> لاعبين
        {byes > 0 ? (
          <>
            ، فأضاف النظام <strong>{byes} BYE</strong> للمصنفين الأعلى.
          </>
        ) : (
          "."
        )}{" "}
        {t.status !== "Completed" && "اضغط على أي مباراة لتحديد موعدها أو إدخال نتيجتها."}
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
              <Alert type="success">المباراة انتهت ({selected.result}).</Alert>
            ) : !ready ? (
              <Alert type="info">المباراة تنتظر نتيجة المباريات السابقة.</Alert>
            ) : (
              <>
                <Button onClick={() => navigate(`${base}/schedule`)}>تحديد الموعد</Button>
                <Button variant="accent" onClick={() => navigate(`${base}/result`)}>
                  إدخال النتيجة
                </Button>
              </>
            )}
            <Button variant="outline" onClick={() => setSelected(null)}>
              إغلاق
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
