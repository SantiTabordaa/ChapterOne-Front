import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  assetUrl,
  clearSession,
  getCurrentUserId,
  isCurrentUserAdmin,
  syncCurrentUserSession,
} from "../api/client";
import {
  actualizarUsuario,
  eliminarUsuario,
  fetchUsuarios,
} from "../api/usuario";
import { ConfirmModal } from "../components/ReportModal";
import type { RolUsuario, Usuario } from "../entities/usuario";

const ROLES_OPCIONES: { value: RolUsuario; label: string }[] = [
  { value: "user", label: "Lector" },
  { value: "moderator", label: "Moderador" },
  { value: "admin", label: "Administrador" },
];

function normalizeRol(rol?: string | null): RolUsuario {
  const r = (rol ?? "user").trim().toLowerCase();
  if (r === "admin" || r === "moderator") return r;
  return "user";
}

export default function UsuariosAdminPage() {
  const navigate = useNavigate();
  const isAdmin = isCurrentUserAdmin();
  const currentUserId = getCurrentUserId();

  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  const [busqueda, setBusqueda] = useState("");
  const [filtroRol, setFiltroRol] = useState<string>("all");

  const [draftRoles, setDraftRoles] = useState<Record<number, RolUsuario>>({});
  const [savingRoleId, setSavingRoleId] = useState<number | null>(null);

  const [deletingUsuario, setDeletingUsuario] = useState<Usuario | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    fetchUsuarios()
      .then((data) => {
        if (!active) return;
        const sorted = [...data].sort((a, b) =>
          (a.username ?? "").localeCompare(b.username ?? "", "es"),
        );
        setUsuarios(sorted);
        const initialDrafts: Record<number, RolUsuario> = {};
        for (const u of sorted) {
          initialDrafts[u.idUsuario] = normalizeRol(u.rol);
        }
        setDraftRoles(initialDrafts);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "No se pudo cargar el listado de usuarios.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAdmin]);

  const usuariosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return usuarios.filter((u) => {
      const rolNormalizado = normalizeRol(u.rol);
      if (filtroRol !== "all" && rolNormalizado !== filtroRol) {
        return false;
      }
      if (!q) return true;
      const fullName = `${u.nombre ?? ""} ${u.apellido ?? ""}`.toLowerCase();
      return (
        fullName.includes(q) ||
        (u.username ?? "").toLowerCase().includes(q) ||
        (u.email ?? "").toLowerCase().includes(q)
      );
    });
  }, [usuarios, busqueda, filtroRol]);

  const handleSaveRole = async (usuario: Usuario) => {
    const nuevoRol = draftRoles[usuario.idUsuario] ?? normalizeRol(usuario.rol);
    if (nuevoRol === normalizeRol(usuario.rol)) return;

    setSavingRoleId(usuario.idUsuario);
    setFeedbackError(null);
    setFeedbackSuccess(null);

    try {
      const updated = await actualizarUsuario(usuario.idUsuario, {
        rol: nuevoRol,
      });
      setUsuarios((prev) =>
        prev.map((item) =>
          item.idUsuario === updated.idUsuario ? updated : item,
        ),
      );
      setDraftRoles((prev) => ({
        ...prev,
        [updated.idUsuario]: normalizeRol(updated.rol),
      }));

      if (updated.idUsuario === currentUserId) {
        syncCurrentUserSession({
          username: updated.username,
          urlFotoPerfil: updated.urlFotoPerfil,
          rol: updated.rol,
        });
      }

      const rolLabel =
        ROLES_OPCIONES.find((opt) => opt.value === normalizeRol(updated.rol))
          ?.label ?? updated.rol;
      setFeedbackSuccess(
        `Se actualizó el rol de @${updated.username} a ${rolLabel}.`,
      );
    } catch (err) {
      setDraftRoles((prev) => ({
        ...prev,
        [usuario.idUsuario]: normalizeRol(usuario.rol),
      }));
      setFeedbackError(
        err instanceof Error
          ? err.message
          : "No se pudo modificar el rol del usuario.",
      );
    } finally {
      setSavingRoleId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingUsuario) return;
    setDeleting(true);
    setFeedbackError(null);
    setFeedbackSuccess(null);

    try {
      await eliminarUsuario(deletingUsuario.idUsuario);
      const deletedSelf = deletingUsuario.idUsuario === currentUserId;
      setDeletingUsuario(null);

      if (deletedSelf) {
        clearSession();
        navigate("/login", { replace: true });
        return;
      }

      setUsuarios((prev) =>
        prev.filter((u) => u.idUsuario !== deletingUsuario.idUsuario),
      );
      setFeedbackSuccess(
        `Usuario @${deletingUsuario.username} eliminado correctamente.`,
      );
    } catch (err) {
      setDeletingUsuario(null);
      setFeedbackError(
        err instanceof Error
          ? err.message
          : "No se pudo eliminar el usuario.",
      );
    } finally {
      setDeleting(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="page">
        <section className="club-access-state">
          <p className="eyebrow">Administración</p>
          <h2>Acceso restringido</h2>
          <p className="status-text">
            Esta sección está reservada exclusivamente para administradores de
            Chapter One.
          </p>
          <Link to="/" className="primary">
            Volver al inicio
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="page">
      <section className="catalog">
        <div className="catalog-header">
          <div className="catalog-heading">
            <p className="catalog-eyebrow">Administración</p>
            <h2 className="catalog-title">Gestión de usuarios</h2>
            <p className="catalog-subtitle">
              Consultá las cuentas registradas, asigná roles y administrá bajas
              de usuarios.
            </p>
          </div>
          <div className="catalog-header-actions">
            {!loading && !error && (
              <span className="catalog-count-pill">
                {usuariosFiltrados.length === 1
                  ? "1 usuario"
                  : `${usuariosFiltrados.length} usuarios`}
              </span>
            )}
          </div>
        </div>

        <div className="usuarios-toolbar">
          <input
            type="search"
            className="admin-input usuarios-search-input"
            placeholder="Buscar por nombre, @usuario o email..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar usuarios"
          />
          <select
            className="admin-select usuarios-role-filter"
            value={filtroRol}
            onChange={(e) => setFiltroRol(e.target.value)}
            aria-label="Filtrar por rol"
          >
            <option value="all">Todos los roles</option>
            {ROLES_OPCIONES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {feedbackError && (
          <div className="feedback-error-banner" role="alert">
            {feedbackError}
          </div>
        )}
        {feedbackSuccess && (
          <div className="feedback-success-banner" role="status">
            {feedbackSuccess}
          </div>
        )}

        {loading ? (
          <p className="status-text">Cargando usuarios...</p>
        ) : error ? (
          <div className="feedback-error-banner" role="alert">
            {error}
          </div>
        ) : usuariosFiltrados.length === 0 ? (
          <div className="catalog-empty-state">
            <p className="status-text">
              No se encontraron usuarios con esos filtros.
            </p>
          </div>
        ) : (
          <div className="usuarios-list">
            {usuariosFiltrados.map((u) => {
              const rolActual = normalizeRol(u.rol);
              const rolDraft = draftRoles[u.idUsuario] ?? rolActual;
              const rolCambio = rolDraft !== rolActual;
              const isSelf = u.idUsuario === currentUserId;
              const fullName =
                [u.nombre, u.apellido].filter(Boolean).join(" ") || u.username;

              return (
                <article key={u.idUsuario} className="usuario-row-card">
                  <div className="usuario-row-identity">
                    <img
                      src={assetUrl(u.urlFotoPerfil) || "/logo.png"}
                      alt={`Avatar de ${u.username}`}
                      className="usuario-row-avatar"
                    />
                    <div className="usuario-row-meta">
                      <div className="usuario-row-title-line">
                        <strong>{fullName}</strong>
                        <span className="usuario-row-handle">
                          @{u.username}
                        </span>
                        {isSelf && (
                          <span className="usuario-self-pill">Tu cuenta</span>
                        )}
                      </div>
                      <span className="usuario-row-email">{u.email}</span>
                    </div>
                  </div>

                  <div className="usuario-row-controls">
                    <select
                      className="admin-select usuario-role-select"
                      value={rolDraft}
                      onChange={(e) =>
                        setDraftRoles((prev) => ({
                          ...prev,
                          [u.idUsuario]: e.target.value as RolUsuario,
                        }))
                      }
                      disabled={savingRoleId === u.idUsuario}
                      aria-label={`Rol de ${u.username}`}
                    >
                      {ROLES_OPCIONES.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      className="ghost admin-action-btn"
                      disabled={!rolCambio || savingRoleId === u.idUsuario}
                      onClick={() => handleSaveRole(u)}
                    >
                      {savingRoleId === u.idUsuario
                        ? "Guardando..."
                        : "Guardar rol"}
                    </button>

                    <button
                      type="button"
                      className="admin-danger-btn"
                      onClick={() => setDeletingUsuario(u)}
                      disabled={deleting}
                    >
                      Eliminar
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmModal
        isOpen={Boolean(deletingUsuario)}
        title="Eliminar usuario"
        message={
          deletingUsuario
            ? deletingUsuario.idUsuario === currentUserId
              ? `¿Seguro que querés eliminar tu propia cuenta (@${deletingUsuario.username})? Se cerrará tu sesión inmediatamente y esta acción no se puede deshacer.`
              : `¿Seguro que querés eliminar la cuenta de @${deletingUsuario.username} (${deletingUsuario.email})? Esta acción no se puede deshacer.`
            : ""
        }
        confirmLabel="Eliminar cuenta"
        loading={deleting}
        onClose={() => setDeletingUsuario(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
