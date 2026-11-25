// G-02 الصفحة الرئيسية
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listTournaments, effectiveStatus } from "../services/db";
import TournamentCard from "../components/TournamentCard";
import { useAuth } from "../context/AuthContext";
import { Button, Card, Icon, Logo } from "../components/ui";
import { tr } from "../i18n";

const STEPS = [
  { n: "01", title: tr("أنشئ ملفك", "Build your profile"), text: tr("أضف ألعابك ورانكك في كل لعبة، وروابط أفضل لقطاتك، ووسيلة التواصل معك.", "Add your games and rank in each, links to your best highlights, and how to reach you.") },
  { n: "02", title: tr("نافس في البطولات", "Compete in tournaments"), text: tr("سجّل في البطولات المفتوحة، تابع جدول مبارياتك، وتقدّم في شجرة الإقصاء.", "Register for open tournaments, follow your match schedule, and advance through the bracket.") },
  { n: "03", title: tr("اظهر موهبتك", "Get noticed"), text: tr("نتائجك تظهر على ملفك تلقائيًا، ومدراء الفرق يوصلون لك بالبحث حسب اللعبة والرانك.", "Your results appear on your profile automatically, and team managers find you by game and rank.") },
];

export default function Home() {
  const { user } = useAuth();
  const [tournaments, setTournaments] = useState([]);

  useEffect(() => {
    listTournaments()
      .then((list) => {
        // نعرض المفتوحة والجارية أول، وبحد أقصى 3
        const visible = list.filter((t) => ["Open", "In Progress"].includes(effectiveStatus(t)));
        visible.sort((a, b) => (effectiveStatus(a) === "Open" ? -1 : 1) - (effectiveStatus(b) === "Open" ? -1 : 1));
        setTournaments(visible.slice(0, 3));
      })
      .catch(() => setTournaments([]));
  }, []);

  return (
    <div className="flex flex-col gap-24">
      {/* الواجهة الرئيسية */}
      <section className="grid md:grid-cols-2 gap-12 items-center pt-6">
        <div className="flex flex-col gap-6">
          <span className="self-start flex items-center gap-2 rounded-full border border-accent/40 bg-accent/5 px-4 py-1.5 text-sm text-accent">
            <span className="h-2 w-2 rounded-full bg-accent" /> {tr("منصة اكتشاف مواهب الرياضات الإلكترونية", "An esports talent discovery platform")}
          </span>
          <h1 className="m-0 text-5xl md:text-6xl font-bold leading-tight">
            {tr("موهبتك تستحق", "Your talent deserves")} <br />
            <span className="text-accent">{tr("الفرصة.", "a chance.")}</span>
          </h1>
          <p className="m-0 text-lg text-muted leading-loose max-w-lg">
            {tr("أنشئ ملفك كلاعب، نافس في بطولات منظمة، ودع نتائجك الحقيقية تتحدث عنك أمام مدراء الفرق. بدون متابعين، بدون واسطة.", "Build your player profile, compete in organized tournaments, and let your real results speak for you in front of team managers. No followers needed, no connections needed.")}
          </p>
          {/* أزرار التسجيل تظهر للزوار فقط */}
          {!user && (
          <div className="flex flex-wrap gap-3">
            <Button to="/register?type=Player" className="h-12 px-7">
              {tr("سجّل كلاعب", "Sign up as a player")} <Icon name="arrowLeft" />
            </Button>
            <Button variant="accent" to="/register?type=TeamManager" className="h-12 px-7">
              {tr("أنا مدير فريق", "I'm a team manager")}
            </Button>
          </div>
          )}
        </div>
        <div className="relative p-3">
          <span className="absolute top-0 start-0 h-16 w-16 border-t-2 border-s-2 border-accent rounded-ss-md" />
          <span className="absolute bottom-0 end-0 h-16 w-16 border-b-2 border-e-2 border-primary rounded-ee-md" />
          <img src="/hero.jpg" alt={tr("ساحة بطولة رياضات إلكترونية", "Esports tournament arena")} className="w-full rounded-2xl border border-line shadow-[0_24px_60px_rgba(0,0,0,0.45)]" />
        </div>
      </section>

      {/* البطولات الحالية */}
      <section className="flex flex-col gap-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-accent text-sm font-semibold">{tr("البطولات الحالية", "Current tournaments")}</span>
            <h2 className="m-0 mt-2 text-3xl font-bold">{tr("نافس الحين أو تابع النتيجة", "Compete now or follow the results")}</h2>
          </div>
          <Link to="/tournaments" className="text-accent flex items-center gap-1">
            {tr("عرض كل البطولات", "View all tournaments")} <Icon name="arrowLeft" size={16} />
          </Link>
        </div>
        {tournaments.length === 0 ? (
          <Card className="p-8 text-center text-muted">{tr("ما فيه بطولات مفتوحة حاليًا، تابعنا قريب.", "No open tournaments right now, check back soon.")}</Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {tournaments.map((t) => (
              <TournamentCard key={t.id} tournament={t} />
            ))}
          </div>
        )}
      </section>

      {/* كيف تعمل المنصة */}
      <section className="flex flex-col gap-8 border-t border-line pt-16">
        <div>
          <span className="text-accent text-sm font-semibold">{tr("كيف تعمل المنصة", "How it works")}</span>
          <h2 className="m-0 mt-2 text-3xl font-bold">{tr("ثلاث خطوات بين موهبتك والفريق", "Three steps between your talent and a team")}</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {STEPS.map((s) => (
            <Card key={s.n} className="p-7 flex flex-col gap-3">
              <span className="font-game font-bold text-4xl text-accent">{s.n}</span>
              <h3 className="m-0 text-xl font-bold">{s.title}</h3>
              <p className="m-0 text-muted text-sm leading-loose">{s.text}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* للاعبين ولمدراء الفرق */}
      <section className="grid md:grid-cols-2 gap-5">
        <AudienceCard
          icon="gamepad"
          title={tr("للاعبين", "For Players")}
          items={[tr("ملف احترافي موحد بدل منشورات متفرقة", "One professional profile instead of scattered posts"), tr("بطولات مجانية بجدول ونتائج تلقائية", "Free tournaments with automatic brackets and results"), tr("فرصة عادلة مبنية على الأداء", "A fair chance based on performance")]}
          action={<Button to="/register?type=Player">{tr("ابدأ كلاعب", "Start as a player")}</Button>}
        />
        <AudienceCard
          icon="search"
          accent
          title={tr("لمدراء الفرق", "For Team Managers")}
          items={[tr("بحث وفلترة حسب اللعبة والرانك", "Search and filter by game and rank"), tr("نتائج بطولات حقيقية على كل ملف", "Real tournament results on every profile"), tr("وسائل تواصل للمدراء الموثّقين فقط", "Contact details for verified managers only")]}
          action={<Button variant="accent" to="/register?type=TeamManager">{tr("سجّل كمدير فريق", "Sign up as a team manager")}</Button>}
        />
      </section>

      <footer className="border-t border-line pt-10 flex flex-col gap-8">
        <div className="flex flex-wrap justify-between gap-8">
          <div className="max-w-sm flex flex-col gap-3">
            <Logo />
            <p className="m-0 text-sm text-muted leading-loose">
              {tr("منصة رياضات إلكترونية مبنية للمجتمع، تجمع الفرق واللاعبين ومنظمي البطولات.", "A community-built esports platform bringing together teams, players and tournament organizers.")}
            </p>
          </div>
          <div className="flex gap-14 text-sm">
            <div className="flex flex-col gap-3">
              <strong>{tr("المنصة", "Platform")}</strong>
              <Link to="/tournaments" className="text-muted">{tr("البطولات", "Tournaments")}</Link>
              <Link to="/players" className="text-muted">{tr("اللاعبون", "Players")}</Link>
            </div>
            <div className="flex flex-col gap-3">
              <strong>{tr("روابط مفيدة", "Useful links")}</strong>
              <Link to="/register" className="text-muted">{tr("إنشاء حساب", "Sign up")}</Link>
              <Link to="/login" className="text-muted">{tr("تسجيل الدخول", "Log in")}</Link>
            </div>
          </div>
        </div>
        <p className="m-0 border-t border-line pt-6 text-sm text-muted">
          {tr("© Gamers Hub 2026 — مشروع تخرج، الكلية التطبيقية، جامعة الإمام محمد بن سعود الإسلامية", "© Gamers Hub 2026 — Graduation project, Applied College, Imam Mohammad Ibn Saud Islamic University")}
        </p>
      </footer>
    </div>
  );
}

function AudienceCard({ icon, title, items, action, accent }) {
  return (
    <Card className="p-8 flex flex-col gap-5">
      <span className={`h-12 w-12 grid place-items-center rounded-xl ${accent ? "bg-accent/15 text-accent" : "bg-primary/20 text-primary-soft"}`}>
        <Icon name={icon} size={22} />
      </span>
      <h3 className="m-0 text-2xl font-bold">{title}</h3>
      <ul className="m-0 p-0 list-none flex flex-col gap-3 text-muted">
        {items.map((it) => (
          <li key={it} className="flex items-center gap-2">
            <Icon name="check" size={16} className="text-accent" /> {it}
          </li>
        ))}
      </ul>
      <div>{action}</div>
    </Card>
  );
}
