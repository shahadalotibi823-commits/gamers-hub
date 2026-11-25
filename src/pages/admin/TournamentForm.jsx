// T-01 إنشاء بطولة + T-02 تعديل أو إلغاء بطولة — FR-A2 / FR-A6
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { formatLabel, isEn, tr } from "../../i18n";
import { useAuth } from "../../context/AuthContext";
import { cancelTournament, createTournament, getGames, getTournament, updateTournament } from "../../services/db";
import { Alert, Badge, Button, Card, Field, Icon, Progress, Spinner, StatusBadge, formatDate, toDate } from "../../components/ui";

const SIZES = [4, 8, 16, 32, 64];
const MATCH_FORMATS = ["Bo1", "Bo3", "Bo3 · النهائي Bo5", "Bo5"];

const EMPTY = {
  name: "",
  gameId: "",
  matchFormat: "Bo3 · النهائي Bo5",
  maxParticipants: 16,
  minParticipants: 4,
  registrationDeadline: "",
  startDate: "",
  endDate: "",
  description: "",
};

// Timestamp ← نص يفهمه حقل التاريخ
const pad = (n) => String(n).padStart(2, "0");
const toInputDate = (v) => {
  const d = toDate(v);
  return d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : "";
};
const toInputDateTime = (v) => {
  const d = toDate(v);
  return d ? `${toInputDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}` : "";
};

// التحقق من المدخلات (NFR1)
function validate(f, { isNew, registeredCount }) {
  const e = {};
  if (f.name.trim().length < 3) e.name = tr("اسم البطولة لازم يكون 3 أحرف على الأقل", "Tournament name must be at least 3 characters");
  if (!f.gameId) e.gameId = tr("اختر اللعبة", "Select game");
  const min = Number(f.minParticipants);
  const max = Number(f.maxParticipants);
  if (!min || min < 2) e.minParticipants = tr("الحد الأدنى لازم يكون 2 على الأقل", "Minimum must be at least 2");
  else if (min > max) e.minParticipants = tr("الحد الأدنى أكبر من الحد الأقصى", "Minimum is greater than maximum");
  if (max < registeredCount) e.maxParticipants = tr(`فيه ${registeredCount} لاعب مسجّل، ما يمديك تنزل تحت هالعدد`, `${registeredCount} players are registered; you can't go below that`);

  const deadline = f.registrationDeadline && new Date(f.registrationDeadline);
  const start = f.startDate && new Date(`${f.startDate}T23:59`);
  const end = f.endDate && new Date(`${f.endDate}T23:59`);
  if (!deadline) e.registrationDeadline = tr("حدد موعد إغلاق التسجيل", "Set the registration deadline");
  if (!start) e.startDate = tr("حدد تاريخ البداية", "Set the start date");
  if (!end) e.endDate = tr("حدد تاريخ النهاية", "Set the end date");
  if (deadline && isNew && deadline < new Date()) e.registrationDeadline = tr("الموعد لازم يكون في المستقبل", "The date must be in the future");
  if (deadline && start && deadline >= new Date(`${f.startDate}T00:00`)) {
    e.registrationDeadline = tr("لازم يكون قبل تاريخ البداية", "Must be before the start date");
    e.startDate = tr("لازم يكون بعد إغلاق التسجيل", "Must be after registration closes");
  }
  if (start && end && end < start) e.endDate = tr("تاريخ النهاية ما يكون قبل البداية", "End date can't be before the start date");
  return e;
}

