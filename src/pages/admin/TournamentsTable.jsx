// جدول البطولات (لوحة التحكم + صفحة كل البطولات)
import { Link } from "react-router-dom";
import { StatusBadge } from "../../components/ui";
import { tr } from "../../i18n";

export default function TournamentsTable({ tournaments }) {
  if (tournaments.length === 0) {
    return <p className="m-0 px-6 pb-6 text-muted">{tr("ما فيه بطولات للحين. ابدأ بإنشاء أول بطولة.", "No tournaments yet. Start by creating the first one.")}</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-start border-collapse [&_th]:text-start min-w-[620px]">
        <thead>
          <tr className="text-sm text-muted">
            <th className="font-medium px-6 py-3">{tr("البطولة", "Tournament")}</th>
            <th className="font-medium px-6 py-3">{tr("اللعبة", "Game")}</th>
            <th className="font-medium px-6 py-3">{tr("المسجلون", "Registered")}</th>
            <th className="font-medium px-6 py-3">{tr("الحالة", "Status")}</th>
            <th className="px-6 py-3" />
          </tr>
        </thead>
        <tbody>
          {tournaments.map((t) => {
            let action = { to: `/admin/tournaments/${t.id}`, label: tr("إدارة", "Manage") };
            if (t.bracketGenerated) action = { to: `/admin/tournaments/${t.id}/bracket`, label: t.status === "Completed" ? tr("عرض", "View") : tr("البراكت", "Bracket") };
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
                <td className="px-6 py-4 text-end">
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
