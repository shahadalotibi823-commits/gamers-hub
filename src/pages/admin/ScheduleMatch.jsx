// T-05 تحديد تاريخ ووقت المباراة — FR-A4.3
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getMatches, getTournament, scheduleMatch } from "../../services/db";
import { globalMatchNumber, roundName } from "../../services/bracket";
import { Alert, Avatar, Badge, Button, Card, Field, Icon, Spinner, formatDate, formatTime, toDate } from "../../components/ui";

const SUGGESTED = ["20:00", "21:00", "21:45", "22:30"];
const pad = (n) => String(n).padStart(2, "0");

export default function ScheduleMatch() {
  const { id, matchId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("21:00");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([getTournament(id), getMatches(id)]).then(([t, matches]) => {
      const match = matches.find((m) => m.id === matchId);
      setData({ t, matches, match });
      const d = match?.matchDate ? toDate(match.matchDate) : toDate(t.startDate);
      setDate(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
      if (match?.matchDate) setTime(`${pad(d.getHours())}:${pad(d.getMinutes())}`);
    });
  }, [id, matchId]);

  if (!data) return <Spinner />;
  const { t, matches, match: m } = data;
  if (!m) return <Card className="p-10 text-center text-muted">المباراة غير موجودة.</Card>;

  // مباريات نفس اليوم عشان نتجنب التعارض
  const sameDay = matches.filter((x) => x.id !== m.id && x.matchDate && toDate(x.matchDate).toDateString() === new Date(`${date}T00:00`).toDateString());
  const takenTimes = sameDay.map((x) => formatTime(x.matchDate));
  const chosen = date && time ? new Date(`${date}T${time}`) : null;
  const conflict = chosen && sameDay.some((x) => Math.abs(toDate(x.matchDate) - chosen) < 30 * 60000);

  async function save() {
    setError("");
    if (!chosen || isNaN(chosen)) return setError("حدد التاريخ والوقت.");
    if (chosen < new Date()) return setError("الموعد لازم يكون في المستقبل.");
    if (chosen < new Date(toDate(t.startDate).toDateString())) return setError(`الموعد قبل بداية البطولة (${formatDate(t.startDate)}).`);
    setBusy(true);
    await scheduleMatch(id, m.id, chosen);
    navigate(`/admin/tournaments/${id}/bracket`);
  }

  const players = t.bracketPlayers || t.registeredCount;

  return (
    <div className="max-w-3xl flex flex-col gap-6">
      <div>
        <Link to={`/admin/tournaments/${id}/bracket`} className="text-accent text-sm flex items-center gap-1">
          <Icon name="arrowRight" size={14} /> رجوع للبراكت
        </Link>
        <h1 className="m-0 mt-2 text-4xl font-bold">تحديد موعد المباراة</h1>
      </div>

      <Card className="p-6 flex flex-col gap-5">
        <div className="flex justify-between items-center gap-3">
          <span className="text-sm text-muted">
            {t.name} · {roundName(m.roundNumber, t.totalRounds)} · M{globalMatchNumber(m, t.totalRounds, players)}
          </span>
          {m.matchDate ? <Badge color="blue">{formatDate(m.matchDate, true)}</Badge> : <Badge color="amber">بدون موعد</Badge>}
        </div>
        <div className="flex items-center justify-center gap-8">
          <PlayerBadge name={m.player1Name} />
          <span className="font-game font-bold text-2xl text-muted">VS</span>
          <PlayerBadge name={m.player2Name} />
        </div>
      </Card>

      <Card className="p-7 flex flex-col gap-5">
        {error && <Alert>{error}</Alert>}
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="التاريخ">
            <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="الوقت">
            <input type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} />
          </Field>
        </div>
        <Field group label="أوقات مقترحة" hint={takenTimes.length ? `مباريات اليوم نفسه: ${takenTimes.join("، ")}` : "ما فيه مباريات ثانية في هذا اليوم"}>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED.map((s) => (
              <button key={s} type="button" onClick={() => setTime(s)} className={`h-11 px-4 rounded-xl border font-game font-bold cursor-pointer ${time === s ? "border-primary bg-primary/20" : "border-line bg-bg"}`}>
                {formatTime(new Date(`2000-01-01T${s}`))}
              </button>
            ))}
          </div>
        </Field>
        {conflict && <Alert type="warning">فيه مباراة ثانية قريبة من هذا الوقت (أقل من 30 دقيقة).</Alert>}
        <div className="flex gap-3">
          <Button onClick={save} disabled={busy}>
            حفظ الموعد
          </Button>
          <Button variant="outline" to={`/admin/tournaments/${id}/bracket`}>
            إلغاء
          </Button>
        </div>
      </Card>
    </div>
  );
}

function PlayerBadge({ name }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <Avatar name={name || "?"} size={64} />
      <span className="font-game font-bold text-lg">{name || "TBD"}</span>
    </div>
  );
}
