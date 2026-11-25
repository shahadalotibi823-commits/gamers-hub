// G-04 تسجيل الدخول
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../../services/firebase";
import { useAuth, homeFor } from "../../context/AuthContext";
import AuthShell from "./AuthShell";
import { Alert, Button, Field, Icon } from "../../components/ui";
import { tr } from "../../i18n";

export default function Login() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // بعد ما يتعرف على المستخدم، يوديه لصفحة دوره
  useEffect(() => {
    if (user) navigate(homeFor(user), { replace: true });
  }, [user, navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError(tr("اكتب البريد الإلكتروني وكلمة المرور.", "Enter your email and password."));
      return;
    }
    setBusy(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      // نتأكد إن للحساب بيانات في users، وإلا ما نقدر نعرف دوره
      const profile = await getDoc(doc(db, "users", cred.user.uid));
      if (!profile.exists()) {
        await signOut(auth);
        setError(tr("الحساب موجود بس بياناته ناقصة في قاعدة البيانات. احذفيه من Authentication وسجّلي من جديد.", "The account exists but its data is missing from the database. Delete it from Authentication and sign up again."));
        setBusy(false);
      }
    } catch (err) {
      if (err.code === "permission-denied") {
        await signOut(auth);
        setError(tr("قاعدة البيانات رفضت قراءة بيانات الحساب. تأكدي من قواعد Firestore (Rules).", "The database refused to read the account data. Check the Firestore Rules."));
        setBusy(false);
        return;
      }
      if (err.code === "auth/too-many-requests") setError(tr("محاولات كثيرة. انتظر شوي وجرب مرة ثانية.", "Too many attempts. Wait a moment and try again."));
      else setError(tr("البريد الإلكتروني أو كلمة المرور غير صحيحة.", "Incorrect email or password."));
      setBusy(false);
    }
  }

  return (
    <AuthShell topText={tr("ما عندك حساب؟", "Don't have an account?")} topLink={tr("إنشاء حساب", "Sign up")} topLinkTo="/register">
      <form onSubmit={handleSubmit} noValidate className="w-full max-w-md bg-surface border border-line rounded-2xl p-8 md:p-10 flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h1 className="m-0 text-3xl font-bold">{tr("أهلًا بعودتك", "Welcome back")}</h1>
          <p className="m-0 text-muted">{tr("سجّل دخولك وكمّل من حيث وقفت.", "Log in and pick up where you left off.")}</p>
        </div>

        {error && <Alert type="error">{error}</Alert>}

        <Field label={tr("البريد الإلكتروني", "Email")}>
          <input type="email" dir="ltr" className={`input ltr-input ${error ? "error" : ""}`} placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>

        <div className="flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <span className="text-sm font-semibold">{tr("كلمة المرور", "Password")}</span>
            <Link to="/reset-password" className="text-sm text-accent">
              {tr("نسيت كلمة المرور؟", "Forgot password?")}
            </Link>
          </div>
          <div className="relative">
            <input type={showPassword ? "text" : "password"} className={`input ps-4 pe-12 ${error ? "error" : ""}`} placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute end-2 top-1/2 -translate-y-1/2 h-10 w-10 grid place-items-center text-muted cursor-pointer" aria-label={tr("إظهار كلمة المرور", "Show password")}>
              <Icon name={showPassword ? "eyeOff" : "eye"} size={20} />
            </button>
          </div>
        </div>

        <Button type="submit" disabled={busy} className="h-12 text-[17px] mt-1">
          {busy ? tr("جاري الدخول...", "Logging in...") : tr("تسجيل الدخول", "Log in")}
        </Button>

        <div className="flex items-center gap-3 text-faint text-[13px]">
          <span className="flex-1 h-px bg-line" />{tr("أو", "or")}<span className="flex-1 h-px bg-line" />
        </div>
        <Button variant="outline" to="/register" className="h-12 font-medium">
          {tr("أنشئ حساب جديد", "Create a new account")}
        </Button>
      </form>
    </AuthShell>
  );
}
