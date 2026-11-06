// T-01 إنشاء بطولة + T-02 تعديل أو إلغاء بطولة — FR-A2 / FR-A6
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
  if (f.name.trim().length < 3) e.name = "اسم البطولة لازم يكون 3 أحرف على الأقل";
  if (!f.gameId) e.gameId = "اختر اللعبة";
  const min = Number(f.minParticipants);
  const max = Number(f.maxParticipants);
  if (!min || min < 2) e.minParticipants = "الحد الأدنى لازم يكون 2 على الأقل";
  else if (min > max) e.minParticipants = "الحد الأدنى أكبر من الحد الأقصى";
  if (max < registeredCount) e.maxParticipants = `فيه ${registeredCount} لاعب مسجّل، ما يمديك تنزل تحت هالعدد`;

  const deadline = f.registrationDeadline && new Date(f.registrationDeadline);
  const start = f.startDate && new Date(`${f.startDate}T23:59`);
  const end = f.endDate && new Date(`${f.endDate}T23:59`);
  if (!deadline) e.registrationDeadline = "حدد موعد إغلاق التسجيل";
  if (!start) e.startDate = "حدد تاريخ البداية";
  if (!end) e.endDate = "حدد تاريخ النهاية";
  if (deadline && isNew && deadline < new Date()) e.registrationDeadline = "الموعد لازم يكون في المستقبل";
  if (deadline && start && deadline >= new Date(`${f.startDate}T00:00`)) {
    e.registrationDeadline = "لازم يكون قبل تاريخ البداية";
    e.startDate = "لازم يكون بعد إغلاق التسجيل";
  }
  if (start && end && end < start) e.endDate = "تاريخ النهاية ما يكون قبل البداية";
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
  const gameName = games.find((g) => g.id === form.gameId)?.gameName || "اللعبة";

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
      setSaveError("ما قدرنا نحفظ البطولة، حاول مرة ثانية.");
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
        <div className="text-sm text-muted">البطولات / {isNew ? "بطولة جديدة" : original.name}</div>
        <div className="flex items-center gap-3 mt-1">
          <h1 className="m-0 text-4xl font-bold">{isNew ? "إنشاء بطولة" : "تعديل البطولة"}</h1>
          {!isNew && <StatusBadge status={original.status} />}
        </div>
      </div>

      {dateError && (
        <Alert title="فيه خطأ في التواريخ.">صحّح الحقول المحددة بالأحمر قبل الحفظ.</Alert>
      )}
      {saveError && <Alert>{saveError}</Alert>}
      {locked && (
        <Alert type="warning" title="ما يمديك تعدّل هذي البطولة.">التعديل والإلغاء متاحين قبل إغلاق التسجيل فقط.</Alert>
      )}

      <div className="grid xl:grid-cols-[1fr_280px] gap-6 items-start">
        <Card className="p-7 flex flex-col gap-5">
          <fieldset disabled={locked} className="contents">
            <h2 className="m-0 text-xl font-bold">معلومات البطولة</h2>
            <Field label="اسم البطولة" error={errors.name}>
              <input className={`input ${errors.name ? "error" : ""}`} value={form.name} onChange={set("name")} placeholder="بطولة الشتاء للهواة" />
            </Field>
            <div className="grid md:grid-cols-2 gap-4">
              <Field label="اللعبة" error={errors.gameId} hint={hasPlayers ? "ما تقدر تغيرها بعد ما سجّل لاعبين" : ""}>
                <select className={`input ${errors.gameId ? "error" : ""}`} value={form.gameId} onChange={set("gameId")} disabled={hasPlayers}>
                  <option value="">اختر اللعبة</option>
                  {games.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.gameName}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="نظام المباريات" hint="البطولة نظامها إقصاء مباشر (Single Elimination)">
                <select className="input" value={form.matchFormat} onChange={set("matchFormat")}>
                  {MATCH_FORMATS.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </Field>
            </div>

            <Field group label="الحد الأقصى للمشاركين" error={errors.maxParticipants} hint="لو اكتمل أقل من العدد، النظام يضيف Byes تلقائيًا.">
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
            <Field label="الحد الأدنى لبدء البطولة" error={errors.minParticipants} className="md:w-1/3">
              <input type="number" min="2" className={`input ${errors.minParticipants ? "error" : ""}`} value={form.minParticipants} onChange={set("minParticipants")} />
            </Field>

            <div className="border-t border-line pt-5">
              <h2 className="m-0 text-xl font-bold">التواريخ</h2>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              <Field label="إغلاق التسجيل" error={errors.registrationDeadline}>
                <input type="datetime-local" className={`input ${errors.registrationDeadline ? "error" : ""}`} value={form.registrationDeadline} onChange={set("registrationDeadline")} />
              </Field>
              <Field label="بداية البطولة" error={errors.startDate}>
                <input type="date" className={`input ${errors.startDate ? "error" : ""}`} value={form.startDate} onChange={set("startDate")} />
              </Field>
              <Field label="نهاية البطولة" error={errors.endDate}>
                <input type="date" className={`input ${errors.endDate ? "error" : ""}`} value={form.endDate} onChange={set("endDate")} />
              </Field>
            </div>

            <Field label="الوصف والقوانين (اختياري)" hint="كل قانون في سطر">
              <textarea className="input" rows={4} value={form.description} onChange={set("description")} placeholder={"مباريات Bo3، النهائي Bo5.\nالحضور قبل الموعد بـ 15 دقيقة."} />
            </Field>

            <div className="flex gap-3">
              <Button onClick={handleSave} disabled={busy || locked}>
                {isNew ? "نشر البطولة" : "حفظ التعديلات"}
              </Button>
              <Button variant="outline" onClick={() => navigate(-1)}>
                {isNew ? "إلغاء" : "تراجع"}
              </Button>
            </div>
          </fieldset>
        </Card>

        {/* معاينة كما يشوفها اللاعب */}
        <Card className="p-6 flex flex-col gap-3">
          <span className="text-sm text-muted">معاينة كما يشوفها اللاعب</span>
          <div className="flex justify-between items-center">
            <span className="font-game font-bold text-primary-soft uppercase text-sm">{gameName} · 1v1</span>
            <Badge color="green">مفتوح</Badge>
          </div>
          <h3 className="m-0 text-lg font-bold">{form.name || "اسم البطولة"}</h3>
          <span className="text-sm text-muted">{form.startDate ? `تبدأ ${formatDate(form.startDate)}` : "تاريخ البداية"}</span>
          <div className="flex justify-between text-sm">
            <span className="text-muted">المسجلون</span>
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
            <h3 className="m-0 text-lg font-bold text-red-400">إلغاء البطولة</h3>
            <p className="m-0 mt-1 text-sm text-muted">تتغير حالتها لملغاة ويشوف اللاعبين المسجلين سبب الإلغاء.</p>
          </div>
          <Button variant="danger-outline" onClick={() => setShowCancel(true)}>
            إلغاء البطولة
          </Button>
        </Card>
      )}

      {showCancel && (
        <div className="fixed inset-0 z-50 bg-black/70 grid place-items-center p-4" onClick={() => setShowCancel(false)}>
          <div className="w-full max-w-md bg-surface border border-line rounded-2xl p-8 flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
            <span className="h-14 w-14 grid place-items-center rounded-2xl bg-red-500/15 text-red-400">
              <Icon name="warning" size={28} />
            </span>
            <h2 className="m-0 text-2xl font-bold">متأكد تبي تلغي البطولة؟</h2>
            <p className="m-0 text-muted leading-loose">
              "{original.name}" فيها <strong className="text-ink">{registeredCount} لاعب مسجل</strong>. بيتغير وضعها إلى <Badge color="red">ملغاة</Badge>
            </p>
            <Field label="سبب الإلغاء (يظهر للاعبين)">
              <input className="input" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="مثال: تعارض مع موعد الاختبارات" />
            </Field>
            <div className="flex gap-3">
              <Button variant="danger" disabled={busy || !cancelReason.trim()} onClick={handleCancel}>
                نعم، ألغِ البطولة
              </Button>
              <Button variant="outline" onClick={() => setShowCancel(false)}>
                رجوع
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
