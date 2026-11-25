// عرض البراكت للاعبين والزوار (بدون تعديل)
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getMatches, getTournament } from "../../services/db";
import BracketView from "../../components/BracketView";
import { Card, Icon, Spinner, StatusBadge } from "../../components/ui";
import { tr } from "../../i18n";

export default function BracketPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);

  useEffect(() => {
    Promise.all([getTournament(id), getMatches(id)]).then(([t, matches]) => setData({ t, matches }));
  }, [id]);

  if (!data) return <Spinner />;
  const { t, matches } = data;
  if (!t) return <Card className="p-10 text-center text-muted">{tr("البطولة غير موجودة.", "Tournament not found.")}</Card>;

  return (
    <div className="flex flex-col gap-6">
      <Link to={`/tournaments/${id}`} className="text-accent flex items-center gap-1 self-start">
        <Icon name="arrowRight" size={16} /> {tr("تفاصيل البطولة", "Tournament details")}
      </Link>
      <div className="flex items-center gap-3">
        <h1 className="m-0 text-4xl font-bold">{t.name}</h1>
        <StatusBadge status={t.status} />
      </div>
      <Card className="p-6">
        {matches.length ? (
          <BracketView tournament={t} matches={matches} highlightId={user?.uid} />
        ) : (
          <p className="m-0 text-muted text-center py-10">{tr("البراكت يتولد بعد إغلاق التسجيل.", "The bracket is generated after registration closes.")}</p>
        )}
      </Card>
    </div>
  );
}
