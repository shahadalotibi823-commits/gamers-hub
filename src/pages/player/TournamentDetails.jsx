// P-05 تفاصيل البطولة مع التسجيل والانسحاب — FR-P5 / FR-P8
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  effectiveStatus,
  getGames,
  getMyRegistration,
  getPlayer,
  getRegistrations,
  getTournament,
  registerForTournament,
  withdrawFromTournament,
} from "../../services/db";
import { Alert, Avatar, Badge, Button, Card, Icon, Progress, Spinner, StatusBadge, formatDate } from "../../components/ui";

const ERRORS = {
  "registration-closed": "التسجيل مغلق لهذي البطولة.",
  "tournament-full": "البطولة امتلأت قبل ما يكتمل تسجيلك.",
  "already-registered": "أنت مسجّل مسبقًا في هذي البطولة.",
  "game-not-in-profile": "أضف هذي اللعبة ورانكك فيها لبروفايلك أول، بعدها سجّل.",
};

export default function TournamentDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [t, setT] = useState(null);
  const [regs, setRegs] = useState([]);
  const [mine, setMine] = useState(null);
  const [player, setPlayer] = useState(null);
  const [games, setGames] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isPlayer = user?.role === "Player";

  const uid = user?.uid;
  const [version, setVersion] = useState(0); // نزيده بعد التسجيل/الانسحاب عشان نعيد التحميل

  useEffect(() => {
    Promise.all([
      getTournament(id),
      getRegistrations(id),
      getGames(),
      isPlayer ? getMyRegistration(id, uid) : null,
      isPlayer ? getPlayer(uid) : null,
    ]).then(([tournament, registrations, g, reg, p]) => {
      setT(tournament || { notFound: true });
      setRegs(registrations);
      setGames(g);
      setMine(reg);
      setPlayer(p);
    });
  }, [id, isPlayer, uid, version]);

  if (!t) return <Spinner />;
  if (t.notFound) return <Card className="p-10 text-center text-muted">البطولة غير موجودة.</Card>;

  const status = effectiveStatus(t);
  const full = t.registeredCount >= t.maxParticipants;
  const registered = mine?.status === "Registered";
  const canWithdraw = registered && status === "Open";

  async function act(action) {
    setError("");
    setBusy(true);
    try {
      if (action === "register") await registerForTournament(id, { ...player, id: user.uid }, games);
      else await withdrawFromTournament(id, user.uid);
      setVersion((v) => v + 1);
    } catch (err) {
      setError(ERRORS[err.message] || "صار خطأ، حاول مرة ثانية.");
    }
    setBusy(false);
  }

  const rules = (t.description || "").split(/\n|\.\s/).map((r) => r.trim()).filter(Boolean);

  return (
    <div className="flex flex-col gap-6">
      <Link to="/tournaments" className="text-accent flex items-center gap-1 self-start">
        <Icon name="arrowRight" size={16} /> كل البطولات
      </Link>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-game font-bold text-primary-soft tracking-wide uppercase">
            {t.gameName} · 1v1 · Single Elimination
          </span>
          {full && ["Open", "Closed"].includes(status) ? <Badge color="red">ممتلئة</Badge> : <StatusBadge status={status} />}
        </div>
        <h1 className="m-0 text-4xl md:text-5xl font-bold">{t.name}</h1>
      </div>

      <div className="grid lg:grid-cols-[1fr_330px] gap-6 items-start">
        <div className="flex flex-col gap-6">
          <Card className="p-5 grid grid-cols-2 md:grid-cols-4 gap-3">
            <Info label="تبدأ" value={formatDate(t.startDate)} />
            <Info label="يغلق التسجيل" value={formatDate(t.registrationDeadline, true)} />
            <Info label="نظام المباريات" value={t.matchFormat || "Single Elimination"} />
            <Info label="المسجلون" value={`${t.registeredCount} / ${t.maxParticipants}`} highlight={full} />
          </Card>

          {rules.length > 0 && (
            <Card className="p-7">
              <h2 className="m-0 mb-4 text-xl font-bold">القوانين</h2>
              <ul className="m-0 pr-5 flex flex-col gap-3 text-ink/90">
                {rules.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </Card>
          )}

          <Card className="p-7 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <h2 className="m-0 text-xl font-bold">اللاعبون المسجلون</h2>
              <span className="text-muted">{regs.length} لاعب</span>
            </div>
            {regs.length === 0 ? (
              <p className="m-0 text-muted">كن أول من يسجّل!</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {regs.map((r) => (
                  <Link key={r.id} to={`/players/${r.playerId}`} className="flex items-center gap-2 rounded-full border border-line bg-bg pe-3 ps-1 py-1">
                    <Avatar name={r.gamerTag} size={28} className="rounded-full" />
                    <span className="font-game font-semibold">{r.gamerTag}</span>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* لوحة التسجيل */}
        <Card className={`p-6 flex flex-col gap-4 ${!registered && ["Open", "Closed"].includes(status) && (full || status === "Closed") ? "border-red-500/40" : ""}`}>
          <h2 className="m-0 text-lg font-bold">التسجيل</h2>
          <div className="flex justify-between text-sm">
            <span className="text-muted">المقاعد</span>
            <span className="font-game font-bold">
              {t.registeredCount} / {t.maxParticipants}
            </span>
          </div>
          <Progress value={t.registeredCount} max={t.maxParticipants} color={full ? "bg-red-500" : "bg-accent"} />

          {error && <Alert>{error}</Alert>}

          {t.bracketGenerated && (
            <Button variant="accent" to={`/tournaments/${id}/bracket`}>
              عرض البراكت
            </Button>
          )}

          {!user && status === "Open" && <Button to="/login">سجّل دخولك عشان تشارك</Button>}
          {user && !isPlayer && status === "Open" && <Alert type="info">التسجيل في البطولات للاعبين فقط.</Alert>}

          {isPlayer && registered && (
            <>
              <div className="flex items-center justify-between">
                <Badge color="green">أنت مسجّل ✓</Badge>
                <span className="text-sm text-muted">منذ {formatDate(mine.registrationDate)}</span>
              </div>
              {canWithdraw ? (
                <>
                  <Button variant="danger-outline" disabled={busy} onClick={() => act("withdraw")}>
                    الانسحاب من البطولة
                  </Button>
                  <span className="text-[13px] text-muted">تقدر تنسحب لين يغلق التسجيل في {formatDate(t.registrationDeadline)}.</span>
                </>
              ) : (
                <span className="text-[13px] text-muted">أُغلق التسجيل، فما يمديك تنسحب الحين.</span>
              )}
            </>
          )}

          {isPlayer && !registered && status === "Open" && !full && (
            <Button disabled={busy} onClick={() => act("register")}>
              {busy ? "جاري التسجيل..." : "سجّل الآن"}
            </Button>
          )}

          {isPlayer && !registered && (full || status !== "Open") && !["Completed", "Cancelled"].includes(status) && (
            <>
              <Alert title={full ? "البطولة ممتلئة." : "التسجيل مغلق."}>
                {full ? "اكتمل عدد المشاركين." : "انتهى موعد التسجيل في هذي البطولة. تابع البطولات المفتوحة الثانية."}
              </Alert>
              <Button variant="outline" disabled>
                {full ? "البطولة ممتلئة" : "التسجيل مغلق"}
              </Button>
            </>
          )}

          {status === "Cancelled" && <Alert title="البطولة ملغاة.">{t.cancelReason}</Alert>}
        </Card>
      </div>
    </div>
  );
}

function Info({ label, value, highlight }) {
  return (
    <div className="rounded-xl bg-bg px-4 py-3">
      <div className="text-sm text-muted">{label}</div>
      <div className={`mt-1 font-bold ${highlight ? "text-red-400" : ""}`}>
        <bdi>{value}</bdi>
      </div>
    </div>
  );
}
