/* eslint-disable react-refresh/only-export-components */
// مكونات صغيرة مشتركة بين كل الصفحات (حسب الـ Style Guide)
import { Link } from "react-router-dom";
import { isEn, locale, setLang, tr } from "../i18n";

// ---------- الأزرار ----------
const BUTTON_STYLES = {
  primary: "bg-primary text-white hover:bg-violet-500",
  outline: "border border-line text-ink hover:bg-surface",
  accent: "border border-accent text-accent hover:bg-accent/10",
  danger: "bg-red-600 text-white hover:bg-red-500",
  "danger-outline": "border border-red-500/60 text-red-400 hover:bg-red-500/10",
  success: "bg-green-600 text-white hover:bg-green-500",
  ghost: "text-muted hover:text-ink",
};

export function Button({ variant = "primary", to, className = "", children, ...props }) {
  const cls = `inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl font-semibold text-[15px] transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${BUTTON_STYLES[variant]} ${className}`;
  if (to) {
    return (
      <Link to={to} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} {...props}>
      {children}
    </button>
  );
}

// ---------- الكروت ----------
export function Card({ className = "", children }) {
  return (
    <div className={`bg-surface border border-line rounded-2xl ${className}`}>{children}</div>
  );
}

// ---------- حقل مع عنوان ورسالة خطأ ----------
export function Field({ label, error, hint, children, className = "", group = false }) {
  // group: لما يكون داخل الحقل أكثر من زر (مثل أزرار العدد) نستخدم div بدل label
  const Tag = group ? "div" : "label";
  return (
    <Tag className={`flex flex-col gap-2 ${className}`}>
      {label && <span className="text-sm font-semibold">{label}</span>}
      {children}
      {error && (
        <span className="flex items-center gap-1 text-[13px] text-red-400">
          <Icon name="alert" size={14} /> {error}
        </span>
      )}
      {hint && !error && <span className="text-[13px] text-faint">{hint}</span>}
    </Tag>
  );
}

// ---------- رسائل التنبيه ----------
const ALERT_STYLES = {
  error: "border-red-500/50 bg-red-500/10 text-red-300",
  warning: "border-amber-500/50 bg-amber-500/10 text-amber-300",
  info: "border-blue-500/40 bg-blue-500/10 text-blue-200",
  success: "border-green-500/40 bg-green-500/10 text-green-300",
};

export function Alert({ type = "error", title, children, className = "" }) {
  const icon = type === "warning" ? "lock" : type === "success" ? "check" : type === "info" ? "info" : "alert";
  return (
    <div className={`flex items-start gap-3 rounded-xl border px-5 py-4 text-[15px] ${ALERT_STYLES[type]} ${className}`}>
      <Icon name={icon} size={20} className="mt-0.5 shrink-0" />
      <p className="m-0 leading-relaxed">
        {title && <strong className="font-bold">{title} </strong>}
        {children}
      </p>
    </div>
  );
}

// ---------- الشارات (Badges) ----------
const BADGE_STYLES = {
  green: "bg-green-500/15 text-green-400",
  blue: "bg-blue-500/15 text-blue-300",
  amber: "bg-amber-500/15 text-amber-400",
  red: "bg-red-500/15 text-red-400",
  gray: "bg-gray-500/20 text-gray-400",
  purple: "bg-primary/25 text-primary-soft",
  cyan: "bg-accent/15 text-accent",
};

// wrap: يسمح للنص ينزل لسطر ثاني بدل ما يطلع برا البطاقة
export function Badge({ color = "purple", className = "", wrap = false, children }) {
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-[13px] font-semibold ${wrap ? "text-center max-w-full leading-snug" : "whitespace-nowrap"} ${BADGE_STYLES[color]} ${className}`}>
      {children}
    </span>
  );
}

// حالة البطولة (FR-A7)
export const TOURNAMENT_STATUS = {
  Open: { label: tr("مفتوح", "Open"), color: "green" },
  Closed: { label: tr("مغلق", "Closed"), color: "amber" },
  "In Progress": { label: tr("جارية", "Ongoing"), color: "blue" },
  Completed: { label: tr("منتهية", "Completed"), color: "gray" },
  Cancelled: { label: tr("ملغاة", "Cancelled"), color: "red" },
};

export function StatusBadge({ status }) {
  const s = TOURNAMENT_STATUS[status] || { label: status, color: "gray" };
  return <Badge color={s.color}>{s.label}</Badge>;
}

// ---------- صورة اللاعب (الحروف الأولى بلون ثابت لكل اسم) ----------
const AVATAR_COLORS = ["#7C3AED", "#0E7490", "#C2410C", "#BE185D", "#4D7C0F", "#0F766E", "#6D28D9", "#9A3412"];

export function initials(name = "") {
  const clean = name.replace(/[^A-Za-z0-9؀-ۿ ]/g, "").trim();
  if (!clean) return "?";
  const parts = clean.split(/\s+/);
  if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

export function Avatar({ name = "", size = 56, className = "" }) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <div
      className={`grid place-items-center rounded-2xl font-game font-bold text-white shrink-0 ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.38, background: AVATAR_COLORS[hash % AVATAR_COLORS.length] }}
    >
      {initials(name)}
    </div>
  );
}

