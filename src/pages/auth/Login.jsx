// G-04 تسجيل الدخول
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../services/firebase";
import { useAuth, homeFor } from "../../context/AuthContext";
import AuthShell from "./AuthShell";
import { Alert, Button, Field, Icon } from "../../components/ui";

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
      setError("اكتب البريد الإلكتروني وكلمة المرور.");
      return;
    }
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      if (err.code === "auth/too-many-requests") setError("محاولات كثيرة. انتظر شوي وجرب مرة ثانية.");
      else setError("البريد الإلكتروني أو كلمة المرور غير صحيحة.");
      setBusy(false);
    }
  }

  return (
    <AuthShell topText="ما عندك حساب؟" topLink="إنشاء حساب" topLinkTo="/register">
      <form onSubmit={handleSubmit} noValidate className="w-full max-w-md bg-surface border border-line rounded-2xl p-8 md:p-10 flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h1 className="m-0 text-3xl font-bold">أهلًا بعودتك</h1>
          <p className="m-0 text-muted">سجّل دخولك وكمّل من حيث وقفت.</p>
        </div>

        {error && <Alert type="error">{error}</Alert>}

        <Field label="البريد الإلكتروني">
          <input type="email" dir="ltr" className={`input text-right ${error ? "error" : ""}`} placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>

        <div className="flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <span className="text-sm font-semibold">كلمة المرور</span>
            <Link to="/reset-password" className="text-sm text-accent">
              نسيت كلمة المرور؟
            </Link>
          </div>
          <div className="relative">
            <input type={showPassword ? "text" : "password"} className={`input ps-4 pe-12 ${error ? "error" : ""}`} placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute left-2 top-1/2 -translate-y-1/2 h-10 w-10 grid place-items-center text-muted cursor-pointer" aria-label="إظهار كلمة المرور">
              <Icon name={showPassword ? "eyeOff" : "eye"} size={20} />
            </button>
          </div>
        </div>

        <Button type="submit" disabled={busy} className="h-12 text-[17px] mt-1">
          {busy ? "جاري الدخول..." : "تسجيل الدخول"}
        </Button>

        <div className="flex items-center gap-3 text-faint text-[13px]">
          <span className="flex-1 h-px bg-line" />أو<span className="flex-1 h-px bg-line" />
        </div>
        <Button variant="outline" to="/register" className="h-12 font-medium">
          أنشئ حساب جديد
        </Button>
      </form>
    </AuthShell>
  );
}
