import { NavLink } from "react-router-dom";
import { LayoutDashboard, FileSearch, Activity } from "lucide-react";
import { cn } from "../../lib/utils";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/audit/new", label: "New audit", icon: FileSearch },
  { to: "/monitor", label: "Monitor", icon: Activity },
];

export default function Sidebar() {
  return (
    <aside className="hidden w-56 shrink-0 border-r border-slate-200 bg-white lg:block">
      <div className="flex h-full flex-col gap-1 p-4">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium",
                isActive ? "bg-indigo-50 text-indigo-800" : "text-slate-600 hover:bg-slate-50"
              )
            }
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
      </div>
    </aside>
  );
}
