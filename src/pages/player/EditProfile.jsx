// P-01 تعديل البروفايل — FR-P2.1 / FR-P2.3 / FR-P3 / FR-P4
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getContact, getGames, getPlayer, savePlayerProfile } from "../../services/db";
import { Alert, Avatar, Badge, Button, Card, Field, Icon, Spinner } from "../../components/ui";

const CITIES = ["الرياض", "جدة", "مكة", "المدينة", "الدمام", "الخبر", "الطائف", "أبها", "تبوك", "القصيم", "حائل", "جازان", "نجران", "الأحساء", "أخرى"];
const MAX_GAMES = 5;

function validate(p, c) {
  const e = {};
  if (p.age && (p.age < 10 || p.age > 60)) e.age = "العمر لازم يكون بين 10 و 60";
  if (p.bio.length > 200) e.bio = "النبذة أطول من 200 حرف";
  if (p.highlightsUrl && !/^https?:\/\/\S+\.\S+/.test(p.highlightsUrl)) e.highlightsUrl = "الرابط لازم يبدأ بـ https://";
  if (c.email && !/^\S+@\S+\.\S+$/.test(c.email)) e.email = "البريد غير صحيح";
  if (p.games.some((g) => !g.gameId || !g.rankId)) e.games = "اختر اللعبة والرانك لكل صف، أو احذف الصف الفاضي";
  const ids = p.games.map((g) => g.gameId);
  if (new Set(ids).size !== ids.length) e.games = "كل لعبة تنضاف مرة وحدة بس";
  return e;
}

