// P-01 تعديل البروفايل — FR-P2.1 / FR-P2.3 / FR-P3 / FR-P4
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CITIES, isEn, tr } from "../../i18n";
import { useAuth } from "../../context/AuthContext";
import { getContact, getGames, getPlayer, savePlayerProfile } from "../../services/db";
import { Alert, Avatar, Badge, Button, Card, Field, Icon, Spinner } from "../../components/ui";

const MAX_GAMES = 5;

function validate(p, c) {
  const e = {};
  if (p.age && (p.age < 10 || p.age > 60)) e.age = tr("العمر لازم يكون بين 10 و 60", "Age must be between 10 and 60");
  if (p.bio.length > 200) e.bio = tr("النبذة أطول من 200 حرف", "Bio is longer than 200 characters");
  if (p.highlightsUrl && !/^https?:\/\/\S+\.\S+/.test(p.highlightsUrl)) e.highlightsUrl = tr("الرابط لازم يبدأ بـ https://", "The link must start with https://");
  if (c.email && !/^\S+@\S+\.\S+$/.test(c.email)) e.email = tr("البريد غير صحيح", "Invalid email");
  if (p.games.some((g) => !g.gameId || !g.rankId)) e.games = tr("اختر اللعبة والرانك لكل صف، أو احذف الصف الفاضي", "Choose a game and rank for each row, or remove the empty row");
  const ids = p.games.map((g) => g.gameId);
  if (new Set(ids).size !== ids.length) e.games = tr("كل لعبة تنضاف مرة وحدة بس", "Each game can only be added once");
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
          <h1 className="m-0 text-4xl font-bold">{tr("تعديل البروفايل", "Edit Profile")}</h1>
          <p className="mt-2 mb-0 text-muted">{tr("كل ما كان بروفايلك كامل، زادت فرصتك تنشاف.", "The more complete your profile, the better your chances of being noticed.")}</p>
        </div>
        <div className="w-56 flex flex-col gap-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted">{tr("اكتمال البروفايل", "Profile completion")}</span>
            <span className="font-game font-bold">{completion}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-line overflow-hidden">
            <div className="h-full bg-accent rounded-full" style={{ width: `${completion}%` }} />
          </div>
        </div>
      </div>

      {status === "error" && <Alert>{tr("فيه حقول تحتاج تصحيح، شيك على الرسائل بالأحمر.", "Some fields need fixing, check the messages in red.")}</Alert>}
      {status === "save-failed" && <Alert>{tr("ما قدرنا نحفظ التغييرات، حاول مرة ثانية.", "Couldn't save your changes, please try again.")}</Alert>}

      {/* المعلومات الأساسية */}
      <Card className="p-7 flex flex-col gap-5">
        <h2 className="m-0 text-xl font-bold">{tr("المعلومات الأساسية", "Basic info")}</h2>
        <div className="flex items-center gap-4">
          <Avatar name={user.username} size={88} />
          <div>
            <div className="font-game font-bold text-2xl">{user.username}</div>
            <div className="text-sm text-muted">{tr("اسم اللاعب (Gamer Tag) ما يتغير", "Your Gamer Tag can't be changed")}</div>
          </div>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          <Field label={tr("الاسم الكامل", "Full name")}>
            <input className="input" value={profile.fullName} onChange={set("fullName")} placeholder={tr("عبدالله السبيعي", "Abdullah Alsubaie")} />
          </Field>
          <Field label={tr("المدينة", "City")}>
            <select className="input" value={profile.city} onChange={set("city")}>
              <option value="">{tr("اختر المدينة", "Select city")}</option>
              {CITIES.map(([ar, en]) => (
                <option key={ar} value={ar}>
                  {isEn ? en : ar}
                </option>
              ))}
            </select>
          </Field>
          <Field label={tr("العمر", "Age")} error={errors.age}>
            <input type="number" className={`input ${errors.age ? "error" : ""}`} value={profile.age} onChange={set("age")} placeholder="21" />
          </Field>
        </div>
        <Field label={tr("نبذة عنك", "About you")} error={errors.bio} hint={`${profile.bio.length} / 200`}>
          <textarea className={`input ${errors.bio ? "error" : ""}`} maxLength={200} value={profile.bio} onChange={set("bio")} placeholder={tr("لاعب Duelist، أركز على الـ entry وأتواصل كويس مع الفريق.", "Duelist main, I focus on entry and communicate well with my team.")} />
        </Field>
      </Card>

      {/* الألعاب والرانك */}
      <Card className="p-7 flex flex-col gap-5">
        <div className="flex justify-between items-center">
          <h2 className="m-0 text-xl font-bold">{tr("الألعاب والرانك", "Games & Ranks")}</h2>
          <span className="text-sm text-muted">{tr("حتى", "Up to")} {MAX_GAMES} {tr("ألعاب", "games")}</span>
        </div>
        {errors.games && <Alert>{errors.games}</Alert>}
        {profile.games.map((g, i) => {
          const ranks = games.find((x) => x.id === g.gameId)?.ranks || [];
          return (
            <div key={i} className="flex items-end gap-3">
              <Field label={tr("اللعبة", "Game")} className="flex-1">
                <select className="input" value={g.gameId} onChange={(e) => updateGame(i, { gameId: e.target.value, rankId: "" })}>
                  <option value="">{tr("اختر اللعبة", "Select game")}</option>
                  {games.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.gameName}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={tr("الرانك", "Rank")} className="flex-1">
                <select className="input" value={g.rankId} disabled={!g.gameId} onChange={(e) => updateGame(i, { rankId: e.target.value })}>
                  <option value="">{tr("اختر الرانك", "Select rank")}</option>
                  {ranks.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.rankName}
                    </option>
                  ))}
                </select>
              </Field>
              <button type="button" onClick={() => setProfile({ ...profile, games: profile.games.filter((_, j) => j !== i) })} className="h-12 w-12 grid place-items-center rounded-xl border border-line text-muted hover:text-red-400 cursor-pointer" aria-label={tr("حذف اللعبة", "Remove game")}>
                <Icon name="trash" />
              </button>
            </div>
          );
        })}
        {profile.games.length < MAX_GAMES && (
          <div>
            <Button variant="accent" onClick={() => setProfile({ ...profile, games: [...profile.games, { gameId: "", rankId: "" }] })}>
              <Icon name="plus" /> {tr("إضافة لعبة", "Add game")}
            </Button>
          </div>
        )}
      </Card>

      {/* الهايلايت */}
      <Card className="p-7 flex flex-col gap-5">
        <h2 className="m-0 text-xl font-bold">{tr("الهايلايت", "Highlights")}</h2>
        <Field label={tr("رابط مقطع أفضل لقطاتك", "Link to your best highlights video")} error={errors.highlightsUrl} hint={tr("YouTube أو Twitch أو Medal", "YouTube, Twitch or Medal")}>
          <input dir="ltr" className={`input ${errors.highlightsUrl ? "error" : ""}`} value={profile.highlightsUrl} onChange={set("highlightsUrl")} placeholder="https://youtube.com/watch?v=..." />
        </Field>
      </Card>

      {/* بيانات التواصل */}
      <Card className="p-7 flex flex-col gap-5">
        <div className="flex justify-between items-center gap-3">
          <h2 className="m-0 text-xl font-bold">{tr("بيانات التواصل", "Contact details")}</h2>
          <Badge color="green">
            <Icon name="lock" size={14} className="ms-0 me-1" /> {tr("تظهر للمدراء المعتمدين فقط", "Visible to approved managers only")}
          </Badge>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          <Field label="Discord">
            <input dir="ltr" className="input" value={contact.discord} onChange={setC("discord")} placeholder="shadowx#2210" />
          </Field>
          <Field label="X">
            <input dir="ltr" className="input" value={contact.x} onChange={setC("x")} placeholder="@shadowx_sa" />
          </Field>
          <Field label={tr("البريد", "Email")} error={errors.email}>
            <input dir="ltr" className={`input ${errors.email ? "error" : ""}`} value={contact.email} onChange={setC("email")} placeholder="shadowx@mail.com" />
          </Field>
        </div>
        <label className="flex items-center justify-between gap-4 rounded-xl bg-bg px-5 py-4 cursor-pointer">
          <div>
            <div className="font-bold">{tr("متاح للانضمام لفريق", "Available to join a team")}</div>
            <div className="text-sm text-muted">{tr("تظهر شارة خضراء على بروفايلك", "A green badge shows on your profile")}</div>
          </div>
          <input type="checkbox" checked={profile.available} onChange={(e) => setProfile({ ...profile, available: e.target.checked })} />
        </label>
      </Card>

      <div className="flex gap-3">
        <Button onClick={handleSave} disabled={busy} className="px-8">
          {busy ? tr("جاري الحفظ...", "Saving...") : tr("حفظ التغييرات", "Save changes")}
        </Button>
        <Button variant="outline" to="/me">
          {tr("إلغاء", "Cancel")}
        </Button>
      </div>
    </div>
  );
}
