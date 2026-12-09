import { useCallback, useEffect,useRef , useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ApiError, getAuthToken, getCurrentUserId, assetUrl } from "../api/client";
import { fetchClubById } from "../api/club";
import {
  crearSolicitudClub,
  fetchMiSolicitudPorClub,
} from "../api/solicitud";
import type { Club } from "../entities/club";
import type { SolicitudClub } from "../entities/solicitud";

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
  const postsRef = useRef<HTMLDivElement>(null);

  const [isLoggedIn] = useState(() => Boolean(getAuthToken()));
  const [currentUserId] = useState<number | null>(() => getCurrentUserId());

  const [solicitud, setSolicitud] = useState<SolicitudClub | null>(null);
  const [cargandoSolicitud, setCargandoSolicitud] = useState(false);
  const [errorCargaSolicitud, setErrorCargaSolicitud] = useState<string | null>(
    null,
  );
  const [enviandoSolicitud, setEnviandoSolicitud] = useState(false);
  const [mensajeSolicitud, setMensajeSolicitud] = useState<string | null>(null);
  const [errorSolicitud, setErrorSolicitud] = useState<string | null>(null);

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
  }, [id]);

  const handleCompartir = () => {
    navigator.clipboard.writeText(window.location.href);
  const esAdminDelClub = Boolean(
    isLoggedIn &&
      currentUserId != null &&
      club?.admin?.idUsuario != null &&
      club.admin.idUsuario === currentUserId,
  );

  useEffect(() => {
    if (!club || !isLoggedIn || esAdminDelClub) return;
    void cargarMiSolicitud(club.idClub);
  }, [club, isLoggedIn, esAdminDelClub, cargarMiSolicitud]);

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
      } else {
        setMensajeSolicitud(
          "Tu solicitud de ingreso fue enviada y está pendiente de aprobación.",
        );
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
          {club.libroMes && (
            <Link to={`/libros/${club.libroMes.idLibro}`} className="club-book-month">
              <span className="club-book-month-label">Libro del mes</span>
              <div className="club-book-month-cover">
                {club.libroMes.urlPortada ? (
                  <img src={assetUrl(club.libroMes.urlPortada)} alt={club.libroMes.titulo} />
                ) : (
                  <span>{club.libroMes.titulo.slice(0, 1)}</span>
                )}
              </div>
              <p className="club-book-month-title">{club.libroMes.titulo}</p>
              {club.mesAnio && <p className="club-book-month-date">{club.mesAnio}</p>}
            </Link>
          )}
          <div className="club-detail-actions">
            <button className="primary">Unirme</button>
            <button className="ghost" onClick={() => postsRef.current?.scrollIntoView({ behavior: "smooth" })}>
              Ver posteos
            </button>
            <button className="ghost" onClick={handleCompartir}>
              Compartir
            </button>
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

          {club.descrip && (
            <div className="book-synopsis">
              <h2>Descripción</h2>
              <p>{club.descrip}</p>
            </div>
          )}

          {club.posteos && club.posteos.length > 0 && (
            <div className="club-posts-section" ref={postsRef}>
              <h2>Posteos</h2>
              {club.posteos.map((post) => (
                <div key={post.idPosteo} className="club-post-card">
                  <div className="club-post-header">
                    <span className="club-post-author">
                      {post.usuario?.nombre} {post.usuario?.apellido}
                    </span>
                    <span className="club-post-date">
                      {new Date(post.fechaHoraCreacion).toLocaleDateString("es-AR", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="club-post-content">{post.contenido}</p>
                </div>
              ))}
            </div>
          )}

          {club.posteos && club.posteos.length === 0 && (
            <div className="club-posts-section" ref={postsRef}>
              <h2>Posteos</h2>
              <p className="status-text">Este club aún no tiene posteos.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
}
