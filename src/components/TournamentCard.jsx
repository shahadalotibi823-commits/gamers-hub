import { effectiveStatus } from "../services/db";
import { Button, Card, Icon, Progress, StatusBadge, formatDate } from "./ui";

// كرت البطولة: يستخدم في الصفحة الرئيسية وصفحة البطولات
export default function TournamentCard({ tournament: t }) {
  const status = effectiveStatus(t);
  const open = status === "Open";
  const live = status === "In Progress";

  return (
    <Card className={`p-6 flex flex-col gap-4 ${status === "Closed" ? "border-red-500/40" : ""}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="font-game font-bold text-primary-soft tracking-wide uppercase text-sm">
          {t.gameName} · 1v1
        </span>
        <StatusBadge status={status} />
      </div>
      <h3 className="m-0 text-xl font-bold">{t.name}</h3>
      <p className="m-0 text-sm text-muted">
        {live
          ? `بدأت ${formatDate(t.startDate)}`
          : `تبدأ ${formatDate(t.startDate)} · ${open ? "يغلق" : "أغلق"} التسجيل ${formatDate(t.registrationDeadline)}`}
      </p>
      <div className="flex flex-col gap-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted">المسجلون</span>
          <span className="font-game font-bold" dir="ltr">
            {t.registeredCount} / {t.maxParticipants}
          </span>
        </div>
        <Progress value={t.registeredCount} max={t.maxParticipants} color={open || live ? "bg-accent" : "bg-gray-500"} />
      </div>

      {open && <Button to={`/tournaments/${t.id}`}>التفاصيل والتسجيل</Button>}
      {(live || status === "Completed") && (
        <Button variant="outline" to={`/tournaments/${t.id}/bracket`}>
          {live ? "تابع البراكت" : "النتائج"}
        </Button>
      )}
      {status === "Closed" && (
        <>
          <Button variant="outline" to={`/tournaments/${t.id}`}>
            التسجيل مغلق
          </Button>
          <span className="flex items-center gap-1 text-[13px] text-red-400">
            <Icon name="alert" size={14} /> التسجيل مغلق لهذي البطولة
          </span>
        </>
      )}
      {status === "Cancelled" && t.cancelReason && (
        <span className="text-[13px] text-red-400">سبب الإلغاء: {t.cancelReason}</span>
      )}
    </Card>
  );
}
