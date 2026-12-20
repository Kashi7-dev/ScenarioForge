import {
  LayoutDashboard,
  Gamepad2,
  Images,
  Settings,
  Workflow,
  PlayCircle,
  X,
  Clapperboard,
} from "lucide-react";

import { NavLink } from "react-router-dom";

interface AdminSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const navigation = [
  {
    label: "Dashboard",
    path: "/admin",
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: "My Games",
    path: "/admin/games",
    icon: Gamepad2,
    end: false,
  },
  {
    label: "Media Library",
    path: "/admin/media",
    icon: Images,
    end: false,
  },
  {
    label: "Promotional Studio",
    path: "/admin/promotional-studio",
    icon: Clapperboard,
    end: false,
  },
  {
    label: "Settings",
    path: "/admin/settings",
    icon: Settings,
    end: false,
  },
];

export default function AdminSidebar({ isOpen, onClose }: AdminSidebarProps) {
  return (
    <aside className={`admin-sidebar ${isOpen ? "is-open" : ""}`}>
      <div className="admin-brand">
        <div className="admin-brand-icon">
          <Workflow size={24} />
        </div>

        <div className="admin-brand-text">
          <strong>ScenarioForge</strong>
          <span>ADMIN STUDIO</span>
        </div>

        <button
          type="button"
          className="admin-sidebar-close"
          aria-label="Close sidebar"
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>

      <div className="admin-nav-label">WORKSPACE</div>

      <nav className="admin-navigation" aria-label="Admin navigation">
        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) =>
                `admin-nav-item ${isActive ? "is-active" : ""}`
              }
            >
              <Icon size={19} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="admin-sidebar-bottom">
        <NavLink to="/play" className="admin-nav-item" onClick={onClose}>
          <PlayCircle size={19} />
          <span>Game Player</span>
        </NavLink>

        <div className="admin-version">ScenarioForge v0.1.0</div>
      </div>
    </aside>
  );
}
