import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import {
  getAuthToken,
  isCurrentUserAdmin,
  SESSION_UPDATED_EVENT,
} from "../api/client";

function useSessionSnapshot() {
  const [snapshot, setSnapshot] = useState(() => ({
    isAuthenticated: Boolean(getAuthToken()),
    isAdmin: isCurrentUserAdmin(),
  }));

  useEffect(() => {
    const sync = () => {
      setSnapshot({
        isAuthenticated: Boolean(getAuthToken()),
        isAdmin: isCurrentUserAdmin(),
      });
    };

    sync();
    window.addEventListener(SESSION_UPDATED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SESSION_UPDATED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return snapshot;
}

export function ProtectedRoute() {
  const location = useLocation();
  const { isAuthenticated } = useSessionSnapshot();

  if (!isAuthenticated) {
    const from = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/login" replace state={{ from }} />;
  }

  return <Outlet />;
}

export function AdminRoute() {
  const location = useLocation();
  const { isAuthenticated, isAdmin } = useSessionSnapshot();

  if (!isAuthenticated) {
    const from = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/login" replace state={{ from }} />;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export function GuestRoute() {
  const { isAuthenticated } = useSessionSnapshot();

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
