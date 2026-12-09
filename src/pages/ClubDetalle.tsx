import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ApiError,
  getAuthToken,
  getCurrentUserId,
  isCurrentUserAdmin,
} from "../api/client";
import { fetchClubById } from "../api/club";
import {
  crearSolicitudClub,
  fetchMiSolicitudPorClub,
  fetchSolicitudesPendientesPorClub,
} from "../api/solicitud";
import { ClubMiembrosSection } from "../components/ClubMiembrosSection";
import type { Club } from "../entities/club";
import type { SolicitudClub } from "../entities/solicitud";
import { useClubMiembros } from "../hooks/useClubMiembros";

type EstadoNormalizado = "pendiente" | "aceptado" | "rechazado";

function normalizarEstado(estado?: string | null): EstadoNormalizado | null {
  if (!estado) return null;
  const clean = estado.trim().toLowerCase();
  if (clean === "pendiente" || clean === "aceptado" || clean === "rechazado") {
    return clean;
  }
  return null;
}

export default function ClubDetalle() {
  const { id } = useParams<{ id: string }>();
  const [club, setClub] = useState<Club | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isLoggedIn] = useState(() => Boolean(getAuthToken()));
  const [currentUserId] = useState<number | null>(() => getCurrentUserId());
  const [isGlobalAdmin] = useState(() => isCurrentUserAdmin());

  const [solicitud, setSolicitud] = useState<SolicitudClub | null>(null);
  const [cargandoSolicitud, setCargandoSolicitud] = useState(false);
  const [errorCargaSolicitud, setErrorCargaSolicitud] = useState<string | null>(
    null,
  );
  const [enviandoSolicitud, setEnviandoSolicitud] = useState(false);
  const [mensajeSolicitud, setMensajeSolicitud] = useState<string | null>(null);
  const [errorSolicitud, setErrorSolicitud] = useState<string | null>(null);

  const [cantidadPendientes, setCantidadPendientes] = useState<number | null>(
    null,
  );
  const {
    miembros,
    cargandoMiembros,
    errorMiembros,
    cargarMiembros,
    resetearMiembros,
  } = useClubMiembros();

  const cargarCantidadPendientes = useCallback(async (idClub: number) => {
    try {
      const pendientes = await fetchSolicitudesPendientesPorClub(idClub);
      setCantidadPendientes(pendientes.length);
    } catch {
      setCantidadPendientes(null);
    }
  }, []);

  const cargarMiSolicitud = useCallback(async (idClub: number) => {
    setCargandoSolicitud(true);
    setErrorCargaSolicitud(null);
    try {
      const data = await fetchMiSolicitudPorClub(idClub);
      setSolicitud(data);
    } catch (err) {
      setErrorCargaSolicitud(
        err instanceof Error
          ? err.message
          : "No se pudo verificar el estado de tu solicitud.",
      );
    } finally {
      setCargandoSolicitud(false);
    }
  }, []);

  useEffect(() => {
    if (!id) return;
    const idNum = Number(id);
    if (!Number.isFinite(idNum)) {
      setError("ID de club inválido");
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    setSolicitud(null);
    setErrorCargaSolicitud(null);
    setMensajeSolicitud(null);
    setErrorSolicitud(null);
    setCantidadPendientes(null);
    resetearMiembros();

    fetchClubById(idNum)
      .then((data) => {
        if (!active) return;
        setClub(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Error cargando club");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, resetearMiembros]);

  const esAdminDelClub = Boolean(
    isLoggedIn &&
      currentUserId != null &&
      club?.admin?.idUsuario != null &&
      club.admin.idUsuario === currentUserId,
  );

  const puedeGestionarSolicitudes = Boolean(
    isLoggedIn && (esAdminDelClub || isGlobalAdmin),
  );

  useEffect(() => {
    if (!club) return;
    void cargarMiembros(club.idClub);
  }, [club, cargarMiembros]);

  useEffect(() => {
    if (!club || !isLoggedIn || esAdminDelClub) return;
    void cargarMiSolicitud(club.idClub);
  }, [club, isLoggedIn, esAdminDelClub, cargarMiSolicitud]);

  useEffect(() => {
    if (!club || !puedeGestionarSolicitudes) {
      setCantidadPendientes(null);
      return;
    }
    void cargarCantidadPendientes(club.idClub);
  }, [club, puedeGestionarSolicitudes, cargarCantidadPendientes]);

  const handleSolicitarIngreso = async () => {
    if (!club) return;
    setEnviandoSolicitud(true);
    setErrorSolicitud(null);
    setMensajeSolicitud(null);

    try {
      const creada = await crearSolicitudClub(club.idClub);
      setSolicitud(creada);
      const estado = normalizarEstado(creada.estado);
      if (estado === "aceptado") {
        setMensajeSolicitud("¡Te uniste al club! Ya sos miembro.");
        void cargarMiembros(club.idClub, { silent: true });
      } else {
        setMensajeSolicitud(
          "Tu solicitud de ingreso fue enviada y está pendiente de aprobación.",
        );
        if (puedeGestionarSolicitudes) {
          void cargarCantidadPendientes(club.idClub);
        }
      }
    } catch (err) {
      setErrorSolicitud(
        err instanceof Error
          ? err.message
          : "No se pudo enviar la solicitud de ingreso. Intentá nuevamente.",
      );
      if (err instanceof ApiError && err.status === 409) {
        await cargarMiSolicitud(club.idClub);
      }
    } finally {
      setEnviandoSolicitud(false);
    }
  };

  if (loading) {
    return (
      <div className="page">
        <p className="status-text">Cargando club...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <p className="status-text error-text">{error}</p>
      </div>
    );
  }

  if (!club) {
    return (
      <div className="page">
        <p className="status-text">Club no encontrado.</p>
      </div>
    );
  }

  const estadoSolicitud = normalizarEstado(solicitud?.estado);
  const esPrivado = Boolean(club.privado);

  const renderControlesMembresia = () => {
    if (esAdminDelClub) {
      return (
        <span className="club-membership-badge status-admin">
          Sos administrador de este club
        </span>
      );
    }

    if (cargandoSolicitud) {
      return (
        <span className="status-text">
          Verificando estado de tu solicitud...
        </span>
      );
    }

    if (errorCargaSolicitud) {
      return null;
    }

    if (estadoSolicitud === "aceptado") {
      return (
        <span className="club-membership-badge status-aceptado">
          Ya sos miembro
        </span>
      );
    }

    if (estadoSolicitud === "pendiente") {
      return (
        <span className="club-membership-badge status-pendiente">
          Solicitud pendiente
        </span>
      );
    }

    if (estadoSolicitud === "rechazado") {
      return (
        <>
          <span className="club-membership-badge status-rechazado">
            Solicitud rechazada
          </span>
          <button
            type="button"
            className="primary"
            disabled={enviandoSolicitud}
            onClick={() => void handleSolicitarIngreso()}
          >
            {enviandoSolicitud
              ? "Enviando..."
              : esPrivado
                ? "Volver a solicitar"
                : "Unirme"}
          </button>
        </>
      );
    }

    return (
      <button
        type="button"
        className="primary"
        disabled={enviandoSolicitud}
        onClick={() => void handleSolicitarIngreso()}
      >
        {enviandoSolicitud
          ? "Enviando..."
          : esPrivado
            ? "Solicitar ingreso"
            : "Unirme"}
      </button>
    );
  };

  return (
    <div className="page">
      <div className="book-detail-grid">
        <div className="book-cover-container">
          <div className="book-cover">
            <div className="book-cover-placeholder">
              <span>{club.nombreClub.slice(0, 1)}</span>
            </div>
          </div>
        </div>
        <div className="book-info">
          <h1>{club.nombreClub}</h1>
          <div className="book-meta">
            <span className="club-privacy-tag">
              {esPrivado ? "🔒 Club privado" : "🌐 Club público"}
            </span>
            {club.genero && <span>Género: {club.genero.nombreGen}</span>}
            {club.admin && (
              <span>
                Administrador: {club.admin.nombre} {club.admin.apellido}
              </span>
            )}
          </div>
          {club.descrip && (
            <div className="book-synopsis">
              <h2>Descripción</h2>
              <p>{club.descrip}</p>
            </div>
          )}

          <div className="club-actions-panel">
            {!isLoggedIn ? (
              <>
                <div className="club-actions-row">
                  <button type="button" className="ghost">
                    Ver posteos
                  </button>
                </div>
                <div className="review-login-prompt">
                  <p>Iniciá sesión para unirte a este club de lectura.</p>
                  <Link to="/login" className="ghost">
                    Iniciar sesión
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div className="club-actions-row">
                  {renderControlesMembresia()}
                  {puedeGestionarSolicitudes &&
                    (esPrivado ||
                      (cantidadPendientes != null &&
                        cantidadPendientes > 0)) && (
                      <Link
                        to={`/clubes/${club.idClub}/solicitudes`}
                        className="ghost club-manage-btn"
                      >
                        <span>Gestionar solicitudes</span>
                        {cantidadPendientes != null &&
                          cantidadPendientes > 0 && (
                            <span className="club-pending-count">
                              {cantidadPendientes}
                            </span>
                          )}
                      </Link>
                    )}
                  <button type="button" className="ghost">
                    Ver posteos
                  </button>
                </div>

                {errorCargaSolicitud && (
                  <div className="club-membership-error-box">
                    <p className="review-feedback error">
                      {errorCargaSolicitud}
                    </p>
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => void cargarMiSolicitud(club.idClub)}
                    >
                      Reintentar
                    </button>
                  </div>
                )}

                {mensajeSolicitud && (
                  <p className="review-feedback success">{mensajeSolicitud}</p>
                )}
                {errorSolicitud && (
                  <p className="review-feedback error">{errorSolicitud}</p>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <ClubMiembrosSection
        miembros={miembros}
        loading={cargandoMiembros}
        error={errorMiembros}
        onRetry={() => void cargarMiembros(club.idClub)}
      />
    </div>
  );
}
