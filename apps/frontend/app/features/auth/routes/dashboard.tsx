import { Navigate } from "react-router";
import { useGlobalStore } from "../../../stores/useGlobalStore";

export default function DashboardDispatcherRoute() {
  const user = useGlobalStore((state) => state.user);

  if (!user) {
    return <Navigate to="/auth/login" replace />;
  }

  const roles = user.roles || [];
  
  if (roles.includes("MANAGER")) {
    return <Navigate to="/manager/dashboard" replace />;
  }
  
  if (roles.includes("FINANCE") || roles.includes("FINANCE_ADMIN")) {
    return <Navigate to="/finance/dashboard" replace />;
  }
  
  if (roles.includes("SYSTEM_ADMIN")) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  // Default fallback for base employees
  return <Navigate to="/employee/dashboard" replace />;
}
