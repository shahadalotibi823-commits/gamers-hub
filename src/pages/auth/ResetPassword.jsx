// G-05 إعادة تعيين كلمة المرور
import { useState } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../../services/firebase";
import AuthShell from "./AuthShell";
import { Alert, Button, Field } from "../../components/ui";

export default function ResetPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("اكتب بريد إلكتروني صحيح.");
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
    <AuthShell topText="تذكرت كلمة المرور؟" topLink="تسجيل الدخول" topLinkTo="/login">
      <form onSubmit={handleSubmit} noValidate className="w-full max-w-md bg-surface border border-line rounded-2xl p-8 md:p-10 flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h1 className="m-0 text-3xl font-bold">نسيت كلمة المرور؟</h1>
          <p className="m-0 text-muted">اكتب بريدك ونرسل لك رابط تعيين كلمة مرور جديدة.</p>
        </div>

        {sent ? (
          <Alert type="success" title="تم الإرسال.">
            لو البريد مسجّل عندنا بيوصلك رابط خلال دقائق. تأكد من مجلد الرسائل غير المرغوب فيها.
          </Alert>
        ) : (
          <>
            <Field label="البريد الإلكتروني" error={error}>
              <input type="email" dir="ltr" className={`input text-right ${error ? "error" : ""}`} placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Button type="submit" disabled={busy} className="h-12 text-[17px]">
              {busy ? "جاري الإرسال..." : "إرسال الرابط"}
            </Button>
          </>
        )}
        <Button variant="outline" to="/login" className="h-12 font-medium">
          رجوع لتسجيل الدخول
        </Button>
      </form>
    </AuthShell>
  );
}
