// خريطة صفحات الموقع (Routes) وصلاحيات كل دور (NFR6)
import { Route, Routes, useParams } from "react-router-dom";
import { AdminLayout, MainLayout, ProtectedRoute } from "./components/Layouts";
import { Button, Card } from "./components/ui";
import { tr } from "./i18n";

// الصفحات العامة (عائشة)
import Home from "./pages/Home";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import ResetPassword from "./pages/auth/ResetPassword";

// صفحات اللاعب (جوري)
import EditProfile from "./pages/player/EditProfile";
import PlayerProfile from "./pages/player/PlayerProfile";
import BrowsePlayers from "./pages/player/BrowsePlayers";
import Tournaments from "./pages/player/Tournaments";
import TournamentDetails from "./pages/player/TournamentDetails";
import MyTournaments from "./pages/player/MyTournaments";
import BracketPage from "./pages/player/BracketPage";

// صفحات مدير الفريق (ريما)
import RequestStatus from "./pages/manager/RequestStatus";
import SearchPlayers from "./pages/manager/SearchPlayers";

// لوحة الأدمن (ريما) + نظام البطولات (شهد)
import Dashboard from "./pages/admin/Dashboard";
import ManagerRequests from "./pages/admin/ManagerRequests";
import AdminTournaments from "./pages/admin/AdminTournaments";
import TournamentForm from "./pages/admin/TournamentForm";
import ManageRegistrations from "./pages/admin/ManageRegistrations";
import AdminBracket from "./pages/admin/AdminBracket";
import ScheduleMatch from "./pages/admin/ScheduleMatch";
import EnterResult from "./pages/admin/EnterResult";

function NotFound() {
  return (
    <Card className="p-12 text-center flex flex-col items-center gap-4">
      <h1 className="m-0 font-game text-6xl text-primary-soft">404</h1>
      <p className="m-0 text-muted">{tr("الصفحة غير موجودة.", "Page not found.")}</p>
      <Button to="/">{tr("الرئيسية", "Home")}</Button>
    </Card>
  );
}

export default function App() {
  return (
    <Routes>
      {/* صفحات الدخول بدون شريط التنقل */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route element={<MainLayout />}>
        {/* متاحة للجميع */}
        <Route path="/" element={<Home />} />
        <Route path="/tournaments" element={<Tournaments />} />
        <Route path="/tournaments/:id" element={<TournamentDetails />} />
        <Route path="/tournaments/:id/bracket" element={<BracketPage />} />
        <Route path="/players" element={<BrowsePlayers />} />
        <Route path="/players/:id" element={<PlayerProfile />} />

        {/* اللاعب فقط */}
        <Route element={<ProtectedRoute roles={["Player"]} />}>
          <Route path="/me" element={<PlayerProfile />} />
          <Route path="/me/edit" element={<EditProfile />} />
          <Route path="/my-tournaments" element={<MyTournaments />} />
        </Route>

        {/* مدير الفريق */}
        <Route element={<ProtectedRoute roles={["TeamManager"]} />}>
          <Route path="/manager/status" element={<RequestStatus />} />
        </Route>
        <Route element={<ProtectedRoute roles={["TeamManager"]} requireApproved />}>
          <Route path="/manager/search" element={<SearchPlayers />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>

      {/* الأدمن فقط */}
      <Route element={<ProtectedRoute roles={["Admin"]} />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<Dashboard />} />
          <Route path="/admin/requests" element={<ManagerRequests />} />
          <Route path="/admin/players" element={<BrowsePlayers />} />
          <Route path="/admin/tournaments" element={<AdminTournaments />} />
          <Route path="/admin/tournaments/new" element={<TournamentFormRoute />} />
          <Route path="/admin/tournaments/:id" element={<ManageRegistrations />} />
          <Route path="/admin/tournaments/:id/edit" element={<TournamentFormRoute />} />
          <Route path="/admin/tournaments/:id/bracket" element={<AdminBracket />} />
          <Route path="/admin/tournaments/:id/matches/:matchId/schedule" element={<ScheduleMatch />} />
          <Route path="/admin/tournaments/:id/matches/:matchId/result" element={<EnterResult />} />
        </Route>
      </Route>
    </Routes>
  );
}

// key جديد لكل بطولة عشان النموذج يبدأ من الصفر لما ننتقل من التعديل للإنشاء
function TournamentFormRoute() {
  const { id } = useParams();
  return <TournamentForm key={id || "new"} />;
}
