// كل البطولات (للأدمن)
import { useEffect, useState } from "react";
import { listTournaments, syncTournaments } from "../../services/db";
import TournamentsTable from "./TournamentsTable";
import { Button, Card, Icon, PageTitle, Spinner, Tabs } from "../../components/ui";

const FILTERS = {
  all: () => true,
  active: (t) => ["Open", "Closed", "In Progress"].includes(t.status),
  done: (t) => ["Completed", "Cancelled"].includes(t.status),
};

export default function AdminTournaments() {
  const [tournaments, setTournaments] = useState(null);
  const [tab, setTab] = useState("active");

  useEffect(() => {
    listTournaments().then(syncTournaments).then(setTournaments);
  }, []);

  if (!tournaments) return <Spinner />;

  return (
    <div>
      <PageTitle title="البطولات">
        <Button to="/admin/tournaments/new">
          <Icon name="plus" /> إنشاء بطولة
        </Button>
      </PageTitle>
      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: "active", label: "النشطة", count: tournaments.filter(FILTERS.active).length },
          { id: "done", label: "المنتهية والملغاة", count: tournaments.filter(FILTERS.done).length },
          { id: "all", label: "الكل", count: tournaments.length },
        ]}
      />
      <Card className="overflow-hidden pt-2">
        <TournamentsTable tournaments={tournaments.filter(FILTERS[tab])} />
      </Card>
    </div>
  );
}
