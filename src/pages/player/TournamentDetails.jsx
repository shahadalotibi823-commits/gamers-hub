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
import { formatLabel, tr } from "../../i18n";

const ERRORS = {
  "registration-closed": tr("التسجيل مغلق لهذي البطولة.", "Registration is closed for this tournament."),
  "tournament-full": tr("البطولة امتلأت قبل ما يكتمل تسجيلك.", "The tournament filled up before your registration went through."),
  "already-registered": tr("أنت مسجّل مسبقًا في هذي البطولة.", "You're already registered in this tournament."),
  "game-not-in-profile": tr("أضف هذي اللعبة ورانكك فيها لبروفايلك أول، بعدها سجّل.", "Add this game and your rank in it to your profile first, then register."),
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
  if (t.notFound) return <Card className="p-10 text-center text-muted">{tr("البطولة غير موجودة.", "Tournament not found.")}</Card>;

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
      setError(ERRORS[err.message] || tr("صار خطأ، حاول مرة ثانية.", "Something went wrong, please try again."));
    }
    setBusy(false);
  }

  const rules = (t.description || "").split(/\n|\.\s/).map((r) => r.trim()).filter(Boolean);

  return (
    <div className="flex flex-col gap-6">
      <Link to="/tournaments" className="text-accent flex items-center gap-1 self-start">
        <Icon name="arrowRight" size={16} /> {tr("كل البطولات", "All tournaments")}
      </Link>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-game font-bold text-primary-soft tracking-wide uppercase">
            {t.gameName} · 1v1 · Single Elimination
          </span>
          {full && ["Open", "Closed"].includes(status) ? <Badge color="red">{tr("ممتلئة", "Full")}</Badge> : <StatusBadge status={status} />}
        </div>
        <h1 className="m-0 text-4xl md:text-5xl font-bold">{t.name}</h1>
      </div>

      <div className="grid lg:grid-cols-[1fr_330px] gap-6 items-start">
        <div className="flex flex-col gap-6">
          <Card className="p-5 grid grid-cols-2 md:grid-cols-4 gap-3">
            <Info label={tr("تبدأ", "Starts")} value={formatDate(t.startDate)} />
            <Info label={tr("يغلق التسجيل", "Registration closes")} value={formatDate(t.registrationDeadline, true)} />
            <Info label={tr("نظام المباريات", "Match format")} value={formatLabel(t.matchFormat) || "Single Elimination"} />
            <Info label={tr("المسجلون", "Registered")} value={`${t.registeredCount} / ${t.maxParticipants}`} highlight={full} />
          </Card>

          {rules.length > 0 && (
            <Card className="p-7">
              <h2 className="m-0 mb-4 text-xl font-bold">{tr("القوانين", "Rules")}</h2>
              <ul className="m-0 ps-5 flex flex-col gap-3 text-ink/90">
                {rules.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </Card>
          )}

          <Card className="p-7 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <h2 className="m-0 text-xl font-bold">{tr("اللاعبون المسجلون", "Registered players")}</h2>
              <span className="text-muted">{regs.length} {tr("لاعب", "Player")}</span>
            </div>
            {regs.length === 0 ? (
              <p className="m-0 text-muted">{tr("كن أول من يسجّل!", "Be the first to register!")}</p>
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
          <h2 className="m-0 text-lg font-bold">{tr("التسجيل", "Registration")}</h2>
          <div className="flex justify-between text-sm">
            <span className="text-muted">{tr("المقاعد", "Seats")}</span>
            <span className="font-game font-bold">
              {t.registeredCount} / {t.maxParticipants}
            </span>
          </div>
          <Progress value={t.registeredCount} max={t.maxParticipants} color={full ? "bg-red-500" : "bg-accent"} />

          {error && <Alert>{error}</Alert>}

          {t.bracketGenerated && (
            <Button variant="accent" to={`/tournaments/${id}/bracket`}>
              {tr("عرض البراكت", "View bracket")}
            </Button>
          )}

          {!user && status === "Open" && <Button to="/login">{tr("سجّل دخولك عشان تشارك", "Log in to take part")}</Button>}
          {user && !isPlayer && status === "Open" && <Alert type="info">{tr("التسجيل في البطولات للاعبين فقط.", "Only players can register for tournaments.")}</Alert>}

          {isPlayer && registered && (
            <>
              <div className="flex items-center justify-between">
                <Badge color="green">{tr("أنت مسجّل ✓", "You're registered ✓")}</Badge>
                <span className="text-sm text-muted">{tr("منذ", "since")} {formatDate(mine.registrationDate)}</span>
              </div>
              {canWithdraw ? (
                <>
                  <Button variant="danger-outline" disabled={busy} onClick={() => act("withdraw")}>
                    {tr("الانسحاب من البطولة", "Withdraw from tournament")}
                  </Button>
                  <span className="text-[13px] text-muted">{tr("تقدر تنسحب لين يغلق التسجيل في", "You can withdraw until registration closes on")} {formatDate(t.registrationDeadline)}.</span>
                </>
              ) : (
                <span className="text-[13px] text-muted">{tr("أُغلق التسجيل، فما يمديك تنسحب الحين.", "Registration is closed, so you can't withdraw now.")}</span>
              )}
            </>
          )}

          {isPlayer && !registered && status === "Open" && !full && (
            <Button disabled={busy} onClick={() => act("register")}>
              {busy ? tr("جاري التسجيل...", "Registering...") : tr("سجّل الآن", "Register now")}
            </Button>
          )}

          {isPlayer && !registered && (full || status !== "Open") && !["Completed", "Cancelled"].includes(status) && (
            <>
              <Alert title={full ? tr("البطولة ممتلئة.", "Tournament full.") : tr("التسجيل مغلق.", "Registration closed.")}>
                {full ? tr("اكتمل عدد المشاركين.", "The tournament has reached its maximum participants.") : tr("انتهى موعد التسجيل في هذي البطولة. تابع البطولات المفتوحة الثانية.", "The registration deadline for this tournament has passed. Check out the other open tournaments.")}
              </Alert>
              <Button variant="outline" disabled>
                {full ? tr("البطولة ممتلئة", "Tournament full") : tr("التسجيل مغلق", "Registration closed")}
              </Button>
            </>
          )}

          {status === "Cancelled" && <Alert title={tr("البطولة ملغاة.", "Tournament cancelled.")}>{t.cancelReason}</Alert>}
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
