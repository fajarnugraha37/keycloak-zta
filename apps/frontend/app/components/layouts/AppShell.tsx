import * as React from "react";
import { Outlet, Navigate, useLocation, NavLink } from "react-router";
import { useGlobalStore } from "../../stores/useGlobalStore";
import { Button } from "../ui/Button";
import { SkeletonLoader } from "../ui/SkeletonLoader";
import { Spinner } from "../ui/Spinner";
import { LogOut, Menu, X } from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "../../lib/utils";

interface NavItem {
  label: string;
  path: string;
}

export default function AppShell() {
  const { user, setUser } = useGlobalStore();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isInitializing, setIsInitializing] = useState(user === null);

  useEffect(() => {
    let isMounted = true;
    if (!user) {
      // Check if session exists in BFF via HttpOnly cookies
      fetch("/auth/me")
        .then(async (res) => {
          if (res.ok) {
             const data = await res.json();
             if (isMounted) {
                setUser(data.data || data); // handle API envelope if any
                setIsInitializing(false);
             }
          } else {
             throw new Error("No active session");
          }
        })
        .catch(() => {
          if (isMounted) setIsInitializing(false);
        });
    }
    return () => { isMounted = false; };
  }, [user, setUser]);

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background-base">
        <div className="flex flex-col items-center gap-4">
           <Spinner size="lg" />
           <p className="text-foreground-muted text-sm animate-pulse">Establishing secure session...</p>
        </div>
      </div>
    );
  }

  // ZTA Block: Unauthenticated users cannot render the AppShell
  if (!user) {
    return <Navigate to="/auth/login" state={{ from: location }} replace />;
  }

  // Determine allowed workspaces
  const roles = user.roles || [];
  const isManager = roles.includes("MANAGER");
  const isFinance = roles.includes("FINANCE");
  const isAdmin = roles.includes("SYSTEM_ADMIN") || roles.includes("FINANCE_ADMIN");

  // Route Guards based on workspace prefix
  if (location.pathname.startsWith('/manager') && !isManager) return <Navigate to="/403" replace />;
  if (location.pathname.startsWith('/finance') && !isFinance) return <Navigate to="/403" replace />;
  if (location.pathname.startsWith('/admin') && !isAdmin) return <Navigate to="/403" replace />;

  const NavLinkItem = ({ item }: { item: NavItem }) => (
    <NavLink
      to={item.path}
      onClick={() => setMobileMenuOpen(false)}
      className={({ isActive }) =>
        cn(
          "flex items-center px-3 py-2 rounded-lg text-sm transition-all duration-200",
          isActive 
            ? "bg-accent/10 text-accent-bright font-medium" 
            : "text-foreground-muted hover:bg-surface hover:text-foreground"
        )
      }
    >
      {item.label}
    </NavLink>
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background-base">
      
      {/* Mobile Top Bar */}
      <header className="md:hidden flex items-center justify-between p-4 border-b border-white/[0.06] bg-background-base/80 backdrop-blur-xl z-50 sticky top-0">
        <div className="font-semibold tracking-tight text-foreground">K-ZTA</div>
        <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </Button>
      </header>

      {/* Sidebar Navigation */}
      <aside className={cn(
        "fixed md:sticky top-0 h-screen w-full md:w-64 bg-background-base md:bg-transparent border-r border-white/[0.06] flex-col p-4 z-40 transition-transform duration-300 ease-expo-out",
        mobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
      )}>
        <div className="hidden md:flex items-center px-3 py-4 mb-4">
          <span className="font-semibold tracking-tight text-xl text-foreground">K-ZTA</span>
        </div>

        <nav className="flex-1 overflow-y-auto flex flex-col gap-6 pt-16 md:pt-0">
          
          <div className="flex flex-col gap-1">
            <div className="px-3 mb-2 text-xs font-mono tracking-widest text-foreground-subtle uppercase">Employee</div>
            <NavLinkItem item={{ label: "Dashboard", path: "/employee/dashboard" }} />
            <NavLinkItem item={{ label: "My Expenses", path: "/employee/expenses" }} />
            <NavLinkItem item={{ label: "History", path: "/employee/history" }} />
          </div>

          {isManager && (
            <div className="flex flex-col gap-1">
              <div className="px-3 mb-2 text-xs font-mono tracking-widest text-foreground-subtle uppercase">Manager</div>
              <NavLinkItem item={{ label: "Team Dashboard", path: "/manager/dashboard" }} />
              <NavLinkItem item={{ label: "Pending Approvals", path: "/manager/approvals" }} />
              <NavLinkItem item={{ label: "History", path: "/manager/history" }} />
            </div>
          )}

          {isFinance && (
            <div className="flex flex-col gap-1">
              <div className="px-3 mb-2 text-xs font-mono tracking-widest text-foreground-subtle uppercase">Finance</div>
              <NavLinkItem item={{ label: "Dashboard", path: "/finance/dashboard" }} />
              <NavLinkItem item={{ label: "Pending Payouts", path: "/finance/payouts" }} />
              <NavLinkItem item={{ label: "Ledger", path: "/finance/history" }} />
            </div>
          )}

          {isAdmin && (
            <div className="flex flex-col gap-1">
              <div className="px-3 mb-2 text-xs font-mono tracking-widest text-foreground-subtle uppercase">Admin</div>
              <NavLinkItem item={{ label: "System Health", path: "/admin/dashboard" }} />
              <NavLinkItem item={{ label: "Categories", path: "/admin/categories" }} />
              <NavLinkItem item={{ label: "Webhooks", path: "/admin/webhooks" }} />
              <NavLinkItem item={{ label: "Users", path: "/admin/users" }} />
            </div>
          )}

        </nav>

        {/* User Profile / Logout */}
        <div className="mt-auto pt-4 border-t border-white/[0.06] flex items-center justify-between">
          <div className="flex flex-col truncate px-2">
            <span className="text-sm font-medium text-foreground truncate">{user.full_name}</span>
            <span className="text-xs text-foreground-muted truncate">{user.email}</span>
          </div>
          <Button variant="ghost" size="icon" className="shrink-0" onClick={() => {
            // Trigger BFF Logout
            window.location.href = "/auth/logout";
          }}>
            <LogOut size={16} />
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 pb-16 md:pb-0">
        <div className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full">
          <React.Suspense 
            fallback={
              <div className="flex flex-col gap-6 animate-in fade-in w-full">
                <SkeletonLoader className="h-10 w-48 mb-2" />
                <SkeletonLoader className="h-4 w-96 mb-6" />
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <SkeletonLoader className="h-32" />
                  <SkeletonLoader className="h-32" />
                  <SkeletonLoader className="h-32" />
                  <SkeletonLoader className="h-32" />
                </div>
                <SkeletonLoader className="h-[400px] w-full mt-4" />
              </div>
            }
          >
            <Outlet />
          </React.Suspense>
        </div>
      </main>

    </div>
  );
}
