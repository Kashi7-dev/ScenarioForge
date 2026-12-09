import { Menu, ChevronRight, ExternalLink } from "lucide-react";

import { Link, useLocation } from "react-router-dom";

interface AdminHeaderProps {
  onMenuClick: () => void;
  isSidebarOpen: boolean;
}

const pageTitles: Record<string, string> = {
  "/admin": "Dashboard",
  "/admin/games": "My Games",
  "/admin/media": "Media Library",
  "/admin/settings": "Settings",
};

export default function AdminHeader({
  onMenuClick,
  isSidebarOpen,
}: AdminHeaderProps) {
  const location = useLocation();

  const pageTitle = pageTitles[location.pathname] ?? "Admin Studio";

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

        <div className="admin-avatar" aria-label="Local workspace">
          S
        </div>
      </div>
    </header>
  );
}
