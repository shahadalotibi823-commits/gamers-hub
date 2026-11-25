import { useState } from "react";
import { Link, NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import { useAuth, homeFor } from "../context/AuthContext";
import { Avatar, Button, Icon, LangToggle, Logo, Spinner } from "./ui";
import { tr } from "../i18n";

/* ---------- حماية الصفحات حسب الدور (NFR6) ---------- */
export function ProtectedRoute({ roles, requireApproved = false }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user)} replace />;
  // المدير غير المعتمد ما يدخل البحث (FR-A8.1)
  if (requireApproved && user.role === "TeamManager" && user.approvalStatus !== "Approved") {
    return <Navigate to="/manager/status?blocked=1" replace />;
  }
  return <Outlet />;
}

/* ---------- شريط التنقل العلوي ---------- */
const HOME_LINK = { to: "/", label: tr("الرئيسية", "Home"), end: true };

const NAV_LINKS = {
  guest: [
    HOME_LINK,
    { to: "/tournaments", label: tr("البطولات", "Tournaments") },
    { to: "/players", label: tr("اللاعبون", "Players") },
  ],
  Player: [
    HOME_LINK,
    { to: "/tournaments", label: tr("البطولات", "Tournaments") },
    { to: "/players", label: tr("اللاعبون", "Players") },
    { to: "/my-tournaments", label: tr("بطولاتي", "My Tournaments") },
    { to: "/me", label: tr("بروفايلي", "My Profile") },
  ],
  TeamManager: [
    HOME_LINK,
    { to: "/manager/search", label: tr("البحث عن لاعبين", "Find Players") },
    { to: "/tournaments", label: tr("البطولات", "Tournaments") },
    { to: "/manager/status", label: tr("حالة الطلب", "Request status") },
  ],
  Admin: [
    HOME_LINK,
    { to: "/admin", label: tr("لوحة التحكم", "Dashboard") },
    { to: "/tournaments", label: tr("البطولات", "Tournaments") },
  ],
};

const ROLE_LABEL = { Player: tr("لاعب", "Player"), TeamManager: tr("مدير فريق", "Team manager"), Admin: tr("الأدمن", "Admin") };

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const links = NAV_LINKS[user?.role || "guest"];

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  const linkCls = ({ isActive }) => `transition ${isActive ? "text-ink" : "text-muted hover:text-ink"}`;

  return (
    <header className="border-b border-line">
      <nav className="max-w-7xl mx-auto px-4 md:px-6 py-3 flex items-center justify-between gap-4">
        <Logo />

        <div className="hidden md:flex items-center gap-7 text-[15px]">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={linkCls}>
              {l.label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <LangToggle />
          {user ? (
            <>
              <div className="hidden sm:flex items-center gap-3">
                <Avatar name={user.username} size={40} />
                <div className="leading-tight">
                  <div className="font-game font-bold">{user.username}</div>
                  <div className="text-xs text-muted">
                    {ROLE_LABEL[user.role]}
                    {user.role === "TeamManager" && user.approvalStatus === "Approved" && tr(" معتمد", " (approved)")}
                  </div>
                </div>
              </div>
              <button type="button" onClick={handleLogout} title={tr("تسجيل الخروج", "Log out")} className="h-10 w-10 grid place-items-center rounded-xl border border-line text-muted hover:text-ink cursor-pointer">
                <Icon name="logout" />
              </button>
            </>
          ) : (
            <>
              <Button variant="outline" to="/login" className="hidden sm:inline-flex">
                {tr("تسجيل الدخول", "Log in")}
              </Button>
              <Button to="/register">{tr("إنشاء حساب", "Sign up")}</Button>
            </>
          )}
          <button type="button" onClick={() => setOpen(!open)} className="md:hidden h-10 w-10 grid place-items-center rounded-xl border border-line cursor-pointer" aria-label={tr("القائمة", "Menu")}>
            <Icon name="menu" />
          </button>
        </div>
      </nav>

      {/* قائمة الجوال (NFR4) */}
      {open && (
        <div className="md:hidden border-t border-line px-4 py-3 flex flex-col gap-3" onClick={() => setOpen(false)}>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={linkCls}>
              {l.label}
            </NavLink>
          ))}
          {!user && (
            <Link to="/login" className="text-accent">
              {tr("تسجيل الدخول", "Log in")}
            </Link>
          )}
        </div>
      )}
    </header>
  );
}

// صفحات اللاعب ومدير الفريق والصفحات العامة
export function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 py-10">
        <Outlet />
      </main>
    </div>
  );
}

/* ---------- لوحة الأدمن مع القائمة الجانبية ---------- */
const ADMIN_LINKS = [
  { to: "/admin", label: tr("لوحة التحكم", "Dashboard"), icon: "grid", end: true },
  { to: "/admin/tournaments", label: tr("البطولات", "Tournaments"), icon: "trophy" },
  { to: "/admin/requests", label: tr("طلبات المدراء", "Manager Requests"), icon: "userCheck", badge: true },
  { to: "/admin/players", label: tr("اللاعبون", "Players"), icon: "gamepad" },
];

export function AdminLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <aside className="md:w-60 md:min-h-screen bg-surface-2 border-b md:border-b-0 md:border-e border-line p-4 flex md:flex-col gap-2 md:sticky md:top-0 overflow-x-auto">
        <div className="hidden md:block mb-6 px-2">
          <Logo height={44} />
        </div>
        {ADMIN_LINKS.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl whitespace-nowrap transition ${
                isActive ? "bg-primary/20 text-ink" : "text-muted hover:text-ink"
              }`
            }
          >
            <Icon name={l.icon} />
            {l.label}
          </NavLink>
        ))}
        <div className="md:mt-auto md:px-2">
          <LangToggle />
        </div>
        <button type="button" onClick={handleLogout} className="flex items-center gap-3 px-4 py-3 text-muted hover:text-ink cursor-pointer whitespace-nowrap">
          <Icon name="logout" />
          {tr("تسجيل الخروج", "Log out")}
        </button>
      </aside>
      <main className="flex-1 min-w-0 px-4 md:px-10 py-8">
        <Outlet />
      </main>
    </div>
  );
}
