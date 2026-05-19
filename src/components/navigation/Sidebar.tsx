import { NavLink } from "react-router-dom";
import { Activity, FolderClosed } from "lucide-react";
import { cn } from "../../lib/utils";

const navItems = [
  { icon: FolderClosed, label: "Topics", path: "/topics", meta: "17 topics" },
  {
    icon: Activity,
    label: "Visualizers",
    path: "/visualizer",
    meta: "Interactive",
  },
];

export function Sidebar() {
  return (
    <aside className="relative w-60 h-screen top-0 flex flex-col overflow-hidden bg-[#20002e] border-r border-white/20 backdrop-blur-xl shadow-2xl">
      {/* ── Decorative orbs ── */}
      <div className="pointer-events-none absolute -top-16 -right-16 w-56 h-56 rounded-full bg-[radial-gradient(circle_at_40%_40%,rgba(120,50,190,0.3)_0%,transparent_70%)]" />
      <div className="pointer-events-none absolute top-28 -left-10 w-36 h-36 rounded-full bg-[radial-gradient(circle,rgba(158,94,241,0.15)_0%,transparent_70%)]" />
      <div className="pointer-events-none absolute bottom-40 right-4 w-24 h-24 rounded-full bg-[radial-gradient(circle,rgba(120,50,190,0.18)_0%,transparent_70%)]" />

      {/* ── Dot-grid texture overlay ── */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.05] bg-[radial-gradient(circle,#c4b5fd_1px,transparent_1px)] bg-size-[18px_18px]" />

      {/* ── Hero branding ── */}
      <div className="relative px-6 pt-8 pb-6">
        <span className="inline-block text-[9px] font-black uppercase tracking-[0.35em] mb-4 px-2.5 py-1 rounded-md text-white bg-white/20 border border-white/30 backdrop-blur-sm">
          Frontend
        </span>

        <h1 className="leading-[0.9] font-black text-white text-[2.75rem] tracking-[-0.04em]">
          Prep
          <span className="bg-linear-to-r from-purple-300 to-purple-400 bg-clip-text text-transparent">
            Hub.
          </span>
        </h1>

        <p className="mt-4 text-[12px] leading-relaxed text-white font-semibold italic">
          Everything you need to ace your frontend interview.
        </p>

        {/* Thin accent rule */}
        <div className="mt-5 h-px bg-linear-to-r from-white/25 via-white/10 to-transparent" />
      </div>

      {/* ── Navigation ── */}
      <nav className="flex flex-col gap-1.5 px-3">
        <p className="px-3 mb-1.5 text-[9px] font-black uppercase tracking-[0.28em] text-white/70">
          Navigate
        </p>

        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              cn(
                "group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200",
                isActive
                  ? "bg-white/15 border-2 border-white/40 text-white shadow-lg shadow-purple-950/20"
                  : "bg-white/5 border border-white/15 text-white/80 hover:bg-white/10 hover:border-white/30 hover:text-white",
              )
            }
          >
            {({ isActive }) => (
              <>
                {/* Active left accent bar */}
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-6 rounded-r bg-white" />
                )}

                {/* Icon box */}
                <span
                  className={cn(
                    "flex items-center justify-center w-7 h-7 rounded-lg shrink-0 border transition-all duration-200",
                    isActive
                      ? "bg-white/20 border-white/30 text-white"
                      : "bg-white/5 border-white/10 text-white/60 group-hover:text-white group-hover:border-white/25",
                  )}
                >
                  <item.icon className="w-3.5 h-3.5" />
                </span>

                <span className="flex-1 font-semibold text-[13px]">
                  {item.label}
                </span>

                {/* Meta badge */}
                <span
                  className={cn(
                    "text-[10px] font-bold px-1.5 py-0.5 rounded-full border transition-all",
                    isActive
                      ? "bg-white/20 border-white/30 text-white"
                      : "bg-white/5 border-white/10 text-white/70 group-hover:text-white group-hover:border-white/20",
                  )}
                >
                  {item.meta}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
