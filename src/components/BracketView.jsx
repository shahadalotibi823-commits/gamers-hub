import { globalMatchNumber, roundNameEn } from "../services/bracket";
import { Icon, formatDate, formatTime, toDate } from "./ui";
import { tr } from "../i18n";

// عرض البراكت: يستخدمه الأدمن (مع الضغط على المباراة) واللاعبين (عرض فقط)
export default function BracketView({ tournament, matches, onMatchClick, highlightId }) {
  const total = tournament.totalRounds;
  const playersCount = tournament.bracketPlayers || tournament.registeredCount;
  const rounds = Array.from({ length: total }, (_, i) =>
    matches.filter((m) => m.roundNumber === i + 1).sort((a, b) => a.matchNumber - b.matchNumber),
  );
  const final = rounds[total - 1]?.[0];
  const champion = final?.status === "Completed" ? (final.winnerId === final.player1Id ? final.player1Name : final.player2Name) : null;

  const label = (m) => `M${globalMatchNumber(m, total, playersCount)}`;
  const sourceLabel = (m, slot) => {
    // "Winner M2" للخانة اللي تنتظر نتيجة المباراة السابقة
    const prevNumber = slot === "player1" ? m.matchNumber * 2 - 1 : m.matchNumber * 2;
    return `Winner ${label({ roundNumber: m.roundNumber - 1, matchNumber: prevNumber })}`;
  };

  return (
    <div dir="ltr" className="overflow-x-auto">
      <div className="flex gap-12 min-w-max p-2">
        {rounds.map((list, i) => (
          <div key={i} className="flex flex-col w-60">
            <div className="text-center text-xs tracking-[3px] text-muted font-game font-semibold mb-4">
              {roundNameEn(i + 1, total)}
            </div>
            <div className="flex-1 flex flex-col justify-around gap-6">
              {list.map((m) => (
                <MatchBox
                  key={m.id}
                  match={m}
                  label={label(m)}
                  isFinal={i === total - 1}
                  highlight={m.player1Id === highlightId || m.player2Id === highlightId}
                  source={(slot) => sourceLabel(m, slot)}
                  onClick={onMatchClick && m.status !== "Bye" ? () => onMatchClick(m) : null}
                />
              ))}
            </div>
          </div>
        ))}

        <div className="flex flex-col items-center justify-center gap-3 w-36">
          <div className="h-20 w-20 rounded-full grid place-items-center border border-amber-500/60 bg-amber-500/10 text-amber-400">
            <Icon name="trophy" size={34} />
          </div>
          <span className="font-game font-bold tracking-[2px] text-sm text-muted">CHAMPION</span>
          {champion && <span className="font-game font-bold text-lg text-amber-400">{champion}</span>}
        </div>
      </div>
    </div>
  );
}

function MatchBox({ match: m, label, isFinal, highlight, source, onClick }) {
  const [s1, s2] = (m.result || "").split("-").map((x) => x?.trim());
  const isBye = m.status === "Bye";
  const done = m.status === "Completed";
  const hasDate = !!m.matchDate;
  const today = hasDate && toDate(m.matchDate).toDateString() === new Date().toDateString();

  const row = (slot, score) => {
    const id = m[`${slot}Id`];
    const name = m[`${slot}Name`];
    const won = (done || isBye) && id && m.winnerId === id;
    if (isBye && !id) {
      return <div className="px-3 py-2.5 italic text-faint border-dashed">BYE</div>;
    }
    return (
      <div className={`flex justify-between px-3 py-2.5 font-game font-semibold ${won ? "bg-primary/20 text-ink" : done ? "text-faint" : id ? "text-ink" : "text-muted"}`}>
        <span>{name || (m.roundNumber > 1 ? source(slot) : "TBD")}</span>
        <span className={won ? "text-primary-soft" : "text-muted"}>{isBye || m.result === "W/O" ? (won ? "W" : "") : done ? score ?? "" : "–"}</span>
      </div>
    );
  };

  let footer;
  if (isBye) footer = <span className="text-muted" dir="auto">{tr("تأهل تلقائي", "Auto-advanced")}</span>;
  else if (done) footer = <span className="text-muted" dir="auto">{tr("انتهت", "Finished")}</span>;
  else if (!m.player1Id || !m.player2Id) footer = <span className="text-muted" dir="auto">{tr("بانتظار النتيجة", "Awaiting result")}</span>;
  else if (hasDate) footer = <span className="text-accent" dir="auto">{today ? tr(`اليوم ${formatTime(m.matchDate)}`, `Today ${formatTime(m.matchDate)}`) : formatDate(m.matchDate, true)}</span>;
  else footer = <span className="text-amber-400" dir="auto">{tr("بدون موعد", "Not scheduled")}</span>;

  const border = highlight || (hasDate && !done) ? "border-accent shadow-[0_0_24px_rgba(34,211,238,0.15)]" : isFinal ? "border-amber-500/60" : "border-line";

  return (
    <div
      onClick={onClick || undefined}
      className={`rounded-xl border overflow-hidden bg-surface-2 divide-y divide-line ${border} ${onClick ? "cursor-pointer hover:border-primary" : ""}`}
    >
      {row("player1", s1)}
      {row("player2", s2)}
      <div className="flex justify-between px-3 py-1.5 text-xs bg-bg/40">
        <span className="text-muted">{label}</span>
        {footer}
      </div>
    </div>
  );
}
