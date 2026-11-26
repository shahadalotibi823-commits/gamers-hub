// T-06 إدخال نتيجة المباراة وتقدّم الفائز — FR-A5.1 / FR-A5.2
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getMatches, getTournament, submitResult } from "../../services/db";
import { globalMatchNumber, nextMatchOf, roundName, winsNeeded } from "../../services/bracket";
import { Alert, Badge, Button, Card, Icon, Spinner, formatDate } from "../../components/ui";
import { formatLabel, tr } from "../../i18n";

export default function EnterResult() {
  const { id, matchId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [scores, setScores] = useState([0, 0]);
  const [walkover, setWalkover] = useState(false);
  const [walkoverWinner, setWalkoverWinner] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([getTournament(id), getMatches(id)]).then(([t, matches]) => {
      setData({ t, matches, match: matches.find((m) => m.id === matchId) });
    });
  }, [id, matchId]);

  if (!data) return <Spinner />;
  const { t, matches, match: m } = data;
  if (!m) return <Card className="p-10 text-center text-muted">{tr("المباراة غير موجودة.", "Match not found.")}</Card>;

  const done = m.status === "Completed";
  const playersReady = m.player1Id && m.player2Id;
  const [s1, s2] = scores;
  const winnerIndex = walkover ? walkoverWinner : s1 > s2 ? 0 : s2 > s1 ? 1 : null;
  const winnerId = winnerIndex === 0 ? m.player1Id : winnerIndex === 1 ? m.player2Id : null;
  const winnerName = winnerIndex === 0 ? m.player1Name : winnerIndex === 1 ? m.player2Name : null;

  // وش يصير بعد النتيجة (للتوضيح قبل الاعتماد)
  const next = nextMatchOf(m, t.totalRounds);
  const nextMatch = next && matches.find((x) => x.id === next.id);
  const otherSlot = next?.slot === "player1" ? "player2" : "player1";
  const opponentNext = nextMatch?.[`${otherSlot}Name`];
  const players = t.bracketPlayers || t.registeredCount;
  const need = winsNeeded(t.matchFormat, !next); // كم فوز يحتاج الفائز في هذي المباراة

  function change(i, delta) {
    const copy = [...scores];
    copy[i] = Math.max(0, Math.min(9, copy[i] + delta));
    setScores(copy);
    setError(""); // نمسح رسالة الخطأ أول ما تتغير النتيجة
  }

  async function confirm() {
    setError("");
    if (winnerIndex === null) {
      setError(walkover ? tr("اختر اللاعب الفائز بالانسحاب.", "Select the player who wins by walkover.") : tr("النتيجة متعادلة. نظام الإقصاء يحتاج فائز.", "The score is tied. Elimination needs a winner."));
      return;
    }
    // النتيجة لازم تناسب نظام المباراة: في Bo3 الفائز يوصل 2 والخاسر أقل (2-0 أو 2-1)
    if (!walkover && need && (Math.max(s1, s2) !== need || Math.min(s1, s2) >= need)) {
      setError(tr(`النتيجة ما تناسب نظام المباراة. الفائز لازم يوصل ${need} بالضبط، والخاسر أقل من ${need}.`, `The score doesn't fit the match format. The winner must reach exactly ${need}, and the loser must have less than ${need}.`));
      return;
    }
    setBusy(true);
    try {
      await submitResult(t, m, winnerId, walkover ? "W/O" : `${s1}-${s2}`);
      navigate(`/admin/tournaments/${id}/bracket`);
    } catch (e) {
      setError(
        e?.message === "match-not-open"
          ? tr("هذي المباراة انعتمدت نتيجتها من قبل أو ما هي جاهزة. ارجع للبراكت وحدّث الصفحة.", "This match was already confirmed or isn't ready. Go back to the bracket and refresh.")
          : tr("ما قدرنا نحفظ النتيجة، حاول مرة ثانية.", "Couldn't save the result, please try again."),
      );
      setBusy(false);
    }
  }

  const panel = (i) => {
    const name = i === 0 ? m.player1Name : m.player2Name;
    const isWinner = winnerIndex === i;
    return (
      <div
        onClick={walkover ? () => { setWalkoverWinner(i); setError(""); } : undefined}
        className={`flex-1 rounded-2xl border p-6 flex flex-col items-center gap-4 ${isWinner ? "border-primary bg-primary/10" : "border-line bg-bg"} ${walkover ? "cursor-pointer" : ""}`}
      >
        {isWinner ? <Badge>{tr("الفائز", "Winner")}</Badge> : <span className="text-muted h-7">–</span>}
        <span className={`font-game font-bold text-2xl ${isWinner ? "" : "text-muted"}`}>{name}</span>
        {!walkover && (
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => change(i, -1)} className="h-11 w-11 rounded-xl border border-line bg-surface grid place-items-center cursor-pointer" aria-label={tr("ناقص", "Minus")}>
              <Icon name="minus" />
            </button>
            <span className="h-16 w-20 rounded-xl border border-line bg-surface grid place-items-center font-game font-bold text-4xl">{scores[i]}</span>
            <button type="button" onClick={() => change(i, 1)} className="h-11 w-11 rounded-xl border border-line bg-surface grid place-items-center cursor-pointer" aria-label={tr("زائد", "Plus")}>
              <Icon name="plus" />
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-3xl flex flex-col gap-6">
      <div>
        <Link to={`/admin/tournaments/${id}/bracket`} className="text-accent text-sm flex items-center gap-1">
          <Icon name="arrowRight" size={14} /> {tr("رجوع للبراكت", "Back to bracket")}
        </Link>
        <h1 className="m-0 mt-2 text-4xl font-bold">{tr("إدخال نتيجة المباراة", "Enter Match Result")}</h1>
      </div>

      <Card className="p-7 flex flex-col gap-6">
        <div className="flex justify-between items-center gap-3">
          <span className="text-sm text-muted">
            {t.name} · {roundName(m.roundNumber, t.totalRounds)} · M{globalMatchNumber(m, t.totalRounds, players)}
            {t.matchFormat && ` · ${formatLabel(t.matchFormat)}`}
          </span>
          {m.matchDate && <Badge color="blue">{formatDate(m.matchDate, true)}</Badge>}
        </div>

        {done ? (
          <Alert type="success">{tr("النتيجة معتمدة مسبقًا (", "Result already confirmed (")}{m.result}).</Alert>
        ) : !playersReady ? (
          <Alert type="info">{tr("المباراة تنتظر نتيجة المباريات السابقة.", "This match is waiting for the previous matches' results.")}</Alert>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row items-stretch gap-4">
              {panel(0)}
              <span className="self-center font-game font-bold text-2xl text-muted">:</span>
              {panel(1)}
            </div>

            {need && !walkover && (
              <p className="m-0 -mt-2 text-sm text-muted">
                {need === 1
                  ? tr("الفائز يحتاج فوز واحد (1-0).", "The winner needs 1 win (1-0).")
                  : tr(`الفائز يحتاج ${need} انتصارات، مثل ${need}-0 أو ${need}-${need - 1}.`, `The winner needs ${need} wins, e.g. ${need}-0 or ${need}-${need - 1}.`)}
              </p>
            )}

            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={walkover} onChange={(e) => { setWalkover(e.target.checked); setError(""); }} />
              {tr("انسحاب أحد اللاعبين (Walkover)", "A player withdrew (Walkover)")}
              {walkover && <span className="text-sm text-muted">{tr("— اضغط على اللاعب الفائز", "— click the winning player")}</span>}
            </label>

            {error && <Alert>{error}</Alert>}

            {winnerName && (
              <Alert type="info">
                {next ? (
                  <>
                    <strong>{winnerName}</strong> {tr("بيتأهل تلقائيًا إلى", "advances automatically to the")} {roundName(m.roundNumber + 1, t.totalRounds)}
                    {nextMatch && ` (M${globalMatchNumber(nextMatch, t.totalRounds, players)})`}
                    {opponentNext ? <> {tr("ضد", "vs")} <strong>{opponentNext}</strong></> : ""}{tr("، والنتيجة تنضاف لبروفايل اللاعبين.", ", and the result is added to both players' profiles.")}
                  </>
                ) : (
                  <>
                    <strong>{winnerName}</strong> {tr("بطل البطولة 🏆 وتنتهي البطولة بعد الاعتماد.", "is the champion 🏆 and the tournament ends once confirmed.")}
                  </>
                )}
              </Alert>
            )}

            <div className="flex gap-3">
              <Button onClick={confirm} disabled={busy}>
                {tr("اعتماد النتيجة", "Confirm result")}
              </Button>
              <Button variant="outline" to={`/admin/tournaments/${id}/bracket`}>
                {tr("إلغاء", "Cancel")}
              </Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
