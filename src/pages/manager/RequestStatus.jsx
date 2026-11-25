// M-01 حالة طلب الاعتماد — FR-M5 / FR-A8.1
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getMyManagerRequest, resubmitManagerRequest } from "../../services/db";
import { Alert, Badge, Button, Card, Field, Icon, Spinner, formatDate } from "../../components/ui";
import { tr } from "../../i18n";

const STATES = {
  Pending: {
    icon: "clock",
    color: "amber",
    border: "border-t-amber-500",
    iconBg: "bg-amber-500/15 text-amber-400",
    badge: tr("قيد المراجعة · Pending", "Pending review"),
    title: tr("طلبك وصل وجاري مراجعته", "Your request was received and is under review"),
    text: tr("الإدارة تراجع بيانات فريقك عادةً خلال 48 ساعة. أول ما يتغير وضع الطلب بيظهر لك هنا.", "The admin usually reviews your team details within 48 hours. As soon as the status changes, you'll see it here."),
  },
  Approved: {
    icon: "check",
    color: "green",
    border: "border-t-green-500",
    iconBg: "bg-green-500/15 text-green-400",
    badge: tr("معتمد · Approved", "Approved"),
    title: tr("تم اعتماد حسابك", "Your account is approved"),
    text: tr("صار تقدر تبحث عن اللاعبين وتشوف بيانات التواصل الكاملة في بروفايلاتهم.", "You can now search for players and see full contact details on their profiles."),
  },
  Rejected: {
    icon: "x",
    color: "red",
    border: "border-t-red-500",
    iconBg: "bg-red-500/15 text-red-400",
    badge: tr("مرفوض · Rejected", "Rejected"),
    title: tr("ما تم اعتماد الطلب", "Request not approved"),
    text: tr("السبب من الإدارة:", "Reason from the admin:"),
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
  if (!request) return <Card className="p-10 text-center text-muted">{tr("ما لقينا طلب اعتماد لحسابك. تواصل مع الإدارة.", "We couldn't find an approval request for your account. Contact the admin.")}</Card>;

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
        <h1 className="m-0 text-4xl font-bold">{tr("حالة طلب الاعتماد", "Approval Request Status")}</h1>
        <p className="mt-2 mb-0 text-muted">{tr("مدير الفريق يحتاج اعتماد الإدارة قبل البحث عن اللاعبين.", "Team managers need admin approval before searching for players.")}</p>
      </div>

      {/* رسالة الخطأ: مدير غير معتمد حاول يدخل صفحة البحث */}
      {params.get("blocked") && request.status !== "Approved" && (
        <Alert type="warning" title={tr("حسابك بانتظار اعتماد الإدارة.", "Your account is awaiting admin approval.")}>
          {tr("ما تقدر تستخدم البحث أو تشوف بيانات التواصل لين يتم اعتماد طلبك.", "You can't use search or see contact details until your request is approved.")}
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
          <div className="rounded-xl bg-bg px-5 py-4 leading-loose">{request.rejectReason || tr("ما ذُكر سبب.", "No reason given.")}</div>
        )}

        <div className="rounded-xl bg-bg px-5 py-4 grid grid-cols-2 gap-y-2 text-sm">
          <span className="text-muted">{tr("اسم الفريق", "Team name")}</span>
          <span className="font-semibold">{request.teamName}</span>
          <span className="text-muted">{tr("تاريخ الطلب", "Request date")}</span>
          <span className="font-semibold">{formatDate(request.requestDate)}</span>
        </div>

        {request.status === "Approved" && <Button to="/manager/search">{tr("ابدأ البحث عن لاعبين", "Start searching for players")}</Button>}

        {request.status === "Rejected" && !editing && (
          <Button variant="outline" onClick={() => setEditing(true)}>
            {tr("تعديل البيانات وإعادة الإرسال", "Edit details and resubmit")}
          </Button>
        )}

        {editing && (
          <div className="flex flex-col gap-4 border-t border-line pt-5">
            <Field label={tr("اسم الفريق", "Team name")}>
              <input className="input" value={form.teamName} onChange={(e) => setForm({ ...form, teamName: e.target.value })} />
            </Field>
            <Field label={tr("رابط حساب الفريق", "Team account link")}>
              <input dir="ltr" className="input ltr-input" value={form.teamLink} onChange={(e) => setForm({ ...form, teamLink: e.target.value })} />
            </Field>
            <div className="flex gap-3">
              <Button disabled={busy} onClick={resubmit}>
                {tr("إعادة إرسال الطلب", "Resubmit request")}
              </Button>
              <Button variant="outline" onClick={() => setEditing(false)}>
                {tr("إلغاء", "Cancel")}
              </Button>
            </div>
          </div>
        )}
      </Card>

      {user.approvalStatus === "Pending" && (
        <Button variant="accent" className="self-start" onClick={load}>
          {tr("تحديث الحالة", "Refresh status")}
        </Button>
      )}
    </div>
  );
}
