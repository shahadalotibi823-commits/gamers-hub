// P-02 البروفايل العام + M-03 بروفايل اللاعب (عرض المدير)
// FR-P2.2 / FR-P9 / FR-M3 / FR-M4
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { describeGame, getContact, getGames, getPlayer, getPlayerHistory } from "../../services/db";
import { placementLabel } from "../../services/bracket";
import { Avatar, Badge, Button, Card, Icon, Spinner, formatDate } from "../../components/ui";

// يحول رابط يوتيوب لرابط يمكن عرضه داخل الصفحة
function youtubeEmbed(url = "") {
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
}

export default function PlayerProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const playerId = id || user?.uid;
  const isOwn = user?.uid === playerId;
  const canSeeContact = isOwn || user?.role === "Admin" || (user?.role === "TeamManager" && user.approvalStatus === "Approved");

  const [data, setData] = useState(null);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      const [player, games] = await Promise.all([getPlayer(playerId), getGames()]);
      if (!player) {
        if (alive) setData({ notFound: true });
        return;
      }
      const [history, contact] = await Promise.all([
        getPlayerHistory(player),
        canSeeContact ? getContact(playerId).catch(() => null) : Promise.resolve(null),
      ]);
      if (alive) setData({ player, games, history, contact });
    }
    load();
    return () => (alive = false);
  }, [playerId, canSeeContact]);

  if (!data) return <Spinner />;
  if (data.notFound) return <Card className="p-10 text-center text-muted">اللاعب غير موجود.</Card>;

  const { player, games, history, contact } = data;
  const finished = history.filter((h) => h.tournament.status === "Completed");
  const firstPlaces = finished.filter((h) => h.registration.finalPlacement === 1).length;
  const wins = history.reduce((s, h) => s + h.wins, 0);
  const played = history.reduce((s, h) => s + h.played, 0);
  const winRate = played ? Math.round((wins / played) * 100) : 0;
  const embed = youtubeEmbed(player.highlightsUrl);

  function copy(text, key) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(""), 2000);
  }

  const contactText = contact
    ? [contact.discord && `Discord: ${contact.discord}`, contact.x && `X: ${contact.x}`, contact.email && `Email: ${contact.email}`].filter(Boolean).join("\n")
    : "";

  return (
    <div className="flex flex-col gap-6">
      {user?.role === "TeamManager" && (
        <Link to="/manager/search" className="text-accent flex items-center gap-1 self-start">
          <Icon name="arrowRight" size={16} /> رجوع لنتائج البحث
        </Link>
      )}

      {/* رأس البروفايل */}
      <div className="rounded-2xl border border-primary/30 bg-gradient-to-l from-primary/15 to-surface p-7 md:p-8 flex flex-wrap items-center justify-between gap-6">
        <div className="flex flex-wrap items-center gap-6">
          <Avatar name={player.gamerTag} size={112} className="rounded-3xl" />
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="m-0 font-game text-4xl font-bold">{player.gamerTag}</h1>
              {player.available && <Badge color="green">متاح للانضمام لفريق</Badge>}
            </div>
            <p className="m-0 text-muted">
              {[player.fullName, player.city, player.age && `${player.age} سنة`].filter(Boolean).join(" · ")}
            </p>
            {player.bio && <p className="m-0 max-w-2xl leading-loose">{player.bio}</p>}
          </div>
        </div>
        {isOwn ? (
          <div className="flex flex-col gap-2">
            <Button to="/me/edit">تعديل البروفايل</Button>
            <Button variant="outline" onClick={() => copy(`${window.location.origin}/players/${playerId}`, "link")}>
              {copied === "link" ? "تم النسخ ✓" : "نسخ رابط البروفايل"}
            </Button>
          </div>
        ) : (
          <div className="flex gap-8 text-center">
            <Stat value={history.length} label="بطولات" color="text-accent" />
            <Stat value={firstPlaces} label="مركز أول" color="text-amber-400" />
            <Stat value={wins} label="مباريات فاز فيها" />
          </div>
        )}
      </div>

      {isOwn && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="بطولات شارك فيها" value={history.length} color="text-accent" />
          <StatCard label="مراكز أولى" value={firstPlaces} color="text-amber-400" />
          <StatCard label="مباريات فاز فيها" value={wins} extra={played ? `/ ${played}` : ""} />
          <StatCard label="نسبة الفوز" value={`${winRate}%`} color="text-green-400" />
        </div>
      )}

      <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
        {/* نتائج البطولات */}
        <Card className="p-6 flex flex-col gap-4">
          <h2 className="m-0 text-xl font-bold">نتائج البطولات</h2>
          {history.length === 0 && <p className="m-0 text-muted">ما شارك في بطولات للحين.</p>}
          {history.map(({ tournament: t, registration: r }) => {
            const place = r.finalPlacement;
            const running = t.status !== "Completed";
            return (
              <div key={t.id} className="flex items-center justify-between gap-4 rounded-xl bg-bg px-4 py-4">
                <div className="flex items-center gap-4">
                  <span className={`h-11 w-11 grid place-items-center rounded-full border font-game font-bold ${place === 1 ? "border-amber-500 text-amber-400 bg-amber-500/10" : running ? "border-blue-400 text-blue-300" : "border-line text-muted"}`}>
                    {running ? <Icon name="clock" size={18} /> : place || "—"}
                  </span>
                  <div>
                    <div className="font-bold">{t.name}</div>
                    <div className="text-sm text-muted">
                      {t.gameName} · {running ? "جارية الحين" : formatDate(t.startDate)}
                    </div>
                  </div>
                </div>
                <span className={`font-bold ${place === 1 ? "text-amber-400" : running ? "text-blue-300" : place === 2 ? "" : "text-muted"}`}>
                  {running ? (place ? placementLabel(place) : "مستمر") : placementLabel(place) || "—"}
                </span>
              </div>
            );
          })}
        </Card>

        <div className="flex flex-col gap-6">
          {/* الألعاب والرانك */}
          <Card className="p-6 flex flex-col gap-3">
            <h2 className="m-0 text-xl font-bold">الألعاب والرانك</h2>
            {player.games.length === 0 && <p className="m-0 text-muted">ما أضاف ألعاب للحين.</p>}
            {player.games.map((g) => {
              const d = describeGame(games, g.gameId, g.rankId);
              return (
                <div key={g.gameId} className="flex items-center justify-between rounded-xl bg-bg px-4 py-3">
                  <span className="font-game font-bold text-lg">{d.gameName}</span>
                  <Badge>{d.rankName}</Badge>
                </div>
              );
            })}
          </Card>

          {/* بيانات التواصل — للمدير المعتمد فقط (FR-M4) */}
          {canSeeContact && contact && !isOwn ? (
            <Card className="p-6 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="m-0 text-xl font-bold">بيانات التواصل</h2>
                <Badge color="green">للمدراء المعتمدين</Badge>
              </div>
              {contactText ? (
                <>
                  {contact.discord && <ContactRow label="Discord" value={contact.discord} />}
                  {contact.x && <ContactRow label="X" value={contact.x} />}
                  {contact.email && <ContactRow label="البريد" value={contact.email} />}
                  <Button onClick={() => copy(contactText, "contact")}>{copied === "contact" ? "تم النسخ ✓" : "نسخ بيانات التواصل"}</Button>
                </>
              ) : (
                <p className="m-0 text-muted">اللاعب ما أضاف بيانات تواصل.</p>
              )}
            </Card>
          ) : (
            !canSeeContact && (
              <div className="rounded-2xl border border-dashed border-line p-5 flex items-center gap-3 text-muted text-sm leading-loose">
                <Icon name="lock" size={20} className="shrink-0" />
                بيانات التواصل مخفية، وتظهر فقط لمدراء الفرق المعتمدين.
              </div>
            )
          )}

          {/* الهايلايت */}
          {player.highlightsUrl && (
            <Card className="p-6 flex flex-col gap-4">
              <h2 className="m-0 text-xl font-bold">الهايلايت</h2>
              {embed ? (
                <iframe src={embed} title="الهايلايت" className="w-full aspect-video rounded-xl border border-line" allowFullScreen />
              ) : (
                <a href={player.highlightsUrl} target="_blank" rel="noreferrer" className="aspect-video rounded-xl border border-line bg-bg grid place-items-center">
                  <span className="h-14 w-14 rounded-full bg-primary/30 grid place-items-center text-white">
                    <Icon name="play" />
                  </span>
                </a>
              )}
              <a href={player.highlightsUrl} target="_blank" rel="noreferrer" className="h-11 rounded-xl border border-accent text-accent font-semibold grid place-items-center">
                مشاهدة المقطع
              </a>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ value, label, color = "" }) {
  return (
    <div>
      <div className={`font-game font-bold text-4xl ${color}`}>{value}</div>
      <div className="text-sm text-muted">{label}</div>
    </div>
  );
}

function StatCard({ label, value, extra, color = "" }) {
  return (
    <Card className="p-6">
      <div className="text-sm text-muted">{label}</div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className={`font-game font-bold text-4xl ${color}`}>{value}</span>
        {extra && <span className="font-game text-muted">{extra}</span>}
      </div>
    </Card>
  );
}

function ContactRow({ label, value }) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-bg px-4 py-3">
      <span className="text-muted">{label}</span>
      <span dir="ltr" className="font-game font-bold">
        {value}
      </span>
    </div>
  );
}