// ---------- شريط التقدم (عدد المسجلين) ----------
export function Progress({ value, max, color = "bg-accent" }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-1.5 rounded-full bg-line overflow-hidden">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Spinner({ text = tr("جاري التحميل...", "Loading...") }) {
  return (
    <div className="flex items-center justify-center gap-3 py-20 text-muted">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-primary" />
      {text}
    </div>
  );
}

export function PageTitle({ title, subtitle, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
      <div>
        <h1 className="m-0 text-3xl md:text-4xl font-bold">{title}</h1>
        {subtitle && <p className="mt-2 mb-0 text-muted">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="flex gap-2 mb-6 overflow-x-auto overflow-y-hidden scroll-clean shadow-[inset_0_-1px_0_var(--color-line)]">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onChange(t.id)}
          className={`px-5 py-3 font-semibold whitespace-nowrap border-b-2 cursor-pointer ${
            active === t.id ? "border-primary text-ink" : "border-transparent text-muted hover:text-ink"
          }`}
        >
          {t.label}
          {t.count !== undefined && <span className="ms-1 text-muted">({t.count})</span>}
        </button>
      ))}
    </div>
  );
}

// ---------- الأيقونات ----------
const ICONS = {
  alert: <><circle cx="12" cy="12" r="9" /><path d="M12 8v4M12 16h.01" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>,
  check: <path d="M5 12l5 5L20 7" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 018 0v3" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z" /></>,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <><path d="M3 3l18 18M10.6 6.1A10 10 0 0112 6c6.5 0 10 6 10 6a17 17 0 01-3 3.7M6.6 6.6C3.9 8.3 2 12 2 12s3.5 7 10 7a9.6 9.6 0 004.4-1" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>,
  grid: <><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></>,
  trophy: <><path d="M8 4h8v5a4 4 0 01-8 0V4zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M9 20h6" /></>,
  userCheck: <><circle cx="9" cy="8" r="4" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 11l2 2 4-4" /></>,
  gamepad: <><rect x="3" y="7" width="18" height="10" rx="4" /><path d="M8 10v4M6 12h4M15 11h.01M17 13h.01" /></>,
  logout: <><path d="M14 4h4a2 2 0 012 2v12a2 2 0 01-2 2h-4M10 16l-4-4 4-4M6 12h10" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  trash: <><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></>,
  play: <path d="M8 5l11 7-11 7V5z" fill="currentColor" />,
  arrowLeft: <path d="M19 12H5M11 6l-6 6 6 6" />,
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  warning: <><path d="M12 4l9 16H3L12 4z" /><path d="M12 10v4M12 17h.01" /></>,
};

// الأسهم تنعكس في الإنجليزي (LTR)
const FLIP = { arrowLeft: "arrowRight", arrowRight: "arrowLeft" };

export function Icon({ name, size = 18, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {ICONS[isEn ? FLIP[name] || name : name]}
    </svg>
  );
}

// زر تبديل اللغة (يظهر في كل الصفحات)
export function LangToggle() {
  return (
    <button
      type="button"
      onClick={() => setLang(isEn ? "ar" : "en")}
      title={tr("Switch to English", "التبديل للعربي")}
      className="h-10 px-3 inline-flex items-center gap-2 rounded-xl border border-line text-muted hover:text-ink cursor-pointer text-sm font-semibold whitespace-nowrap"
    >
      <Icon name="globe" size={16} />
      {isEn ? "عربي" : "English"}
    </button>
  );
}

export function Logo({ height = 46 }) {
  return (
    <Link to="/" className="flex items-center">
      <img src="/logo.png" alt="Gamers Hub" style={{ height }} className="w-auto block" />
    </Link>
  );
}

// ---------- تنسيق التواريخ بالعربي ----------
export function toDate(value) {
  if (!value) return null;
  if (value.toDate) return value.toDate(); // Firestore Timestamp
  return new Date(value);
}

export function formatDate(value, withTime = false) {
  const d = toDate(value);
  if (!d) return "—";
  const opts = { day: "numeric", month: "long" };
  if (withTime) Object.assign(opts, { hour: "numeric", minute: "2-digit" });
  return d.toLocaleString(locale, opts);
}

export function formatTime(value) {
  const d = toDate(value);
  if (!d) return "—";
  return d.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
}
