// G-03 إنشاء حساب مع اختيار نوع الحساب
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { registerAccount } from "../../services/db";
import { useAuth } from "../../context/AuthContext";
import AuthShell from "./AuthShell";
import { Alert, Button, Field, Icon } from "../../components/ui";
import { tr } from "../../i18n";

const TYPES = [
  { id: "Player", icon: "gamepad", title: tr("لاعب", "Player"), text: tr("أنشئ ملفك وشارك في البطولات", "Build a profile and join tournaments") },
  { id: "TeamManager", icon: "search", title: tr("مدير فريق", "Team manager"), text: tr("ابحث عن لاعبين لفريقك", "Find players for your team") },
];

// التحقق من المدخلات (NFR1)
function validate(f) {
  const e = {};
  if (!/^[A-Za-z0-9_]{3,20}$/.test(f.username)) e.username = tr("من 3 إلى 20 حرف إنجليزي أو رقم أو _ بدون مسافات", "3 to 20 English letters, numbers or _ with no spaces");
  if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = tr("البريد الإلكتروني غير صحيح", "Invalid email address");
  if (f.password.length < 8) e.password = tr("كلمة المرور لازم تكون 8 أحرف على الأقل", "Password must be at least 8 characters");
  if (f.confirm !== f.password) e.confirm = tr("كلمتا المرور غير متطابقتين", "Passwords don't match");
  if (f.accountType === "TeamManager") {
    if (f.teamName.trim().length < 2) e.teamName = tr("اكتب اسم الفريق", "Enter the team name");
    if (f.teamLink && !/^(https?:\/\/)?\S+\.\S+/.test(f.teamLink)) e.teamLink = tr("الرابط غير صحيح", "Invalid link");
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
      if (err.code === "auth/email-already-in-use") setErrors({ email: tr("هذا البريد مسجّل مسبقًا. جرّب تسجيل الدخول.", "This email is already registered. Try logging in.") });
      else if (err.code === "username-taken") setErrors({ username: tr("اسم المستخدم محجوز، اختر اسم ثاني.", "That username is taken, choose another one.") });
      else if (err.code === "permission-denied")
        setServerError(tr("قاعدة البيانات رفضت حفظ الحساب. تأكدي إن قواعد Firestore (Rules) منشورة بشكل صحيح.", "The database refused to save the account. Make sure the Firestore Rules are published correctly."));
      else setServerError(tr(`صار خطأ أثناء إنشاء الحساب (${err.code || err.message}). حاول مرة ثانية.`, `Something went wrong while creating the account (${err.code || err.message}). Please try again.`));
      setBusy(false);
    }
  }

  return (
    <AuthShell topText={tr("عندك حساب؟", "Have an account?")} topLink={tr("تسجيل الدخول", "Log in")} topLinkTo="/login">
      <form onSubmit={handleSubmit} noValidate className="w-full max-w-md bg-surface border border-line rounded-2xl p-8 md:p-10 flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h1 className="m-0 text-3xl font-bold">{tr("أنشئ حسابك", "Create your account")}</h1>
          <p className="m-0 text-muted">{tr("اختر نوع الحساب وابدأ.", "Choose an account type to get started.")}</p>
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
                className={`flex flex-col items-start gap-2 rounded-xl border p-4 text-start cursor-pointer transition ${active ? "border-primary bg-primary/15" : "border-line hover:border-muted"}`}
              >
                <Icon name={t.icon} size={22} className={active ? "text-primary-soft" : "text-muted"} />
                <span className="font-bold">{t.title}</span>
                <span className="text-xs text-muted">{t.text}</span>
              </button>
            );
          })}
        </div>

        <Field label={isManager ? tr("اسم المستخدم", "Username") : tr("اسم اللاعب (Gamer Tag)", "Gamer Tag")} error={errors.username}>
          <input dir="ltr" className={`input ltr-input ${errors.username ? "error" : ""}`} placeholder="ShadowX" value={form.username} onChange={set("username")} />
        </Field>
        <Field label={tr("البريد الإلكتروني", "Email")} error={errors.email}>
          <input type="email" dir="ltr" className={`input ltr-input ${errors.email ? "error" : ""}`} placeholder="name@example.com" value={form.email} onChange={set("email")} />
        </Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={tr("كلمة المرور", "Password")} error={errors.password}>
            <input type="password" className={`input ${errors.password ? "error" : ""}`} placeholder="••••••••" value={form.password} onChange={set("password")} />
          </Field>
          <Field label={tr("تأكيد كلمة المرور", "Confirm password")} error={errors.confirm}>
            <input type="password" className={`input ${errors.confirm ? "error" : ""}`} placeholder="••••••••" value={form.confirm} onChange={set("confirm")} />
          </Field>
        </div>

        {isManager && (
          <>
            <Field label={tr("اسم الفريق", "Team name")} error={errors.teamName}>
              <input className={`input ${errors.teamName ? "error" : ""}`} placeholder="Najd Esports" value={form.teamName} onChange={set("teamName")} />
            </Field>
            <Field label={tr("رابط حساب الفريق (اختياري)", "Team account link (optional)")} error={errors.teamLink} hint={tr("يساعد الإدارة تتحقق من فريقك أسرع", "Helps the admin verify your team faster")}>
              <input dir="ltr" className={`input ltr-input ${errors.teamLink ? "error" : ""}`} placeholder="x.com/najd_gg" value={form.teamLink} onChange={set("teamLink")} />
            </Field>
            <Alert type="info">{tr("حساب مدير الفريق يحتاج اعتماد الإدارة قبل ما تقدر تبحث عن اللاعبين.", "A team manager account needs admin approval before you can search for players.")}</Alert>
          </>
        )}

        <Button type="submit" disabled={busy} className="h-12 text-[17px] mt-1">
          {busy ? tr("جاري إنشاء الحساب...", "Creating account...") : tr("إنشاء حساب", "Sign up")}
        </Button>
      </form>
    </AuthShell>
  );
}
