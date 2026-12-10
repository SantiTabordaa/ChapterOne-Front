import { useEffect, useState } from "react";
import { NavLink, Route, Routes } from "react-router-dom";
import HomePage from "./pages/HomePage";
import AutoresPage from "./pages/AutoresPage";
import LibroDetalle from "./pages/LibroDetalle";
import AutorDetalle from "./pages/AutorDetalle";
import GenerosPage from "./pages/GenerosPage";
import SagasPage from "./pages/SagasPage";
import LibrosPage from "./pages/LibrosPage";
import ClubesPage from "./pages/ClubesPage";
import ClubDetalle from "./pages/ClubDetalle";
import ClubSolicitudesPage from "./pages/ClubSolicitudesPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import PasswordRecoveryPage from "./pages/PasswordRecoveryPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import ReadlistPage from "./pages/ReadlistPage";
import PerfilPage from "./pages/PerfilPage";
import UsuariosAdminPage from "./pages/UsuariosAdminPage";
import ModeracionPage from "./pages/ModeracionPage";
import {
  AdminRoute,
  GuestRoute,
  ProtectedRoute,
} from "./components/RouteGuards";
import {
  assetUrl,
  clearSession,
  getAuthToken,
  getCurrentProfilePhoto,
  getCurrentUsername,
  isCurrentUserAdmin,
  SESSION_UPDATED_EVENT,
} from "./api/client";

function App() {
  const [token, setToken] = useState<string | null>(null);
  const [urlFotoPerfil, setUrlFotoPerfil] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);

  useEffect(() => {
    const syncSessionState = () => {
      const activeToken = getAuthToken();
      setToken(activeToken);
      setIsAdmin(isCurrentUserAdmin());
      setUrlFotoPerfil(getCurrentProfilePhoto());
      setUsername(getCurrentUsername());
    };

    syncSessionState();
    window.addEventListener(SESSION_UPDATED_EVENT, syncSessionState);
    window.addEventListener("storage", syncSessionState);
    return () => {
      window.removeEventListener(SESSION_UPDATED_EVENT, syncSessionState);
      window.removeEventListener("storage", syncSessionState);
    };
  }, []);

  const handleLogout = () => {
    clearSession();
    window.location.href = "/login";
  };

  return (
    <div className="app-shell">
      <nav className="top-nav">
        <NavLink to="/" end className="brand">
          <img src="/inicio.png" alt="Inicio" className="brand-image" />
        </NavLink>
        <div className="nav-links">
          <NavLink to="/libros">Libros</NavLink>
          <NavLink to="/autores">Autores</NavLink>
          <NavLink to="/generos">Generos</NavLink>
          <NavLink to="/clubes">Clubes</NavLink>
          {token && <NavLink to="/mi-lista">Mi Lista</NavLink>}
          {isAdmin && <NavLink to="/usuarios">Usuarios</NavLink>}
          {isAdmin && <NavLink to="/moderacion">Moderación</NavLink>}
        </div>

        {token ? (
          <div className="nav-user-actions">
            {isAdmin && (
              <span className="nav-admin-badge" title="Sesión de Administrador">
                Admin
              </span>
            )}
            <NavLink
              to="/perfil"
              className="nav-profile-link"
              title="Ver y editar mi perfil"
            >
              <img
                src={assetUrl(urlFotoPerfil) || "/logo.png"}
                alt="Perfil del usuario"
                className="nav-profile-avatar"
              />
              {username && (
                <span className="nav-profile-username">{username}</span>
              )}
            </NavLink>
            <button
              onClick={handleLogout}
              className="nav-logout-btn"
            >
              Salir
            </button>
          </div>
        ) : (
          <NavLink to="/login" className="primary nav-cta">
            Entrar
          </NavLink>
        )}
      </nav>

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/libros" element={<LibrosPage />} />
        <Route path="/autores" element={<AutoresPage />} />
        <Route path="/autores/:id" element={<AutorDetalle />} />
        <Route path="/libros/:id" element={<LibroDetalle />} />
        <Route path="/generos" element={<GenerosPage />} />
        <Route path="/sagas" element={<SagasPage />} />
        <Route path="/clubes" element={<ClubesPage />} />
        <Route path="/clubes/:id" element={<ClubDetalle />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/clubes/:id/solicitudes" element={<ClubSolicitudesPage />} />
          <Route path="/mi-lista" element={<ReadlistPage />} />
          <Route path="/perfil" element={<PerfilPage mode="view" />} />
          <Route path="/perfil/editar" element={<PerfilPage mode="edit" />} />
          <Route path="/moderacion" element={<ModeracionPage />} />
        </Route>

        <Route element={<AdminRoute />}>
          <Route path="/usuarios" element={<UsuariosAdminPage />} />
        </Route>

        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
        <Route path="/password-recovery" element={<PasswordRecoveryPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Routes>
    </div>
  );
}

export default App;