export default function TournamentForm() {
  const { id } = useParams(); // موجود في صفحة التعديل فقط
  const isNew = !id;
  const { user } = useAuth();
  const navigate = useNavigate();
  const [games, setGames] = useState([]);
  const [original, setOriginal] = useState(null);
  const [form, setForm] = useState(isNew ? EMPTY : null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [showCancel, setShowCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  useEffect(() => {
    getGames().then(setGames);
    if (!isNew) {
      getTournament(id).then((t) => {
        setOriginal(t);
        setForm({
          name: t.name,
          gameId: t.gameId,
          matchFormat: t.matchFormat || "",
          maxParticipants: t.maxParticipants,
          minParticipants: t.minParticipants,
          registrationDeadline: toInputDateTime(t.registrationDeadline),
          startDate: toInputDate(t.startDate),
          endDate: toInputDate(t.endDate),
          description: t.description || "",
        });
      });
    }
  }, [id, isNew]);

  if (!form || (!isNew && !original)) return <Spinner />;

  const registeredCount = original?.registeredCount || 0;
  const locked = !isNew && original.status !== "Open"; // التعديل قبل إغلاق التسجيل فقط
  const hasPlayers = registeredCount > 0;
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const gameName = games.find((g) => g.id === form.gameId)?.gameName || tr("اللعبة", "Game");

  async function handleSave() {
    setSaveError("");
    const found = validate(form, { isNew, registeredCount });
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      if (isNew) {
        const newId = await createTournament(form, games, user.uid);
        navigate(`/admin/tournaments/${newId}`);
      } else {
        await updateTournament(id, form, games);
        navigate(`/admin/tournaments/${id}`);
      }
    } catch {
      setSaveError(tr("ما قدرنا نحفظ البطولة، حاول مرة ثانية.", "Couldn't save the tournament, please try again."));
      setBusy(false);
    }
  }

  async function handleCancel() {
    if (!cancelReason.trim()) return;
    setBusy(true);
    await cancelTournament(id, cancelReason);
    navigate("/admin/tournaments");
  }

  const dateError = errors.registrationDeadline || errors.startDate || errors.endDate;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="text-sm text-muted">{tr("البطولات /", "Tournaments /")} {isNew ? tr("بطولة جديدة", "New tournament") : original.name}</div>
        <div className="flex items-center gap-3 mt-1">
          <h1 className="m-0 text-4xl font-bold">{isNew ? tr("إنشاء بطولة", "Create tournament") : tr("تعديل البطولة", "Edit Tournament")}</h1>
          {!isNew && <StatusBadge status={original.status} />}
        </div>
      </div>

      {dateError && (
        <Alert title={tr("فيه خطأ في التواريخ.", "There's an error in the dates.")}>{tr("صحّح الحقول المحددة بالأحمر قبل الحفظ.", "Fix the fields marked in red before saving.")}</Alert>
      )}
      {saveError && <Alert>{saveError}</Alert>}
      {locked && (
        <Alert type="warning" title={tr("ما يمديك تعدّل هذي البطولة.", "This tournament can't be edited.")}>{tr("التعديل والإلغاء متاحين قبل إغلاق التسجيل فقط.", "Editing and cancelling are only available before registration closes.")}</Alert>
      )}

      <div className="grid xl:grid-cols-[1fr_280px] gap-6 items-start">
        <Card className="p-7 flex flex-col gap-5">
          <fieldset disabled={locked} className="contents">
            <h2 className="m-0 text-xl font-bold">{tr("معلومات البطولة", "Tournament info")}</h2>
            <Field label={tr("اسم البطولة", "Tournament name")} error={errors.name}>
              <input className={`input ${errors.name ? "error" : ""}`} value={form.name} onChange={set("name")} placeholder={tr("بطولة الشتاء للهواة", "Winter Amateur Cup")} />
            </Field>
            <div className="grid md:grid-cols-2 gap-4">
              <Field label={tr("اللعبة", "Game")} error={errors.gameId} hint={hasPlayers ? tr("ما تقدر تغيرها بعد ما سجّل لاعبين", "Can't be changed after players register") : ""}>
                <select className={`input ${errors.gameId ? "error" : ""}`} value={form.gameId} onChange={set("gameId")} disabled={hasPlayers}>
                  <option value="">{tr("اختر اللعبة", "Select game")}</option>
                  {games.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.gameName}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={tr("نظام المباريات", "Match format")} hint={tr("البطولة نظامها إقصاء مباشر (Single Elimination)", "Tournament format is Single Elimination")}>
                <select className="input" value={form.matchFormat} onChange={set("matchFormat")}>
                  {MATCH_FORMATS.map((f) => (
                    <option key={f} value={f}>
                      {formatLabel(f)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field group label={tr("الحد الأقصى للمشاركين", "Maximum participants")} error={errors.maxParticipants} hint={tr("لو اكتمل أقل من العدد، النظام يضيف Byes تلقائيًا.", "If fewer players sign up, the system adds Byes automatically.")}>
              <div className="flex flex-wrap gap-2">
                {SIZES.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setForm({ ...form, maxParticipants: n })}
                    className={`h-12 w-16 rounded-xl border font-game font-bold text-lg cursor-pointer ${Number(form.maxParticipants) === n ? "border-primary bg-primary/20" : "border-line"}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </Field>
            <Field label={tr("الحد الأدنى لبدء البطولة", "Minimum to start the tournament")} error={errors.minParticipants} className="md:w-1/3">
              <input type="number" min="2" className={`input ${errors.minParticipants ? "error" : ""}`} value={form.minParticipants} onChange={set("minParticipants")} />
            </Field>

            <div className="border-t border-line pt-5">
              <h2 className="m-0 text-xl font-bold">{tr("التواريخ", "Dates")}</h2>
            </div>
            {/* خانة إغلاق التسجيل أعرض لأنها تاريخ ووقت */}
            <div className="grid md:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1fr] gap-4">
              <Field label={tr("إغلاق التسجيل", "Registration closes")} error={errors.registrationDeadline} className="md:col-span-2 xl:col-span-1">
                <input type="datetime-local" className={`input ${errors.registrationDeadline ? "error" : ""}`} value={form.registrationDeadline} onChange={set("registrationDeadline")} />
              </Field>
              <Field label={tr("بداية البطولة", "Tournament start")} error={errors.startDate}>
                <input type="date" className={`input ${errors.startDate ? "error" : ""}`} value={form.startDate} onChange={set("startDate")} />
              </Field>
              <Field label={tr("نهاية البطولة", "Tournament end")} error={errors.endDate}>
                <input type="date" className={`input ${errors.endDate ? "error" : ""}`} value={form.endDate} onChange={set("endDate")} />
              </Field>
            </div>

            <Field label={tr("الوصف والقوانين (اختياري)", "Description & rules (optional)")} hint={tr("كل قانون في سطر", "One rule per line")}>
              <textarea className="input" rows={4} value={form.description} onChange={set("description")} placeholder={tr("مباريات Bo3، النهائي Bo5.\nالحضور قبل الموعد بـ 15 دقيقة.", "Bo3 matches, Bo5 final.\nBe there 15 minutes before your match.")} />
            </Field>

            <div className="flex gap-3">
              <Button onClick={handleSave} disabled={busy || locked}>
                {isNew ? tr("نشر البطولة", "Publish tournament") : tr("حفظ التعديلات", "Save changes")}
              </Button>
              <Button variant="outline" onClick={() => navigate(-1)}>
                {isNew ? tr("إلغاء", "Cancel") : tr("تراجع", "Back")}
              </Button>
            </div>
          </fieldset>
        </Card>

        {/* معاينة كما يشوفها اللاعب */}
        <Card className="p-6 flex flex-col gap-3">
          <span className="text-sm text-muted">{tr("معاينة كما يشوفها اللاعب", "Preview as players see it")}</span>
          <div className="flex justify-between items-center">
            <span className="font-game font-bold text-primary-soft uppercase text-sm">{gameName} · 1v1</span>
            <Badge color="green">{tr("مفتوح", "Open")}</Badge>
          </div>
          <h3 className="m-0 text-lg font-bold">{form.name || tr("اسم البطولة", "Tournament name")}</h3>
          <span className="text-sm text-muted">{form.startDate ? tr(`تبدأ ${formatDate(form.startDate)}`, `Starts ${formatDate(form.startDate)}`) : tr("تاريخ البداية", "Start date")}</span>
          <div className="flex justify-between text-sm">
            <span className="text-muted">{tr("المسجلون", "Registered")}</span>
            <span className="font-game font-bold" dir="ltr">
              {registeredCount} / {form.maxParticipants}
            </span>
          </div>
          <Progress value={registeredCount} max={form.maxParticipants} />
        </Card>
      </div>

      {/* إلغاء البطولة */}
      {!isNew && !locked && (
        <Card className="p-6 border-red-500/40 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="m-0 text-lg font-bold text-red-400">{tr("إلغاء البطولة", "Cancel tournament")}</h3>
            <p className="m-0 mt-1 text-sm text-muted">{tr("تتغير حالتها لملغاة ويشوف اللاعبين المسجلين سبب الإلغاء.", "Its status changes to Cancelled and registered players see the reason.")}</p>
          </div>
          <Button variant="danger-outline" onClick={() => setShowCancel(true)}>
            {tr("إلغاء البطولة", "Cancel tournament")}
          </Button>
        </Card>
      )}

      {showCancel && (
        <div className="fixed inset-0 z-50 bg-black/70 grid place-items-center p-4" onClick={() => setShowCancel(false)}>
          <div className="w-full max-w-md bg-surface border border-line rounded-2xl p-8 flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
            <span className="h-14 w-14 grid place-items-center rounded-2xl bg-red-500/15 text-red-400">
              <Icon name="warning" size={28} />
            </span>
            <h2 className="m-0 text-2xl font-bold">{tr("متأكد تبي تلغي البطولة؟", "Are you sure you want to cancel this tournament?")}</h2>
            <p className="m-0 text-muted leading-loose">
              {isEn ? `"${original.name}" has ` : `"${original.name}" فيها `}
              <strong className="text-ink">
                {registeredCount} {tr(tr("لاعب مسجل", "players registered"), "players registered")}
              </strong>
              {tr(". بيتغير وضعها إلى ", ". Its status will change to ")}
              <Badge color="red">{tr(tr("ملغاة", "Cancelled"), "Cancelled")}</Badge>
            </p>
            <Field label={tr("سبب الإلغاء (يظهر للاعبين)", "Cancellation reason (shown to players)")}>
              <input className="input" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder={tr("مثال: تعارض مع موعد الاختبارات", "e.g. Clashes with exam dates")} />
            </Field>
            <div className="flex gap-3">
              <Button variant="danger" disabled={busy || !cancelReason.trim()} onClick={handleCancel}>
                {tr("نعم، ألغِ البطولة", "Yes, cancel the tournament")}
              </Button>
              <Button variant="outline" onClick={() => setShowCancel(false)}>
                {tr("رجوع", "Back")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
