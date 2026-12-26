import { Menu, ChevronRight, ExternalLink, LogOut } from "lucide-react";

import { Link, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../../auth/useAuth";

interface AdminHeaderProps {
  onMenuClick: () => void;
  isSidebarOpen: boolean;
}

const pageTitles: Record<string, string> = {
  "/admin": "Dashboard",
  "/admin/games": "My Games",
  "/admin/media": "Media Library",
  "/admin/promotional-studio": "Promotional Studio",
  "/admin/settings": "Settings",
};

function resolvePageTitle(pathname: string): string {
  if (pageTitles[pathname]) {
    return pageTitles[pathname];
  }

  if (pathname.endsWith("/preview")) {
    return "Game Preview";
  }

  if (pathname.startsWith("/admin/games/")) {
    return "Game Editor";
  }

  return "Admin Studio";
}

export default function AdminHeader({
  onMenuClick,
  isSidebarOpen,
}: AdminHeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const pageTitle = resolvePageTitle(location.pathname);

  async function handleSignOut() {
    await signOut();
    navigate("/admin/login", { replace: true });
  }

  return (
    <header className="admin-header">
      <div className="admin-header-left">
        <button
          type="button"
          className="admin-menu-button"
          aria-label="Open navigation"
          aria-expanded={isSidebarOpen}
          onClick={onMenuClick}
        >
          <Menu size={23} />
        </button>

        <div className="admin-breadcrumb">
          <span>Workspace</span>

          <ChevronRight size={15} />

          <strong>{pageTitle}</strong>
        </div>
      </div>

      <div className="admin-header-right">
        <Link to="/play" className="admin-preview-link">
          <ExternalLink size={16} />
          <span>Game Player</span>
        </Link>

        <button
          type="button"
          className="admin-preview-link"
          onClick={() => void handleSignOut()}
          title={user?.email ? `Sign out (${user.email})` : "Sign out"}
          aria-label="Sign out"
        >
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>

        <div
          className="admin-avatar"
          title={user?.email ?? "Admin"}
          aria-label={user?.email ?? "Admin workspace"}
        >
          {user?.email?.charAt(0).toUpperCase() || "S"}
        </div>
      </div>
    </header>
  );
}