export default function EditProfile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [games, setGames] = useState([]);
  const [profile, setProfile] = useState(null);
  const [contact, setContact] = useState({ discord: "", x: "", email: "" });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([getGames(), getPlayer(user.uid), getContact(user.uid)]).then(([g, p, c]) => {
      setGames(g);
      setProfile({
        fullName: p?.fullName || "",
        city: p?.city || "",
        age: p?.age || "",
        bio: p?.bio || "",
        highlightsUrl: p?.highlightsUrl || "",
        available: p?.available ?? true,
        games: p?.games?.length ? p.games : [{ gameId: "", rankId: "" }],
      });
      setContact({ discord: c.discord || "", x: c.x || "", email: c.email || "" });
    });
  }, [user.uid]);

  if (!profile) return <Spinner />;

  const set = (key) => (e) => setProfile({ ...profile, [key]: e.target.value });
  const setC = (key) => (e) => setContact({ ...contact, [key]: e.target.value });

  function updateGame(index, changes) {
    const list = profile.games.map((g, i) => (i === index ? { ...g, ...changes } : g));
    setProfile({ ...profile, games: list });
  }

  // نسبة اكتمال البروفايل
  const checks = [profile.fullName, profile.city, profile.age, profile.bio, profile.highlightsUrl, profile.games.some((g) => g.rankId), contact.discord || contact.x || contact.email];
  const completion = Math.round((checks.filter(Boolean).length / checks.length) * 100);

  async function handleSave() {
    setStatus("");
    const found = validate(profile, contact);
    setErrors(found);
    if (Object.keys(found).length) {
      setStatus("error");
      return;
    }
    setBusy(true);
    try {
      await savePlayerProfile(user.uid, profile, contact);
      navigate("/me");
    } catch {
      setStatus("save-failed");
      setBusy(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="m-0 text-4xl font-bold">تعديل البروفايل</h1>
          <p className="mt-2 mb-0 text-muted">كل ما كان بروفايلك كامل، زادت فرصتك تنشاف.</p>
        </div>
        <div className="w-56 flex flex-col gap-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted">اكتمال البروفايل</span>
            <span className="font-game font-bold">{completion}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-line overflow-hidden">
            <div className="h-full bg-accent rounded-full" style={{ width: `${completion}%` }} />
          </div>
        </div>
      </div>

      {status === "error" && <Alert>فيه حقول تحتاج تصحيح، شيك على الرسائل بالأحمر.</Alert>}
      {status === "save-failed" && <Alert>ما قدرنا نحفظ التغييرات، حاول مرة ثانية.</Alert>}

      {/* المعلومات الأساسية */}
      <Card className="p-7 flex flex-col gap-5">
        <h2 className="m-0 text-xl font-bold">المعلومات الأساسية</h2>
        <div className="flex items-center gap-4">
          <Avatar name={user.username} size={88} />
          <div>
            <div className="font-game font-bold text-2xl">{user.username}</div>
            <div className="text-sm text-muted">اسم اللاعب (Gamer Tag) ما يتغير</div>
          </div>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          <Field label="الاسم الكامل">
            <input className="input" value={profile.fullName} onChange={set("fullName")} placeholder="عبدالله السبيعي" />
          </Field>
          <Field label="المدينة">
            <select className="input" value={profile.city} onChange={set("city")}>
              <option value="">اختر المدينة</option>
              {CITIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="العمر" error={errors.age}>
            <input type="number" className={`input ${errors.age ? "error" : ""}`} value={profile.age} onChange={set("age")} placeholder="21" />
          </Field>
        </div>
        <Field label="نبذة عنك" error={errors.bio} hint={`${profile.bio.length} / 200`}>
          <textarea className={`input ${errors.bio ? "error" : ""}`} maxLength={200} value={profile.bio} onChange={set("bio")} placeholder="لاعب Duelist، أركز على الـ entry وأتواصل كويس مع الفريق." />
        </Field>
      </Card>

      {/* الألعاب والرانك */}
      <Card className="p-7 flex flex-col gap-5">
        <div className="flex justify-between items-center">
          <h2 className="m-0 text-xl font-bold">الألعاب والرانك</h2>
          <span className="text-sm text-muted">حتى {MAX_GAMES} ألعاب</span>
        </div>
        {errors.games && <Alert>{errors.games}</Alert>}
        {profile.games.map((g, i) => {
          const ranks = games.find((x) => x.id === g.gameId)?.ranks || [];
          return (
            <div key={i} className="flex items-end gap-3">
              <Field label="اللعبة" className="flex-1">
                <select className="input" value={g.gameId} onChange={(e) => updateGame(i, { gameId: e.target.value, rankId: "" })}>
                  <option value="">اختر اللعبة</option>
                  {games.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.gameName}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="الرانك" className="flex-1">
                <select className="input" value={g.rankId} disabled={!g.gameId} onChange={(e) => updateGame(i, { rankId: e.target.value })}>
                  <option value="">اختر الرانك</option>
                  {ranks.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.rankName}
                    </option>
                  ))}
                </select>
              </Field>
              <button type="button" onClick={() => setProfile({ ...profile, games: profile.games.filter((_, j) => j !== i) })} className="h-12 w-12 grid place-items-center rounded-xl border border-line text-muted hover:text-red-400 cursor-pointer" aria-label="حذف اللعبة">
                <Icon name="trash" />
              </button>
            </div>
          );
        })}
        {profile.games.length < MAX_GAMES && (
          <div>
            <Button variant="accent" onClick={() => setProfile({ ...profile, games: [...profile.games, { gameId: "", rankId: "" }] })}>
              <Icon name="plus" /> إضافة لعبة
            </Button>
          </div>
        )}
      </Card>

      {/* الهايلايت */}
      <Card className="p-7 flex flex-col gap-5">
        <h2 className="m-0 text-xl font-bold">الهايلايت</h2>
        <Field label="رابط مقطع أفضل لقطاتك" error={errors.highlightsUrl} hint="YouTube أو Twitch أو Medal">
          <input dir="ltr" className={`input ${errors.highlightsUrl ? "error" : ""}`} value={profile.highlightsUrl} onChange={set("highlightsUrl")} placeholder="https://youtube.com/watch?v=..." />
        </Field>
      </Card>

      {/* بيانات التواصل */}
      <Card className="p-7 flex flex-col gap-5">
        <div className="flex justify-between items-center gap-3">
          <h2 className="m-0 text-xl font-bold">بيانات التواصل</h2>
          <Badge color="green">
            <Icon name="lock" size={14} className="ms-0 me-1" /> تظهر للمدراء المعتمدين فقط
          </Badge>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          <Field label="Discord">
            <input dir="ltr" className="input" value={contact.discord} onChange={setC("discord")} placeholder="shadowx#2210" />
          </Field>
          <Field label="X">
            <input dir="ltr" className="input" value={contact.x} onChange={setC("x")} placeholder="@shadowx_sa" />
          </Field>
          <Field label="البريد" error={errors.email}>
            <input dir="ltr" className={`input ${errors.email ? "error" : ""}`} value={contact.email} onChange={setC("email")} placeholder="shadowx@mail.com" />
          </Field>
        </div>
        <label className="flex items-center justify-between gap-4 rounded-xl bg-bg px-5 py-4 cursor-pointer">
          <div>
            <div className="font-bold">متاح للانضمام لفريق</div>
            <div className="text-sm text-muted">تظهر شارة خضراء على بروفايلك</div>
          </div>
          <input type="checkbox" checked={profile.available} onChange={(e) => setProfile({ ...profile, available: e.target.checked })} />
        </label>
      </Card>

      <div className="flex gap-3">
        <Button onClick={handleSave} disabled={busy} className="px-8">
          {busy ? "جاري الحفظ..." : "حفظ التغييرات"}
        </Button>
        <Button variant="outline" to="/me">
          إلغاء
        </Button>
      </div>
    </div>
  );
}
