import * as React from "react";
import { Outlet, Navigate, useLocation, NavLink } from "react-router";
import { useGlobalStore } from "../../stores/useGlobalStore";
import { Button } from "../ui/Button";
import { SkeletonLoader } from "../ui/SkeletonLoader";
import { Spinner } from "../ui/Spinner";
import { LogOut, Menu, X, UserCircle, ChevronDown } from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "../../lib/utils";
import { useSession, useLogout, useBackgroundRefresh } from "../../features/auth/hooks/useAuth";

interface NavItem {
  label: string;
  path: string;
}

export default function AppShell() {
  const persistedUser = useGlobalStore(state => state.user);
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<string>("employee");

  // Use React Query for session state, fallback to persisted Zustand state
  const { data: sessionUser, isLoading: isInitializing, isError } = useSession();
  const { mutate: performLogout, isPending: isLoggingOut } = useLogout();
  
  // Proactively refresh tokens in the background every 4 minutes
  useBackgroundRefresh();

  const user = sessionUser || persistedUser;

  // Handle invalid session state
  if (isError || (!isInitializing && !user)) {
    return <Navigate to="/auth/login" state={{ from: location }} replace />;
  }

  if (isInitializing && !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background-base">
        <div className="flex flex-col items-center gap-4">
           <Spinner size="lg" />
           <p className="text-foreground-muted text-sm animate-pulse">Establishing secure session...</p>
        </div>
      </div>
    );
  }

  // ZTA Block: Double check user exists before rendering (should be caught above)
  if (!user) return null;

  // Determine allowed workspaces
  const roles = user.roles || [];
  const isManager = roles.includes("MANAGER");
  const isFinance = roles.includes("FINANCE");
  const isAdmin = roles.includes("SYSTEM_ADMIN") || roles.includes("FINANCE_ADMIN");

  // Route Guards based on workspace prefix
  if (location.pathname.startsWith('/manager') && !isManager) return <Navigate to="/403" replace />;
  if (location.pathname.startsWith('/finance') && !isFinance) return <Navigate to="/403" replace />;
  if (location.pathname.startsWith('/admin') && !isAdmin) return <Navigate to="/403" replace />;

  const toggleAccordion = (section: string) => {
    setOpenAccordion(prev => prev === section ? "" : section);
  };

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
        <div className="flex items-center gap-3">
          <div className="font-semibold tracking-tight text-foreground">K-ZTA</div>
          <div className="h-4 w-px bg-white/[0.1]"></div>
          <div className="flex flex-col">
            <span className="text-xs font-medium text-foreground truncate max-w-[120px]">{user.full_name}</span>
            <span className="text-[10px] text-foreground-muted truncate max-w-[120px]">{roles.join(", ")}</span>
          </div>
        </div>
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

        <nav className="flex-1 overflow-y-auto flex flex-col gap-4 pt-16 md:pt-0 pb-6 pr-2">
          
          {/* Employee Workspace Accordion */}
          <div className="flex flex-col gap-1">
            <button onClick={() => toggleAccordion('employee')} className="px-3 py-2 flex items-center justify-between text-xs font-mono tracking-widest text-foreground-subtle uppercase w-full hover:text-foreground transition-colors rounded-lg hover:bg-white/[0.02]">
              Employee <ChevronDown size={14} className={cn("transition-transform duration-300", openAccordion === 'employee' ? "rotate-180 text-accent-bright" : "")} />
            </button>
            <div className={cn("flex flex-col gap-1 overflow-hidden transition-all duration-300 ease-expo-out", openAccordion === 'employee' ? "max-h-96 opacity-100" : "max-h-0 opacity-0")}>
              <NavLinkItem item={{ label: "Dashboard", path: "/employee/dashboard" }} />
              <NavLinkItem item={{ label: "My Expenses", path: "/employee/expenses" }} />
              <NavLinkItem item={{ label: "History", path: "/employee/history" }} />
            </div>
          </div>

          {/* Manager Workspace Accordion */}
          {isManager && (
            <div className="flex flex-col gap-1">
              <button onClick={() => toggleAccordion('manager')} className="px-3 py-2 flex items-center justify-between text-xs font-mono tracking-widest text-foreground-subtle uppercase w-full hover:text-foreground transition-colors rounded-lg hover:bg-white/[0.02]">
                Manager <ChevronDown size={14} className={cn("transition-transform duration-300", openAccordion === 'manager' ? "rotate-180 text-accent-bright" : "")} />
              </button>
              <div className={cn("flex flex-col gap-1 overflow-hidden transition-all duration-300 ease-expo-out", openAccordion === 'manager' ? "max-h-96 opacity-100" : "max-h-0 opacity-0")}>
                <NavLinkItem item={{ label: "Team Dashboard", path: "/manager/dashboard" }} />
                <NavLinkItem item={{ label: "Pending Approvals", path: "/manager/approvals" }} />
                <NavLinkItem item={{ label: "History", path: "/manager/history" }} />
              </div>
            </div>
          )}

          {/* Finance Workspace Accordion */}
          {isFinance && (
            <div className="flex flex-col gap-1">
              <button onClick={() => toggleAccordion('finance')} className="px-3 py-2 flex items-center justify-between text-xs font-mono tracking-widest text-foreground-subtle uppercase w-full hover:text-foreground transition-colors rounded-lg hover:bg-white/[0.02]">
                Finance <ChevronDown size={14} className={cn("transition-transform duration-300", openAccordion === 'finance' ? "rotate-180 text-accent-bright" : "")} />
              </button>
              <div className={cn("flex flex-col gap-1 overflow-hidden transition-all duration-300 ease-expo-out", openAccordion === 'finance' ? "max-h-96 opacity-100" : "max-h-0 opacity-0")}>
                <NavLinkItem item={{ label: "Dashboard", path: "/finance/dashboard" }} />
                <NavLinkItem item={{ label: "Pending Payouts", path: "/finance/payouts" }} />
                <NavLinkItem item={{ label: "Ledger", path: "/finance/history" }} />
              </div>
            </div>
          )}

          {/* Admin Workspace Accordion */}
          {isAdmin && (
            <div className="flex flex-col gap-1">
              <button onClick={() => toggleAccordion('admin')} className="px-3 py-2 flex items-center justify-between text-xs font-mono tracking-widest text-foreground-subtle uppercase w-full hover:text-foreground transition-colors rounded-lg hover:bg-white/[0.02]">
                Admin <ChevronDown size={14} className={cn("transition-transform duration-300", openAccordion === 'admin' ? "rotate-180 text-accent-bright" : "")} />
              </button>
              <div className={cn("flex flex-col gap-1 overflow-hidden transition-all duration-300 ease-expo-out", openAccordion === 'admin' ? "max-h-96 opacity-100" : "max-h-0 opacity-0")}>
                <NavLinkItem item={{ label: "System Health", path: "/admin/dashboard" }} />
                <NavLinkItem item={{ label: "Categories", path: "/admin/categories" }} />
                <NavLinkItem item={{ label: "Currencies", path: "/admin/currencies" }} />
                <NavLinkItem item={{ label: "Webhooks", path: "/admin/webhooks" }} />
                <NavLinkItem item={{ label: "Users", path: "/admin/users" }} />
              </div>
            </div>
          )}

        </nav>

        {/* User Profile / Logout */}
        <div className="mt-auto pt-4 border-t border-white/[0.06] flex items-center justify-between">
          <div className="flex flex-col truncate px-2">
            <span className="text-sm font-medium text-foreground truncate">{user.full_name}</span>
            <span className="text-xs text-foreground-muted truncate" title={roles.join(", ")}>
              {roles.join(", ")}
            </span>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            className="shrink-0 text-red-400 hover:text-red-300 hover:bg-red-400/10" 
            onClick={() => performLogout()}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? <Spinner size="sm" /> : <LogOut size={16} />}
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 pb-16 md:pb-0">
        <div className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full">
          <React.Suspense 
            fallback={
              <div className="flex flex-col gap-6 animate-in fade-in w-full mt-4">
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
