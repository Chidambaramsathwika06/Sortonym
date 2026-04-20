import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";

function RequireAuth({ children }) {
  const { user, status, gameStarted } = useAuth();
  const location = useLocation();

  if (status === "loading") return null;

  // ❌ Not logged in
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // ❌ Logged in but game NOT started
  if (location.pathname === "/landing" && !gameStarted) {
    return <Navigate to="/welcome" replace />;
  }

  // ✅ Allowed
  return children;
}

export default RequireAuth;
