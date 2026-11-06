// T-03 متابعة التسجيلات وإغلاق التسجيل يدويًا — FR-A3 / FR-A3.2
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  closeRegistration,
  effectiveStatus,
  generateBracket,
  getRegistrations,
  getTournament,
  withdrawFromTournament,
} from "../../services/db";
import { Alert, Badge, Button, Card, Spinner, StatusBadge, formatDate } from "../../components/ui";

export default function ManageRegistrations() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [t, setT] = useState(null);
  const [regs, setRegs] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [version, setVersion] = useState(0); // نزيده عشان نعيد تحميل البيانات
  const load = () => setVersion((v) => v + 1);

  useEffect(() => {
    Promise.all([getTournament(id), getRegistrations(id)]).then(([tournament, registrations]) => {
      setT(tournament);
      setRegs(registrations);
    });
  }, [id, version]);

  if (!t) return <Spinner />;

  const status = effectiveStatus(t);
  const canChange = !t.bracketGenerated && ["Open", "Closed"].includes(t.status);
  const tooFew = regs.length < t.minParticipants;

  async function closeAndGenerate() {
    setError("");
    if (tooFew) {
      setError(`عدد المشاركين (${regs.length}) أقل من الحد الأدنى (${t.minParticipants}). انتظر تسجيل لاعبين أكثر أو عدّل الحد الأدنى من صفحة التعديل.`);
      return;
    }
    setBusy(true);
    try {
      await closeRegistration(id);
      await generateBracket({ ...t, status: "Closed" });
      navigate(`/admin/tournaments/${id}/bracket`);
    } catch {
      setError("صار خطأ أثناء توليد البراكت، حاول مرة ثانية.");
      setBusy(false);
    }
  }

  async function remove(playerId) {
    setBusy(true);
    try {
      await withdrawFromTournament(id, playerId);
      load();
    } catch {
      setError("ما قدرنا نزيل اللاعب.");
    }
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-sm text-muted">البطولات / {t.name}</div>
          <div className="flex items-center gap-3 mt-1">
            <h1 className="m-0 text-4xl font-bold">{t.name}</h1>
            <StatusBadge status={status} />
          </div>
        </div>
        <div className="flex gap-3">
          {t.status === "Open" && (
            <Button variant="outline" to={`/admin/tournaments/${id}/edit`}>
              تعديل
            </Button>
          )}
          {canChange && (
            <Button onClick={closeAndGenerate} disabled={busy}>
              {busy ? "جاري التوليد..." : "إغلاق التسجيل وتوليد البراكت"}
            </Button>
          )}
          {t.bracketGenerated && <Button to={`/admin/tournaments/${id}/bracket`}>عرض البراكت</Button>}
        </div>
      </div>

      {error && <Alert title="ما تقدر تغلق التسجيل الحين.">{error}</Alert>}
      {t.status === "Cancelled" && <Alert title="البطولة ملغاة.">{t.cancelReason}</Alert>}

      <Card className="p-6 grid grid-cols-2 md:grid-cols-4 gap-6">
        <div>
          <div className="text-sm text-muted">المسجلون</div>
          <div className="mt-1 font-game font-bold">
            <span className={`text-3xl ${tooFew ? "text-red-400" : "text-accent"}`}>{t.registeredCount}</span>
            <span className="text-muted text-lg"> / {t.maxParticipants}</span>
          </div>
        </div>
        <div>
          <div className="text-sm text-muted">الحد الأدنى</div>
          <div className="mt-1 font-game font-bold text-3xl">{t.minParticipants}</div>
        </div>
        <div>
          <div className="text-sm text-muted">{t.status === "Open" ? "يغلق التسجيل تلقائيًا" : "أغلق التسجيل"}</div>
          <div className="mt-2 font-bold">{formatDate(t.registrationDeadline, true)}</div>
        </div>
        <div>
          <div className="text-sm text-muted">اللعبة</div>
          <div className="mt-2 font-game font-bold text-xl">{t.gameName}</div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex justify-between items-center px-6 pt-6 pb-2">
          <h2 className="m-0 text-xl font-bold">اللاعبون المسجلون</h2>
          <button type="button" onClick={load} className="text-sm text-muted hover:text-ink cursor-pointer">
            تحديث
          </button>
        </div>
        {regs.length === 0 ? (
          <p className="m-0 px-6 pb-6 text-muted">ما سجّل أحد للحين.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse min-w-[560px]">
              <thead>
                <tr className="text-sm text-muted">
                  <th className="font-medium px-6 py-3">#</th>
                  <th className="font-medium px-6 py-3">اللاعب</th>
                  <th className="font-medium px-6 py-3">الرانك</th>
                  <th className="font-medium px-6 py-3">تاريخ التسجيل</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody>
                {regs.map((r, i) => (
                  <tr key={r.id} className="border-t border-line">
                    <td className="px-6 py-4 text-muted">{i + 1}</td>
                    <td className="px-6 py-4 font-game font-bold">{r.gamerTag}</td>
                    <td className="px-6 py-4">
                      <Badge>{r.rankName}</Badge>
                    </td>
                    <td className="px-6 py-4 text-muted">{formatDate(r.registrationDate)}</td>
                    <td className="px-6 py-4 text-left">
                      {canChange && (
                        <Button variant="outline" className="h-9 px-4 text-sm" disabled={busy} onClick={() => remove(r.playerId)}>
                          إزالة
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {t.maxParticipants > regs.length && canChange && (
          <p className="m-0 border-t border-line py-4 text-center text-sm text-muted">{t.maxParticipants - regs.length} مقعد متبقي</p>
        )}
      </Card>
    </div>
  );
}
