import { createFileRoute, Outlet, useNavigate, useRouterState, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  Car,
  CalendarCheck,
  CreditCard,
  Wrench,
  Users,
  BarChart3,
  LogOut,
  User as UserIcon,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated")({
  component: AuthLayout,
});

function AuthLayout() {
  const { session, role, loading, refreshRole } = useAuth();
  const nav = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (!loading && !session) nav({ to: "/auth" });
  }, [loading, session, nav]);

  if (loading || !session) {
    return (
      <div className="min-h-screen grid place-items-center text-muted-foreground">Loading…</div>
    );
  }

  const isAdmin = role === "admin";

  const navItems = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/vehicles", label: "Vehicles", icon: Car },
    { to: "/bookings", label: "Bookings", icon: CalendarCheck },
    { to: "/payments", label: "Payments", icon: CreditCard },
    { to: "/maintenance", label: "Maintenance", icon: Wrench },
    ...(isAdmin
      ? [
          { to: "/customers", label: "Customers", icon: Users },
          { to: "/reports", label: "Reports", icon: BarChart3 },
        ]
      : []),
    { to: "/profile", label: "Profile", icon: UserIcon },
  ] as const;

  const onLogout = async () => {
    await supabase.auth.signOut();
    nav({ to: "/auth" });
  };

  const claimAdmin = async () => {
    const { data, error } = await supabase.rpc("claim_first_admin");
    if (error) return toast.error(error.message);
    if (data) {
      toast.success("You are now admin");
      await refreshRole();
    } else toast.info("An admin already exists");
  };

  return (
    <div className="min-h-screen flex bg-background">
      <aside className="hidden md:flex w-60 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
        <div className="h-14 flex items-center gap-2 px-5 border-b border-sidebar-border font-semibold">
          <Car className="h-5 w-5" /> RentEase
        </div>
        <nav className="flex-1 px-2 py-4 space-y-0.5">
          {navItems.map((it) => {
            const active = path === it.to || path.startsWith(it.to + "/");
            return (
              <Link
                key={it.to}
                to={it.to}
                className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "hover:bg-sidebar-accent/60"}`}
              >
                <it.icon className="h-4 w-4" /> {it.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-2 border-t border-sidebar-border space-y-1">
          {!isAdmin && (
            <button
              onClick={claimAdmin}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs text-sidebar-foreground/70 hover:bg-sidebar-accent/60"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Claim admin (first user)
            </button>
          )}
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm hover:bg-sidebar-accent/60"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b bg-card flex items-center justify-between px-6">
          <h1 className="text-sm font-semibold text-foreground">
            Vehicle Rental Management System
          </h1>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-muted-foreground hidden sm:inline">
              {new Date().toLocaleDateString(undefined, {
                weekday: "long",
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </span>
            <span className="px-2 py-1 rounded bg-secondary text-secondary-foreground text-xs">
              {session.user.email} · {role ?? "—"}
            </span>
            <Button variant="ghost" size="sm" onClick={onLogout}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </header>
        <main className="flex-1 overflow-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
