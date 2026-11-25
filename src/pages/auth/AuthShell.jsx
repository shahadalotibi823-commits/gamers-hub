// الإطار المشترك لصفحات الدخول والتسجيل واستعادة كلمة المرور
import { Link } from "react-router-dom";
import { LangToggle, Logo } from "../../components/ui";
import { tr } from "../../i18n";

export default function AuthShell({ topText, topLink, topLinkTo, children, side = true }) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-line">
        <nav className="max-w-7xl mx-auto px-4 md:px-6 py-4 flex items-center justify-between gap-4">
          <Logo height={50} />
          <div className="flex items-center gap-4">
            {topText && (
              <span className="text-sm sm:text-[15px] text-muted">
                {topText}{" "}
                <Link to={topLinkTo} className="text-accent font-semibold">
                  {topLink}
                </Link>
              </span>
            )}
            <LangToggle />
          </div>
        </nav>
      </header>
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 py-12 md:py-16 flex flex-wrap items-center gap-16">
        <div className="flex-[1_1_420px] flex justify-center">{children}</div>
        {side && <SidePreview />}
      </main>
    </div>
  );
}

// الجزء الجانبي: براكت توضيحي مثل التصميم
function SidePreview() {
  const box = (rows, glow) => (
    <div className={`rounded-xl overflow-hidden border font-game font-semibold ${glow ? "border-accent shadow-[0_0_24px_rgba(34,211,238,0.18)]" : "border-line"}`}>
      {rows.map(([name, score, win], i) => (
        <div key={i} className={`flex justify-between px-3 py-2 ${i ? "border-t border-line" : ""} ${win ? "bg-primary/20 text-ink" : glow ? "text-ink" : "text-faint"}`}>
          <span>{name}</span>
          <span className={win ? "text-primary-soft" : "text-muted"}>{score}</span>
        </div>
      ))}
    </div>
  );

  return (
    <div className="hidden lg:flex flex-[1_1_520px] flex-col gap-8">
      <div className="flex flex-col gap-3">
        <span className="text-accent font-semibold">{tr("نافس · اثبت مستواك · ينشافك المدراء", "Compete · Prove your level · Get seen by managers")}</span>
        <h2 className="m-0 text-4xl font-bold leading-snug">
          {tr("كل مباراة تلعبها", "Every match you play")}
          <br />
          {tr("تنضاف لسجلّك.", "goes on your record.")}
        </h2>
      </div>
      <div className="bg-surface-2 border border-line rounded-2xl p-7 flex flex-col gap-5">
        <div className="flex justify-between items-center">
          <span className="font-semibold">{tr("بطولة الشتاء للهواة", "Winter Amateur Cup")}</span>
          <span className="rounded-full bg-blue-500/15 text-blue-300 px-3 py-1 text-[13px] font-semibold">{tr("جارية", "Ongoing")}</span>
        </div>
        <div dir="ltr" className="flex items-center gap-5">
          <div className="flex-1 flex flex-col gap-3">
            <span className="text-xs text-muted font-game tracking-wider">ROUND 1</span>
            {box([["ShadowX", 2, true], ["Rayyan07", 0]])}
            {box([["Nova", 1], ["Falcon_SA", 2, true]])}
          </div>
          <svg width="28" height="120" viewBox="0 0 28 120" aria-hidden="true">
            <path d="M0 28 H14 V92 H0 M14 60 H28" fill="none" stroke="#3B4466" strokeWidth="2" />
          </svg>
          <div className="flex-1 flex flex-col gap-3">
            <span className="text-xs text-muted font-game tracking-wider">SEMI-FINAL</span>
            {box([["ShadowX", "–"], ["Falcon_SA", "–"]], true)}
            <span className="text-[13px] text-accent" dir="auto">{tr("الخميس 9:00 م", "Thu 9:00 PM")}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
