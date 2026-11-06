// A-02 مراجعة طلبات مدراء الفرق — FR-A8.2
import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { listManagerRequests, reviewManagerRequest } from "../../services/db";
import { Alert, Avatar, Badge, Button, Card, Field, PageTitle, Spinner, Tabs, formatDate } from "../../components/ui";

export default function ManagerRequests() {
  const { user } = useAuth();
  const [requests, setRequests] = useState(null);
  const [tab, setTab] = useState("Pending");
  const [rejecting, setRejecting] = useState(null); // id الطلب اللي ينكتب له سبب الرفض
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [version, setVersion] = useState(0);

  useEffect(() => {
    listManagerRequests().then(setRequests);
  }, [version]);

  if (!requests) return <Spinner />;

  async function review(request, approve) {
    if (!approve && !reason.trim()) {
      setError("اكتب سبب الرفض عشان يعرف المدير وش يصحح.");
      return;
    }
    setError("");
    setBusy(true);
    await reviewManagerRequest(request, approve, reason, user.uid);
    setRejecting(null);
    setReason("");
    setVersion((v) => v + 1);
    setBusy(false);
  }

  const count = (s) => requests.filter((r) => r.status === s).length;
  const list = requests.filter((r) => r.status === tab);
  const link = (url) => (url.startsWith("http") ? url : `https://${url}`);

  return (
    <div>
      <PageTitle title="طلبات مدراء الفرق" subtitle="راجع بيانات كل مدير قبل اعتماده، المعتمد فقط يقدر يشوف بيانات تواصل اللاعبين." />
      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: "Pending", label: "معلقة", count: count("Pending") },
          { id: "Approved", label: "معتمدة", count: count("Approved") },
          { id: "Rejected", label: "مرفوضة", count: count("Rejected") },
        ]}
      />

      <div className="flex flex-col gap-4">
        {list.length === 0 && <Card className="p-10 text-center text-muted">ما فيه طلبات هنا.</Card>}
        {list.map((r) => {
          const isRejecting = rejecting === r.id;
          return (
            <Card key={r.id} className={`p-6 flex flex-col gap-5 ${isRejecting ? "border-red-500/50" : ""}`}>
              <div className="flex flex-wrap items-center gap-6 lg:gap-12">
                <Avatar name={r.managerName} size={56} className="rounded-full" />
                <Info label="المدير" value={r.managerName} />
                <Info label="الفريق" value={r.teamName} game />
                <div className="flex flex-col gap-1">
                  <span className="text-sm text-muted">رابط الفريق</span>
                  {r.teamLink ? (
                    <a href={link(r.teamLink)} target="_blank" rel="noreferrer" className="text-accent underline" dir="ltr">
                      {r.teamLink}
                    </a>
                  ) : (
                    <span className="text-muted">غير مرفق</span>
                  )}
                </div>
                <Info label="تاريخ الطلب" value={formatDate(r.requestDate)} />

                <div className="ms-auto flex gap-2">
                  {r.status === "Pending" && !isRejecting && (
                    <>
                      <Button variant="success" disabled={busy} onClick={() => review(r, true)}>
                        قبول
                      </Button>
                      <Button variant="danger-outline" onClick={() => { setRejecting(r.id); setReason(""); setError(""); }}>
                        رفض
                      </Button>
                    </>
                  )}
                  {r.status === "Approved" && <Badge color="green">معتمد</Badge>}
                  {r.status === "Rejected" && <Badge color="red">مرفوض</Badge>}
                </div>
              </div>

              {r.status === "Rejected" && r.rejectReason && <p className="m-0 text-sm text-muted">سبب الرفض: {r.rejectReason}</p>}

              {isRejecting && (
                <div className="flex flex-col gap-3">
                  <Field label="سبب الرفض (يظهر للمدير)" error={error}>
                    <textarea className={`input ${error ? "error" : ""}`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="الرجاء إضافة رابط رسمي لحساب الفريق عشان نقدر نتحقق منه." autoFocus />
                  </Field>
                  <div className="flex gap-3">
                    <Button variant="danger" disabled={busy} onClick={() => review(r, false)}>
                      تأكيد الرفض
                    </Button>
                    <Button variant="outline" onClick={() => setRejecting(null)}>
                      إلغاء
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
      {error && !rejecting && <Alert className="mt-4">{error}</Alert>}
    </div>
  );
}

function Info({ label, value, game }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm text-muted">{label}</span>
      <span className={`font-bold ${game ? "font-game" : ""}`}>{value}</span>
    </div>
  );
}
