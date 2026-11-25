// G-05 إعادة تعيين كلمة المرور
import { useState } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../../services/firebase";
import AuthShell from "./AuthShell";
import { Alert, Button, Field } from "../../components/ui";
import { tr } from "../../i18n";

export default function ResetPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError(tr("اكتب بريد إلكتروني صحيح.", "Enter a valid email address."));
      return;
    }
    setBusy(true);
    try {
      // Firebase يرسل رابط تغيير كلمة المرور للإيميل
      await sendPasswordResetEmail(auth, email.trim());
    } catch {
      // ما نوضح إذا الإيميل مسجل أو لا، حماية لخصوصية المستخدمين
    }
    setSent(true);
    setBusy(false);
  }

  return (
    <AuthShell topText={tr("تذكرت كلمة المرور؟", "Remembered your password?")} topLink={tr("تسجيل الدخول", "Log in")} topLinkTo="/login">
      <form onSubmit={handleSubmit} noValidate className="w-full max-w-md bg-surface border border-line rounded-2xl p-8 md:p-10 flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h1 className="m-0 text-3xl font-bold">{tr("نسيت كلمة المرور؟", "Forgot password?")}</h1>
          <p className="m-0 text-muted">{tr("اكتب بريدك ونرسل لك رابط تعيين كلمة مرور جديدة.", "Enter your email and we'll send you a link to set a new password.")}</p>
        </div>

        {sent ? (
          <Alert type="success" title={tr("تم الإرسال.", "Sent.")}>
            {tr("لو البريد مسجّل عندنا بيوصلك رابط خلال دقائق. تأكد من مجلد الرسائل غير المرغوب فيها.", "If this email is registered, you'll get a link within minutes. Check your spam folder.")}
          </Alert>
        ) : (
          <>
            <Field label={tr("البريد الإلكتروني", "Email")} error={error}>
              <input type="email" dir="ltr" className={`input ltr-input ${error ? "error" : ""}`} placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Button type="submit" disabled={busy} className="h-12 text-[17px]">
              {busy ? tr("جاري الإرسال...", "Sending...") : tr("إرسال الرابط", "Send link")}
            </Button>
          </>
        )}
        <Button variant="outline" to="/login" className="h-12 font-medium">
          {tr("رجوع لتسجيل الدخول", "Back to log in")}
        </Button>
      </form>
    </AuthShell>
  );
}
