// G-02 الصفحة الرئيسية
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listTournaments, effectiveStatus } from "../services/db";
import TournamentCard from "../components/TournamentCard";
import { Button, Card, Icon, Logo } from "../components/ui";

const STEPS = [
  { n: "01", title: "أنشئ ملفك", text: "أضف ألعابك ورانكك في كل لعبة، وروابط أفضل لقطاتك، ووسيلة التواصل معك." },
  { n: "02", title: "نافس في البطولات", text: "سجّل في البطولات المفتوحة، تابع جدول مبارياتك، وتقدّم في شجرة الإقصاء." },
  { n: "03", title: "اظهر موهبتك", text: "نتائجك تظهر على ملفك تلقائيًا، ومدراء الفرق يوصلون لك بالبحث حسب اللعبة والرانك." },
];

export default function Home() {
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
            <span className="h-2 w-2 rounded-full bg-accent" /> منصة اكتشاف مواهب الرياضات الإلكترونية
          </span>
          <h1 className="m-0 text-5xl md:text-6xl font-bold leading-tight">
            موهبتك تستحق <br />
            <span className="text-accent">الفرصة.</span>
          </h1>
          <p className="m-0 text-lg text-muted leading-loose max-w-lg">
            أنشئ ملفك كلاعب، نافس في بطولات منظمة، ودع نتائجك الحقيقية تتحدث عنك أمام مدراء الفرق. بدون متابعين، بدون واسطة.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button to="/register?type=Player" className="h-12 px-7">
              سجّل كلاعب <Icon name="arrowLeft" />
            </Button>
            <Button variant="accent" to="/register?type=TeamManager" className="h-12 px-7">
              أنا مدير فريق
            </Button>
          </div>
        </div>
        <div className="relative p-3">
          <span className="absolute top-0 right-0 h-16 w-16 border-t-2 border-r-2 border-accent rounded-tr-md" />
          <span className="absolute bottom-0 left-0 h-16 w-16 border-b-2 border-l-2 border-primary rounded-bl-md" />
          <img src="/hero.jpg" alt="ساحة بطولة رياضات إلكترونية" className="w-full rounded-2xl border border-line shadow-[0_24px_60px_rgba(0,0,0,0.45)]" />
        </div>
      </section>

      {/* البطولات الحالية */}
      <section className="flex flex-col gap-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-accent text-sm font-semibold">البطولات الحالية</span>
            <h2 className="m-0 mt-2 text-3xl font-bold">نافس الحين أو تابع النتيجة</h2>
          </div>
          <Link to="/tournaments" className="text-accent flex items-center gap-1">
            عرض كل البطولات <Icon name="arrowLeft" size={16} />
          </Link>
        </div>
        {tournaments.length === 0 ? (
          <Card className="p-8 text-center text-muted">ما فيه بطولات مفتوحة حاليًا، تابعنا قريب.</Card>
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
          <span className="text-accent text-sm font-semibold">كيف تعمل المنصة</span>
          <h2 className="m-0 mt-2 text-3xl font-bold">ثلاث خطوات بين موهبتك والفريق</h2>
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
          title="للاعبين"
          items={["ملف احترافي موحد بدل منشورات متفرقة", "بطولات مجانية بجدول ونتائج تلقائية", "فرصة عادلة مبنية على الأداء"]}
          action={<Button to="/register?type=Player">ابدأ كلاعب</Button>}
        />
        <AudienceCard
          icon="search"
          accent
          title="لمدراء الفرق"
          items={["بحث وفلترة حسب اللعبة والرانك", "نتائج بطولات حقيقية على كل ملف", "وسائل تواصل للمدراء الموثّقين فقط"]}
          action={<Button variant="accent" to="/register?type=TeamManager">سجّل كمدير فريق</Button>}
        />
      </section>

      <footer className="border-t border-line pt-10 flex flex-col gap-8">
        <div className="flex flex-wrap justify-between gap-8">
          <div className="max-w-sm flex flex-col gap-3">
            <Logo />
            <p className="m-0 text-sm text-muted leading-loose">
              منصة رياضات إلكترونية مبنية للمجتمع، تجمع الفرق واللاعبين ومنظمي البطولات.
            </p>
          </div>
          <div className="flex gap-14 text-sm">
            <div className="flex flex-col gap-3">
              <strong>المنصة</strong>
              <Link to="/tournaments" className="text-muted">البطولات</Link>
              <Link to="/players" className="text-muted">اللاعبون</Link>
            </div>
            <div className="flex flex-col gap-3">
              <strong>روابط مفيدة</strong>
              <Link to="/register" className="text-muted">إنشاء حساب</Link>
              <Link to="/login" className="text-muted">تسجيل الدخول</Link>
            </div>
          </div>
        </div>
        <p className="m-0 border-t border-line pt-6 text-sm text-muted">
          © Gamers Hub 2026 — مشروع تخرج، الكلية التطبيقية، جامعة الإمام محمد بن سعود الإسلامية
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
