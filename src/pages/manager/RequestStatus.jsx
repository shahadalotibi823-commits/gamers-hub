// M-01 حالة طلب الاعتماد — FR-M5 / FR-A8.1
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getMyManagerRequest, resubmitManagerRequest } from "../../services/db";
import { Alert, Badge, Button, Card, Field, Icon, Spinner, formatDate } from "../../components/ui";

const STATES = {
  Pending: {
    icon: "clock",
    color: "amber",
    border: "border-t-amber-500",
    iconBg: "bg-amber-500/15 text-amber-400",
    badge: "قيد المراجعة · Pending",
    title: "طلبك وصل وجاري مراجعته",
    text: "الإدارة تراجع بيانات فريقك عادةً خلال 48 ساعة. أول ما يتغير وضع الطلب بيظهر لك هنا.",
  },
  Approved: {
    icon: "check",
    color: "green",
    border: "border-t-green-500",
    iconBg: "bg-green-500/15 text-green-400",
    badge: "معتمد · Approved",
    title: "تم اعتماد حسابك",
    text: "صار تقدر تبحث عن اللاعبين وتشوف بيانات التواصل الكاملة في بروفايلاتهم.",
  },
  Rejected: {
    icon: "x",
    color: "red",
    border: "border-t-red-500",
    iconBg: "bg-red-500/15 text-red-400",
    badge: "مرفوض · Rejected",
    title: "ما تم اعتماد الطلب",
    text: "السبب من الإدارة:",
  },
};

export default function RequestStatus() {
  const { user, refreshUser } = useAuth();
  const [params] = useSearchParams();
  const [request, setRequest] = useState(undefined);
  const [form, setForm] = useState({ teamName: "", teamLink: "" });
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  const [version, setVersion] = useState(0);
  const load = () => setVersion((v) => v + 1);

  useEffect(() => {
    // refreshUser: يمكن الأدمن غيّر الحالة بعد ما سجّل المدير دخوله
    Promise.all([refreshUser(), getMyManagerRequest(user.uid)]).then(([, r]) => {
      setRequest(r);
      if (r) setForm({ teamName: r.teamName, teamLink: r.teamLink || "" });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.uid, version]);

  if (request === undefined) return <Spinner />;
  if (!request) return <Card className="p-10 text-center text-muted">ما لقينا طلب اعتماد لحسابك. تواصل مع الإدارة.</Card>;

  const s = STATES[request.status];

  async function resubmit() {
    if (form.teamName.trim().length < 2) return;
    setBusy(true);
    await resubmitManagerRequest(request, form.teamName, form.teamLink);
    setEditing(false);
    load();
    setBusy(false);
  }

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-6">
      <div>
        <h1 className="m-0 text-4xl font-bold">حالة طلب الاعتماد</h1>
        <p className="mt-2 mb-0 text-muted">مدير الفريق يحتاج اعتماد الإدارة قبل البحث عن اللاعبين.</p>
      </div>

      {/* رسالة الخطأ: مدير غير معتمد حاول يدخل صفحة البحث */}
      {params.get("blocked") && request.status !== "Approved" && (
        <Alert type="warning" title="حسابك بانتظار اعتماد الإدارة.">
          ما تقدر تستخدم البحث أو تشوف بيانات التواصل لين يتم اعتماد طلبك.
        </Alert>
      )}

      <Card className={`p-8 flex flex-col gap-5 border-t-4 ${s.border}`}>
        <span className={`h-14 w-14 grid place-items-center rounded-2xl ${s.iconBg}`}>
          <Icon name={s.icon} size={28} />
        </span>
        <Badge color={s.color} className="self-start">
          {s.badge}
        </Badge>
        <h2 className="m-0 text-2xl font-bold">{s.title}</h2>
        <p className="m-0 text-muted leading-loose">{s.text}</p>

        {request.status === "Rejected" && (
          <div className="rounded-xl bg-bg px-5 py-4 leading-loose">{request.rejectReason || "ما ذُكر سبب."}</div>
        )}

        <div className="rounded-xl bg-bg px-5 py-4 grid grid-cols-2 gap-y-2 text-sm">
          <span className="text-muted">اسم الفريق</span>
          <span className="font-semibold">{request.teamName}</span>
          <span className="text-muted">تاريخ الطلب</span>
          <span className="font-semibold">{formatDate(request.requestDate)}</span>
        </div>

        {request.status === "Approved" && <Button to="/manager/search">ابدأ البحث عن لاعبين</Button>}

        {request.status === "Rejected" && !editing && (
          <Button variant="outline" onClick={() => setEditing(true)}>
            تعديل البيانات وإعادة الإرسال
          </Button>
        )}

        {editing && (
          <div className="flex flex-col gap-4 border-t border-line pt-5">
            <Field label="اسم الفريق">
              <input className="input" value={form.teamName} onChange={(e) => setForm({ ...form, teamName: e.target.value })} />
            </Field>
            <Field label="رابط حساب الفريق">
              <input dir="ltr" className="input text-right" value={form.teamLink} onChange={(e) => setForm({ ...form, teamLink: e.target.value })} />
            </Field>
            <div className="flex gap-3">
              <Button disabled={busy} onClick={resubmit}>
                إعادة إرسال الطلب
              </Button>
              <Button variant="outline" onClick={() => setEditing(false)}>
                إلغاء
              </Button>
            </div>
          </div>
        )}
      </Card>

      {user.approvalStatus === "Pending" && (
        <Button variant="accent" className="self-start" onClick={load}>
          تحديث الحالة
        </Button>
      )}
    </div>
  );
}
