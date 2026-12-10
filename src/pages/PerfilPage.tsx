import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  assetUrl,
  clearSession,
  getCurrentUserId,
  syncCurrentUserSession,
} from "../api/client";
import { fetchMisLecturas } from "../api/lectura";
import {
  actualizarUsuario,
  eliminarUsuario,
  fetchClubesDeUsuario,
  fetchUsuarioById,
  subirFotoPerfilUsuario,
} from "../api/usuario";
import type { UsuarioClub } from "../api/usuario";
import ImageUploader from "../components/ImageUploader";
import { ConfirmModal } from "../components/ReportModal";
import type { Lectura } from "../entities/lectura";
import type { Usuario } from "../entities/usuario";

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z]).{8,}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface PerfilPageProps {
  mode?: "view" | "edit";
}

interface PerfilLocationState {
  feedbackSuccess?: string;
}

function formatRolLabel(rol?: string | null): string {
  const normalized = (rol ?? "").trim().toLowerCase();
  if (normalized === "admin") return "Administrador";
  if (normalized === "moderator") return "Moderador";
  return "Lector";
}

function normalizeEstado(estado?: string | null): string {
  return (estado ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function WrenchIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
    </svg>
  );
}

export default function PerfilPage({ mode = "view" }: PerfilPageProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const userId = getCurrentUserId();
  const isEditMode = mode === "edit";

  const locationState = location.state as PerfilLocationState | null;
  const [viewSuccess, setViewSuccess] = useState<string | null>(
    locationState?.feedbackSuccess ?? null,
  );

  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [lecturas, setLecturas] = useState<Lectura[]>([]);
  const [clubes, setClubes] = useState<UsuarioClub[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Formulario de datos personales
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [nuevaFoto, setNuevaFoto] = useState<File | null>(null);
  const [uploaderKey, setUploaderKey] = useState(0);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  // Formulario de cambio de contraseña
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  // Eliminación de cuenta
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    const state = location.state as PerfilLocationState | null;
    setViewSuccess(state?.feedbackSuccess ?? null);
  }, [location.state, mode]);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setLoadError(null);

    const lecturasPromise = isEditMode
      ? Promise.resolve<Lectura[]>([])
      : fetchMisLecturas().catch(() => []);
    const clubesPromise = isEditMode
      ? Promise.resolve<UsuarioClub[]>([])
      : fetchClubesDeUsuario(userId).catch(() => []);

    Promise.all([fetchUsuarioById(userId), lecturasPromise, clubesPromise])
      .then(([data, misLecturas, misClubes]) => {
        if (!active) return;
        setUsuario(data);
        setLecturas(misLecturas);
        setClubes(misClubes);
        setNombre(data.nombre ?? "");
        setApellido(data.apellido ?? "");
        setUsername(data.username ?? "");
        setEmail(data.email ?? "");
        syncCurrentUserSession({
          username: data.username,
          urlFotoPerfil: data.urlFotoPerfil,
          rol: data.rol,
        });
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "No se pudo cargar tu perfil.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId, isEditMode]);

  const { leyendo, leidosCount, quieroLeerCount } = useMemo(() => {
    const enCurso: Lectura[] = [];
    let leidos = 0;
    let quieroLeer = 0;

    for (const lectura of lecturas) {
      const estado = normalizeEstado(lectura.estado);
      if (estado === "leyendo") {
        enCurso.push(lectura);
      } else if (estado === "leido") {
        leidos += 1;
      } else if (estado === "quiero leer") {
        quieroLeer += 1;
      }
    }

    return {
      leyendo: enCurso,
      leidosCount: leidos,
      quieroLeerCount: quieroLeer,
    };
  }, [lecturas]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    setProfileError(null);
    setProfileSuccess(null);

    const nombreTrim = nombre.trim();
    const apellidoTrim = apellido.trim();
    const usernameTrim = username.trim();
    const emailTrim = email.trim();

    if (!nombreTrim || !apellidoTrim || !usernameTrim || !emailTrim) {
      setProfileError("Todos los campos de datos personales son obligatorios.");
      return;
    }
    if (!EMAIL_REGEX.test(emailTrim)) {
      setProfileError("Ingresá un correo electrónico válido.");
      return;
    }

    setSavingProfile(true);
    try {
      let updated = await actualizarUsuario(userId, {
        nombre: nombreTrim,
        apellido: apellidoTrim,
        username: usernameTrim,
        email: emailTrim,
      });

      let photoWarning: string | null = null;
      if (nuevaFoto) {
        try {
          updated = await subirFotoPerfilUsuario(userId, nuevaFoto);
          setNuevaFoto(null);
          setUploaderKey((k) => k + 1);
        } catch (photoErr) {
          photoWarning =
            photoErr instanceof Error
              ? `Tus datos se guardaron, pero falló la subida de la foto: ${photoErr.message}`
              : "Tus datos se guardaron, pero no se pudo actualizar la foto de perfil.";
        }
      }

      setUsuario(updated);
      setNombre(updated.nombre ?? "");
      setApellido(updated.apellido ?? "");
      setUsername(updated.username ?? "");
      setEmail(updated.email ?? "");
      syncCurrentUserSession({
        username: updated.username,
        urlFotoPerfil: updated.urlFotoPerfil,
        rol: updated.rol,
      });

      if (photoWarning) {
        setProfileError(photoWarning);
      } else {
        navigate("/perfil", {
          replace: true,
          state: { feedbackSuccess: "Tu perfil se actualizó correctamente." },
        });
      }
    } catch (err) {
      setProfileError(
        err instanceof Error
          ? err.message
          : "No se pudieron guardar los cambios del perfil.",
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    setPasswordError(null);
    setPasswordSuccess(null);

    if (!PASSWORD_REGEX.test(password)) {
      setPasswordError(
        "La contraseña debe tener al menos 8 caracteres, una mayúscula y una minúscula.",
      );
      return;
    }
    if (password !== confirmPassword) {
      setPasswordError("Las contraseñas ingresadas no coinciden.");
      return;
    }

    setSavingPassword(true);
    try {
      await actualizarUsuario(userId, { password });
      setPassword("");
      setConfirmPassword("");
      setPasswordSuccess("Tu contraseña se actualizó correctamente.");
    } catch (err) {
      setPasswordError(
        err instanceof Error
          ? err.message
          : "No se pudo actualizar la contraseña.",
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    if (!userId) return;
    setDeletingAccount(true);
    setDeleteError(null);
    try {
      await eliminarUsuario(userId);
      setConfirmDeleteOpen(false);
      clearSession();
      navigate("/login", { replace: true });
    } catch (err) {
      setConfirmDeleteOpen(false);
      setDeleteError(
        err instanceof Error
          ? err.message
          : "No se pudo eliminar tu cuenta.",
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  if (!userId) {
    return (
      <div className="page">
        <section className="club-access-state">
          <p className="eyebrow">Cuenta personal</p>
          <h2>Iniciá sesión para ver tu perfil</h2>
          <p className="status-text">
            Necesitás una sesión activa para consultar o editar tus datos de
            usuario.
          </p>
          <Link to="/login" className="primary">
            Ir a iniciar sesión
          </Link>
        </section>
      </div>
    );
  }

  const fullName = usuario
    ? [usuario.nombre, usuario.apellido].filter(Boolean).join(" ") ||
      usuario.username
    : "";

  return (
    <div className="page">
      <section className="catalog">
        {loading ? (
          <p className="status-text">Cargando información de tu cuenta...</p>
        ) : loadError ? (
          <div className="feedback-error-banner" role="alert">
            {loadError}
          </div>
        ) : usuario && !isEditMode ? (
          <div className="perfil-centered-shell perfil-view-shell">
            {viewSuccess && (
              <div className="feedback-success-banner" role="status">
                {viewSuccess}
              </div>
            )}

            <article className="perfil-hero-card">
              <div className="perfil-hero-top">
                <span
                  className={`role-badge role-badge-${(usuario.rol ?? "user").toLowerCase()}`}
                >
                  {formatRolLabel(usuario.rol)}
                </span>
                <Link
                  to="/perfil/editar"
                  className="ghost perfil-edit-icon-btn"
                  title="Editar perfil"
                  aria-label="Editar perfil"
                >
                  <WrenchIcon />
                  <span>Editar perfil</span>
                </Link>
              </div>

              <div className="perfil-hero-center">
                <div className="perfil-avatar-ring">
                  <img
                    src={assetUrl(usuario.urlFotoPerfil) || "/logo.png"}
                    alt={`Avatar de ${usuario.username}`}
                  />
                </div>
                <h2 className="perfil-hero-name">{fullName}</h2>
                <p className="perfil-username">@{usuario.username}</p>
                <p className="perfil-email">{usuario.email}</p>
              </div>

              <div className="perfil-stats-row">
                <div className="perfil-stat-pill">
                  <strong>{leyendo.length}</strong>
                  <span>Leyendo</span>
                </div>
                <div className="perfil-stat-pill">
                  <strong>{leidosCount}</strong>
                  <span>Leídos</span>
                </div>
                <div className="perfil-stat-pill">
                  <strong>{quieroLeerCount}</strong>
                  <span>Quiero leer</span>
                </div>
                <div className="perfil-stat-pill">
                  <strong>{clubes.length}</strong>
                  <span>Clubes</span>
                </div>
              </div>
            </article>

            <div className="perfil-activity-grid">
              <section className="perfil-card">
                <div className="perfil-card-header perfil-card-header-row">
                  <div>
                    <p className="eyebrow">Lecturas en curso</p>
                    <h3>Libros que estoy leyendo</h3>
                  </div>
                  <Link to="/mi-lista" className="book-saga-link">
                    Ver mi lista →
                  </Link>
                </div>

                {leyendo.length === 0 ? (
                  <div className="perfil-empty-reading">
                    <p className="status-text">
                      Todavía no tenés libros marcados como «Leyendo».
                    </p>
                    <Link to="/libros" className="ghost">
                      Explorar libros
                    </Link>
                  </div>
                ) : (
                  <div className="perfil-reading-list">
                    {leyendo.map((lectura) => {
                      const libro = lectura.libro;
                      const autoresTexto = libro.autores
                        ?.map((a) => `${a.nombre} ${a.apellido}`)
                        .join(", ");

                      return (
                        <Link
                          key={lectura.idLectura}
                          to={`/libros/${libro.idLibro}`}
                          className="perfil-reading-item"
                        >
                          <div className="perfil-reading-cover">
                            {libro.urlPortada ? (
                              <img
                                src={assetUrl(libro.urlPortada) ?? ""}
                                alt={libro.titulo}
                              />
                            ) : (
                              <span>{libro.titulo.slice(0, 1)}</span>
                            )}
                          </div>
                          <div className="perfil-reading-info">
                            <strong>{libro.titulo}</strong>
                            {autoresTexto && <span>{autoresTexto}</span>}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="perfil-card">
                <div className="perfil-card-header perfil-card-header-row">
                  <div>
                    <p className="eyebrow">Comunidad</p>
                    <h3>Clubes a los que pertenezco</h3>
                  </div>
                  <Link to="/clubes" className="book-saga-link">
                    Explorar clubes →
                  </Link>
                </div>

                {clubes.length === 0 ? (
                  <div className="perfil-empty-reading">
                    <p className="status-text">
                      Todavía no pertenecés a ningún club de lectura.
                    </p>
                    <Link to="/clubes" className="ghost">
                      Ver clubes
                    </Link>
                  </div>
                ) : (
                  <div className="perfil-clubes-list">
                    {clubes.map((club) => (
                      <Link
                        key={club.idClub}
                        to={`/clubes/${club.idClub}`}
                        className="perfil-club-item"
                      >
                        <div className="perfil-club-top">
                          <strong>{club.nombreClub}</strong>
                          <span
                            className={`perfil-club-tag ${
                              club.esAdministradorClub
                                ? "perfil-club-tag-admin"
                                : ""
                            }`}
                          >
                            {club.esAdministradorClub
                              ? "Administrador de club"
                              : "Miembro"}
                          </span>
                        </div>
                        <div className="perfil-club-meta">
                          {club.genero && <span>{club.genero}</span>}
                          <span>{club.privado ? "Privado" : "Público"}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        ) : usuario ? (
          <div className="perfil-centered-shell">
            <Link to="/perfil" className="club-back-link">
              ← Volver a mi perfil
            </Link>

            <div className="perfil-edit-banner">
              <img
                src={assetUrl(usuario.urlFotoPerfil) || "/logo.png"}
                alt={`Avatar de ${usuario.username}`}
                className="perfil-edit-banner-avatar"
              />
              <div>
                <p className="eyebrow">Configuración de cuenta</p>
                <h2 className="perfil-edit-banner-title">Editar perfil</h2>
                <p className="perfil-username">@{usuario.username}</p>
              </div>
            </div>

            <form className="perfil-card" onSubmit={handleSaveProfile}>
              <div className="perfil-card-header">
                <p className="eyebrow">Información general</p>
                <h3>Datos personales</h3>
              </div>

              {profileError && (
                <div className="feedback-error-banner" role="alert">
                  {profileError}
                </div>
              )}
              {profileSuccess && (
                <div className="feedback-success-banner" role="status">
                  {profileSuccess}
                </div>
              )}

              <div className="admin-form-grid">
                <div className="admin-field">
                  <label htmlFor="perfil-nombre">Nombre</label>
                  <input
                    id="perfil-nombre"
                    type="text"
                    className="admin-input"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    disabled={savingProfile}
                    required
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="perfil-apellido">Apellido</label>
                  <input
                    id="perfil-apellido"
                    type="text"
                    className="admin-input"
                    value={apellido}
                    onChange={(e) => setApellido(e.target.value)}
                    disabled={savingProfile}
                    required
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="perfil-username">Nombre de usuario</label>
                  <input
                    id="perfil-username"
                    type="text"
                    className="admin-input"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={savingProfile}
                    required
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="perfil-email">Correo electrónico</label>
                  <input
                    id="perfil-email"
                    type="email"
                    className="admin-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={savingProfile}
                    required
                  />
                </div>

                <div className="admin-field admin-field-full">
                  <label>Foto de perfil (JPG, PNG o WEBP, máx. 5 MB)</label>
                  <ImageUploader
                    key={uploaderKey}
                    onImageUpload={setNuevaFoto}
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  />
                </div>
              </div>

              <div className="perfil-card-actions">
                <Link to="/perfil" className="ghost">
                  Cancelar
                </Link>
                <button
                  type="submit"
                  className="primary"
                  disabled={savingProfile}
                >
                  {savingProfile ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </form>

            <form className="perfil-card" onSubmit={handleSavePassword}>
              <div className="perfil-card-header">
                <p className="eyebrow">Seguridad</p>
                <h3>Cambiar contraseña</h3>
                <p className="status-text">
                  Mínimo 8 caracteres, al menos una mayúscula y una minúscula.
                </p>
              </div>

              {passwordError && (
                <div className="feedback-error-banner" role="alert">
                  {passwordError}
                </div>
              )}
              {passwordSuccess && (
                <div className="feedback-success-banner" role="status">
                  {passwordSuccess}
                </div>
              )}

              <div className="admin-form-grid">
                <div className="admin-field">
                  <label htmlFor="perfil-password">Nueva contraseña</label>
                  <input
                    id="perfil-password"
                    type="password"
                    className="admin-input"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (passwordError) setPasswordError(null);
                    }}
                    disabled={savingPassword}
                    required
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="perfil-confirm-password">
                    Confirmar nueva contraseña
                  </label>
                  <input
                    id="perfil-confirm-password"
                    type="password"
                    className="admin-input"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (passwordError) setPasswordError(null);
                    }}
                    disabled={savingPassword}
                    required
                  />
                </div>
              </div>

              <div className="perfil-card-actions">
                <button
                  type="submit"
                  className="ghost"
                  disabled={savingPassword}
                >
                  {savingPassword ? "Actualizando..." : "Actualizar contraseña"}
                </button>
              </div>
            </form>

            <section className="perfil-card perfil-danger-card">
              <div className="perfil-card-header">
                <p className="eyebrow">Zona de peligro</p>
                <h3>Eliminar cuenta</h3>
                <p className="status-text">
                  Esta acción elimina tu cuenta y tu lista de lectura de forma
                  permanente y no se puede deshacer.
                </p>
              </div>

              {deleteError && (
                <div className="feedback-error-banner" role="alert">
                  {deleteError}
                </div>
              )}

              <div className="perfil-card-actions">
                <button
                  type="button"
                  className="admin-danger-btn"
                  onClick={() => {
                    setDeleteError(null);
                    setConfirmDeleteOpen(true);
                  }}
                  disabled={deletingAccount}
                >
                  Eliminar mi cuenta
                </button>
              </div>
            </section>
          </div>
        ) : null}
      </section>

      <ConfirmModal
        isOpen={confirmDeleteOpen}
        title="Eliminar cuenta"
        message="¿Seguro que querés eliminar tu cuenta de Chapter One? Se perderán tus datos y tu lista de lectura, y esta acción no se puede deshacer."
        confirmLabel="Sí, eliminar mi cuenta"
        loading={deletingAccount}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDeleteAccount}
      />
    </div>
  );
}
