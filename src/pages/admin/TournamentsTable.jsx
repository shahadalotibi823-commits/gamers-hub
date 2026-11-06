// جدول البطولات (لوحة التحكم + صفحة كل البطولات)
import { Link } from "react-router-dom";
import { StatusBadge } from "../../components/ui";

export default function TournamentsTable({ tournaments }) {
  if (tournaments.length === 0) {
    return <p className="m-0 px-6 pb-6 text-muted">ما فيه بطولات للحين. ابدأ بإنشاء أول بطولة.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-right border-collapse min-w-[620px]">
        <thead>
          <tr className="text-sm text-muted">
            <th className="font-medium px-6 py-3">البطولة</th>
            <th className="font-medium px-6 py-3">اللعبة</th>
            <th className="font-medium px-6 py-3">المسجلون</th>
            <th className="font-medium px-6 py-3">الحالة</th>
            <th className="px-6 py-3" />
          </tr>
        </thead>
        <tbody>
          {tournaments.map((t) => {
            let action = { to: `/admin/tournaments/${t.id}`, label: "إدارة" };
            if (t.bracketGenerated) action = { to: `/admin/tournaments/${t.id}/bracket`, label: t.status === "Completed" ? "عرض" : "البراكت" };
            return (
              <tr key={t.id} className="border-t border-line">
                <td className="px-6 py-4 font-bold">{t.name}</td>
                <td className="px-6 py-4 font-game font-bold">{t.gameName}</td>
                <td className="px-6 py-4 font-game font-bold" dir="ltr">
                  {t.registeredCount} / {t.maxParticipants}
                </td>
                <td className="px-6 py-4">
                  <StatusBadge status={t.status} />
                </td>
                <td className="px-6 py-4 text-left">
                  <Link to={action.to} className="inline-flex h-9 items-center px-4 rounded-lg border border-line hover:bg-bg font-semibold text-sm">
                    {action.label}
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
