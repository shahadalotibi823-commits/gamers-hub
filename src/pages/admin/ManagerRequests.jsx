// A-02 مراجعة طلبات مدراء الفرق — FR-A8.2
import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { listManagerRequests, reviewManagerRequest } from "../../services/db";
import { Alert, Avatar, Badge, Button, Card, Field, PageTitle, Spinner, Tabs, formatDate } from "../../components/ui";
import { tr } from "../../i18n";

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
      setError(tr("اكتب سبب الرفض عشان يعرف المدير وش يصحح.", "Write a rejection reason so the manager knows what to fix."));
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
      <PageTitle title={tr("طلبات مدراء الفرق", "Team Manager Requests")} subtitle={tr("راجع بيانات كل مدير قبل اعتماده، المعتمد فقط يقدر يشوف بيانات تواصل اللاعبين.", "Review each manager before approving. Only approved managers can see players' contact details.")} />
      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: "Pending", label: tr("معلقة", "Pending"), count: count("Pending") },
          { id: "Approved", label: tr("معتمدة", "Approved"), count: count("Approved") },
          { id: "Rejected", label: tr("مرفوضة", "Rejected"), count: count("Rejected") },
        ]}
      />

      <div className="flex flex-col gap-4">
        {list.length === 0 && <Card className="p-10 text-center text-muted">{tr("ما فيه طلبات هنا.", "No requests here.")}</Card>}
        {list.map((r) => {
          const isRejecting = rejecting === r.id;
          return (
            <Card key={r.id} className={`p-6 flex flex-col gap-5 ${isRejecting ? "border-red-500/50" : ""}`}>
              <div className="flex flex-wrap items-center gap-6 lg:gap-12">
                <Avatar name={r.managerName} size={56} className="rounded-full" />
                <Info label={tr("المدير", "Manager")} value={r.managerName} />
                <Info label={tr("الفريق", "Team")} value={r.teamName} game />
                <div className="flex flex-col gap-1">
                  <span className="text-sm text-muted">{tr("رابط الفريق", "Team link")}</span>
                  {r.teamLink ? (
                    <a href={link(r.teamLink)} target="_blank" rel="noreferrer" className="text-accent underline" dir="ltr">
                      {r.teamLink}
                    </a>
                  ) : (
                    <span className="text-muted">{tr("غير مرفق", "Not provided")}</span>
                  )}
                </div>
                <Info label={tr("تاريخ الطلب", "Request date")} value={formatDate(r.requestDate)} />

                <div className="ms-auto flex gap-2">
                  {r.status === "Pending" && !isRejecting && (
                    <>
                      <Button variant="success" disabled={busy} onClick={() => review(r, true)}>
                        {tr("قبول", "Approve")}
                      </Button>
                      <Button variant="danger-outline" onClick={() => { setRejecting(r.id); setReason(""); setError(""); }}>
                        {tr("رفض", "Reject")}
                      </Button>
                    </>
                  )}
                  {r.status === "Approved" && <Badge color="green">{tr("معتمد", "Approved")}</Badge>}
                  {r.status === "Rejected" && <Badge color="red">{tr("مرفوض", "Rejected")}</Badge>}
                </div>
              </div>

              {r.status === "Rejected" && r.rejectReason && <p className="m-0 text-sm text-muted">{tr("سبب الرفض:", "Rejection reason:")} {r.rejectReason}</p>}

              {isRejecting && (
                <div className="flex flex-col gap-3">
                  <Field label={tr("سبب الرفض (يظهر للمدير)", "Rejection reason (shown to the manager)")} error={error}>
                    <textarea className={`input ${error ? "error" : ""}`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={tr("الرجاء إضافة رابط رسمي لحساب الفريق عشان نقدر نتحقق منه.", "Please add an official link to the team's account so we can verify it.")} autoFocus />
                  </Field>
                  <div className="flex gap-3">
                    <Button variant="danger" disabled={busy} onClick={() => review(r, false)}>
                      {tr("تأكيد الرفض", "Confirm rejection")}
                    </Button>
                    <Button variant="outline" onClick={() => setRejecting(null)}>
                      {tr("إلغاء", "Cancel")}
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
