// G-03 إنشاء حساب مع اختيار نوع الحساب
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { registerAccount } from "../../services/db";
import { useAuth } from "../../context/AuthContext";
import AuthShell from "./AuthShell";
import { Alert, Button, Field, Icon } from "../../components/ui";

const TYPES = [
  { id: "Player", icon: "gamepad", title: "لاعب", text: "أنشئ ملفك وشارك في البطولات" },
  { id: "TeamManager", icon: "search", title: "مدير فريق", text: "ابحث عن لاعبين لفريقك" },
];

// التحقق من المدخلات (NFR1)
function validate(f) {
  const e = {};
  if (!/^[A-Za-z0-9_]{3,20}$/.test(f.username)) e.username = "من 3 إلى 20 حرف إنجليزي أو رقم أو _ بدون مسافات";
  if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = "البريد الإلكتروني غير صحيح";
  if (f.password.length < 8) e.password = "كلمة المرور لازم تكون 8 أحرف على الأقل";
  if (f.confirm !== f.password) e.confirm = "كلمتا المرور غير متطابقتين";
  if (f.accountType === "TeamManager") {
    if (f.teamName.trim().length < 2) e.teamName = "اكتب اسم الفريق";
    if (f.teamLink && !/^(https?:\/\/)?\S+\.\S+/.test(f.teamLink)) e.teamLink = "الرابط غير صحيح";
  }
  return e;
}

export default function Register() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [form, setForm] = useState({
    accountType: params.get("type") === "TeamManager" ? "TeamManager" : "Player",
    username: "",
    email: "",
    password: "",
    confirm: "",
    teamName: "",
    teamLink: "",
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);
  const isManager = form.accountType === "TeamManager";

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await registerAccount({ ...form, email: form.email.trim(), teamName: form.teamName.trim(), teamLink: form.teamLink.trim() });
      await refreshUser();
      navigate(isManager ? "/manager/status" : "/me/edit", { replace: true });
    } catch (err) {
      if (err.code === "auth/email-already-in-use") setErrors({ email: "هذا البريد مسجّل مسبقًا. جرّب تسجيل الدخول." });
      else if (err.code === "username-taken") setErrors({ username: "اسم المستخدم محجوز، اختر اسم ثاني." });
      else setServerError("صار خطأ أثناء إنشاء الحساب، حاول مرة ثانية.");
      setBusy(false);
    }
  }

  return (
    <AuthShell topText="عندك حساب؟" topLink="تسجيل الدخول" topLinkTo="/login">
      <form onSubmit={handleSubmit} noValidate className="w-full max-w-md bg-surface border border-line rounded-2xl p-8 md:p-10 flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h1 className="m-0 text-3xl font-bold">أنشئ حسابك</h1>
          <p className="m-0 text-muted">اختر نوع الحساب وابدأ.</p>
        </div>

        {serverError && <Alert>{serverError}</Alert>}

        <div className="grid grid-cols-2 gap-3">
          {TYPES.map((t) => {
            const active = form.accountType === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setForm({ ...form, accountType: t.id })}
                className={`flex flex-col items-start gap-2 rounded-xl border p-4 text-right cursor-pointer transition ${active ? "border-primary bg-primary/15" : "border-line hover:border-muted"}`}
              >
                <Icon name={t.icon} size={22} className={active ? "text-primary-soft" : "text-muted"} />
                <span className="font-bold">{t.title}</span>
                <span className="text-xs text-muted">{t.text}</span>
              </button>
            );
          })}
        </div>

        <Field label={isManager ? "اسم المستخدم" : "اسم اللاعب (Gamer Tag)"} error={errors.username}>
          <input dir="ltr" className={`input text-right ${errors.username ? "error" : ""}`} placeholder="ShadowX" value={form.username} onChange={set("username")} />
        </Field>
        <Field label="البريد الإلكتروني" error={errors.email}>
          <input type="email" dir="ltr" className={`input text-right ${errors.email ? "error" : ""}`} placeholder="name@example.com" value={form.email} onChange={set("email")} />
        </Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="كلمة المرور" error={errors.password}>
            <input type="password" className={`input ${errors.password ? "error" : ""}`} placeholder="••••••••" value={form.password} onChange={set("password")} />
          </Field>
          <Field label="تأكيد كلمة المرور" error={errors.confirm}>
            <input type="password" className={`input ${errors.confirm ? "error" : ""}`} placeholder="••••••••" value={form.confirm} onChange={set("confirm")} />
          </Field>
        </div>

        {isManager && (
          <>
            <Field label="اسم الفريق" error={errors.teamName}>
              <input className={`input ${errors.teamName ? "error" : ""}`} placeholder="Najd Esports" value={form.teamName} onChange={set("teamName")} />
            </Field>
            <Field label="رابط حساب الفريق (اختياري)" error={errors.teamLink} hint="يساعد الإدارة تتحقق من فريقك أسرع">
              <input dir="ltr" className={`input text-right ${errors.teamLink ? "error" : ""}`} placeholder="x.com/najd_gg" value={form.teamLink} onChange={set("teamLink")} />
            </Field>
            <Alert type="info">حساب مدير الفريق يحتاج اعتماد الإدارة قبل ما تقدر تبحث عن اللاعبين.</Alert>
          </>
        )}

        <Button type="submit" disabled={busy} className="h-12 text-[17px] mt-1">
          {busy ? "جاري إنشاء الحساب..." : "إنشاء حساب"}
        </Button>
      </form>
    </AuthShell>
  );
}
