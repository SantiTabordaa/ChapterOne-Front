import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ApiError,
  assetUrl,
  getAuthToken,
  getCurrentUserId,
  isCurrentUserAdmin,
} from "../api/client";
import {
  actualizarPosteoClub,
  crearPosteoClub,
  eliminarMiembroClub,
  eliminarPosteoClub,
  fetchClubById,
  fetchResenasLibroMesClub,
} from "../api/club";
import {
  denunciarResena,
  desestimarDenunciaResena,
  eliminarResena,
} from "../api/resena";
import {
  crearSolicitudClub,
  fetchMiSolicitudPorClub,
  fetchSolicitudesPendientesPorClub,
} from "../api/solicitud";
import { ConfirmModal, ReportModal } from "../components/ReportModal";
import { TrashIcon, UserAvatar } from "../components/UiIcons";
import {
  ordenarResenas,
  ResenaCard,
  type OrdenResenas,
} from "../components/ResenaCard";
import type { ClubDetalleDTO, MiembroClub } from "../entities/club";
import type { Resena } from "../entities/resena";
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

function formatearMesAnio(mesAnio?: string | null): string {
  if (!mesAnio) return "";
  const match = mesAnio.trim().match(/^(\d{4})-(\d{1,2})$/);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const date = new Date(year, month, 1);
    if (!isNaN(date.getTime())) {
      const texto = date.toLocaleDateString("es-AR", {
        month: "long",
        year: "numeric",
      });
      return texto.charAt(0).toUpperCase() + texto.slice(1);
    }
  }
  return mesAnio;
}

function nombreUsuarioResumen(
  usuario?: {
    nombre?: string | null;
    apellido?: string | null;
    username?: string | null;
  } | null,
): string {
  if (!usuario) return "Usuario de ChapterOne";
  const completo = `${usuario.nombre ?? ""} ${usuario.apellido ?? ""}`.trim();
  return completo || usuario.username || "Usuario de ChapterOne";
}

export default function ClubDetalle() {
  const { id } = useParams<{ id: string }>();

  const [club, setClub] = useState<ClubDetalleDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isLoggedIn] = useState(() => Boolean(getAuthToken()));
  const [currentUserId] = useState<number | null>(() => getCurrentUserId());
  const [isAdminGlobal] = useState(() => isCurrentUserAdmin());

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

  const [resenas, setResenas] = useState<Resena[]>([]);
  const [cargandoResenas, setCargandoResenas] = useState(false);
  const [errorResenas, setErrorResenas] = useState<string | null>(null);
  const [mensajeResena, setMensajeResena] = useState<string | null>(null);
  const [ordenResenas, setOrdenResenas] = useState<OrdenResenas>("recientes");
  const [enviandoAccionResena, setEnviandoAccionResena] = useState(false);
  const [resenaADenunciar, setResenaADenunciar] = useState<Resena | null>(null);
  const [resenaAEliminar, setResenaAEliminar] = useState<{
    idResena: number;
    esMia: boolean;
  } | null>(null);

  const [copiado, setCopiado] = useState(false);

  const [contenidoPosteo, setContenidoPosteo] = useState("");
  const [enviandoPosteo, setEnviandoPosteo] = useState(false);
  const [errorPosteo, setErrorPosteo] = useState<string | null>(null);
  const [mensajePosteo, setMensajePosteo] = useState<string | null>(null);
  const [posteoAEliminar, setPosteoAEliminar] = useState<{
    idPosteo: number;
    esMio: boolean;
  } | null>(null);
  const [eliminandoPosteo, setEliminandoPosteo] = useState(false);
  const [editandoPosteoId, setEditandoPosteoId] = useState<number | null>(null);
  const [contenidoEdicionPosteo, setContenidoEdicionPosteo] = useState("");
  const [guardandoEdicionPosteo, setGuardandoEdicionPosteo] = useState(false);

  const [miembroAEliminar, setMiembroAEliminar] = useState<MiembroClub | null>(
    null,
  );
  const [confirmarAbandono, setConfirmarAbandono] = useState(false);
  const [eliminandoMiembro, setEliminandoMiembro] = useState(false);
  const [mensajeMiembros, setMensajeMiembros] = useState<string | null>(null);
  const [errorMiembros, setErrorMiembros] = useState<string | null>(null);

  const cargarResenas = useCallback(async (idClub: number) => {
    setCargandoResenas(true);
    setErrorResenas(null);
    try {
      const lista = await fetchResenasLibroMesClub(idClub);
      setResenas(lista);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setResenas([]);
      } else {
        setErrorResenas(
          err instanceof Error
            ? err.message
            : "No se pudieron cargar las reseñas del libro del mes.",
        );
      }
    } finally {
      setCargandoResenas(false);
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

  const cargarCantidadPendientes = useCallback(async (idClub: number) => {
    try {
      const pendientes = await fetchSolicitudesPendientesPorClub(idClub);
      setCantidadPendientes(pendientes.length);
    } catch {
      setCantidadPendientes(null);
    }
  }, []);

  const recargarClub = useCallback(async (idClub: number) => {
    const actualizado = await fetchClubById(idClub);
    setClub(actualizado);
    if (actualizado.puedeVerContenidoInterno && actualizado.libroMes) {
      await cargarResenas(idClub);
    } else {
      setResenas([]);
    }
  }, [cargarResenas]);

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
    setResenas([]);
    setErrorResenas(null);
    setMensajeResena(null);
    setContenidoPosteo("");
    setErrorPosteo(null);
    setMensajePosteo(null);
    setEditandoPosteoId(null);
    setContenidoEdicionPosteo("");
    setMiembroAEliminar(null);
    setConfirmarAbandono(false);
    setMensajeMiembros(null);
    setErrorMiembros(null);

    fetchClubById(idNum)
      .then((data) => {
        if (!active) return;
        setClub(data);
        if (data.puedeVerContenidoInterno && data.libroMes) {
          void cargarResenas(idNum);
        }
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
  }, [id, cargarResenas]);

  const esAdminDelClub = Boolean(
    isLoggedIn &&
      currentUserId != null &&
      club?.admin?.idUsuario != null &&
      club.admin.idUsuario === currentUserId,
  );

  const puedeGestionarSolicitudes = esAdminDelClub;

  useEffect(() => {
    if (!club || !isLoggedIn || esAdminDelClub) return;
    void cargarMiSolicitud(club.idClub);
  }, [club?.idClub, isLoggedIn, esAdminDelClub, cargarMiSolicitud]);

  const handleCompartir = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2200);
    } catch {
      // Silencioso si el navegador bloquea el portapapeles
    }
  };

  const handleCrearPosteo = async (e: FormEvent) => {
    e.preventDefault();
    if (!club) return;

    const texto = contenidoPosteo.trim();
    if (!texto) {
      setErrorPosteo("Escribí un mensaje antes de publicar.");
      return;
    }

    setEnviandoPosteo(true);
    setErrorPosteo(null);
    setMensajePosteo(null);

    try {
      const nuevo = await crearPosteoClub(club.idClub, texto);
      setClub((prev) =>
        prev ? { ...prev, posteos: [nuevo, ...prev.posteos] } : prev,
      );
      setContenidoPosteo("");
      setMensajePosteo("¡Tu posteo fue publicado!");
    } catch (err) {
      setErrorPosteo(
        err instanceof Error
          ? err.message
          : "No se pudo publicar el posteo. Intentá nuevamente.",
      );
    } finally {
      setEnviandoPosteo(false);
    }
  };

  const confirmarEliminarPosteo = async () => {
    if (!posteoAEliminar) return;
    setEliminandoPosteo(true);
    setErrorPosteo(null);
    setMensajePosteo(null);
    try {
      await eliminarPosteoClub(posteoAEliminar.idPosteo);
      setClub((prev) =>
        prev
          ? {
              ...prev,
              posteos: prev.posteos.filter(
                (p) => p.idPosteo !== posteoAEliminar.idPosteo,
              ),
            }
          : prev,
      );
      setPosteoAEliminar(null);
      if (editandoPosteoId === posteoAEliminar.idPosteo) {
        setEditandoPosteoId(null);
        setContenidoEdicionPosteo("");
      }
      setMensajePosteo("Posteo eliminado.");
    } catch (err) {
      setErrorPosteo(
        err instanceof Error ? err.message : "No se pudo eliminar el posteo.",
      );
      setPosteoAEliminar(null);
    } finally {
      setEliminandoPosteo(false);
    }
  };

  const handleIniciarEdicionPosteo = (idPosteo: number, contenido: string) => {
    setEditandoPosteoId(idPosteo);
    setContenidoEdicionPosteo(contenido);
    setErrorPosteo(null);
    setMensajePosteo(null);
  };

  const handleCancelarEdicionPosteo = () => {
    setEditandoPosteoId(null);
    setContenidoEdicionPosteo("");
    setMiembroAEliminar(null);
    setConfirmarAbandono(false);
    setMensajeMiembros(null);
    setErrorMiembros(null);
    setErrorPosteo(null);
  };

  const handleGuardarEdicionPosteo = async (e: FormEvent, idPosteo: number) => {
    e.preventDefault();
    const texto = contenidoEdicionPosteo.trim();
    if (!texto) {
      setErrorPosteo("El contenido del posteo no puede estar vacío.");
      return;
    }

    setGuardandoEdicionPosteo(true);
    setErrorPosteo(null);
    setMensajePosteo(null);
    try {
      const actualizado = await actualizarPosteoClub(idPosteo, texto);
      setClub((prev) =>
        prev
          ? {
              ...prev,
              posteos: prev.posteos.map((p) =>
                p.idPosteo === actualizado.idPosteo ? actualizado : p,
              ),
            }
          : prev,
      );
      setEditandoPosteoId(null);
      setContenidoEdicionPosteo("");
      setMensajePosteo("Posteo actualizado.");
    } catch (err) {
      setErrorPosteo(
        err instanceof Error ? err.message : "No se pudo actualizar el posteo.",
      );
    } finally {
      setGuardandoEdicionPosteo(false);
    }
  };

  const confirmarEliminarMiembro = async () => {
    if (!miembroAEliminar || !club) return;
    setEliminandoMiembro(true);
    setErrorMiembros(null);
    setMensajeMiembros(null);
    try {
      await eliminarMiembroClub(club.idClub, miembroAEliminar.idUsuario);
      const nombreEliminado = nombreUsuarioResumen(miembroAEliminar);
      const eraYo =
        currentUserId != null && miembroAEliminar.idUsuario === currentUserId;
      setMiembroAEliminar(null);
      if (eraYo) {
        setSolicitud(null);
        setMensajeSolicitud("Abandonaste el club.");
      } else {
        setMensajeMiembros(`${nombreEliminado} fue eliminado del club.`);
      }
      await recargarClub(club.idClub);
    } catch (err) {
      setErrorMiembros(
        err instanceof Error
          ? err.message
          : "No se pudo eliminar al miembro del club.",
      );
      setMiembroAEliminar(null);
    } finally {
      setEliminandoMiembro(false);
    }
  };

  const confirmarAbandonarClub = async () => {
    if (!club || currentUserId == null) return;
    setEliminandoMiembro(true);
    setErrorSolicitud(null);
    setMensajeSolicitud(null);
    try {
      await eliminarMiembroClub(club.idClub, currentUserId);
      setConfirmarAbandono(false);
      setSolicitud(null);
      setMensajeSolicitud("Abandonaste el club.");
      await recargarClub(club.idClub);
    } catch (err) {
      setErrorSolicitud(
        err instanceof Error
          ? err.message
          : "No se pudo abandonar el club. Intentá nuevamente.",
      );
      setConfirmarAbandono(false);
    } finally {
      setEliminandoMiembro(false);
    }
  };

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
        await recargarClub(club.idClub);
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

  const confirmarDenunciaResena = async (motivo: string) => {
    if (!resenaADenunciar) return;
    setEnviandoAccionResena(true);
    setErrorResenas(null);
    setMensajeResena(null);
    try {
      const actualizada = await denunciarResena(
        resenaADenunciar.idResena,
        motivo,
      );
      setResenas((prev) =>
        prev.map((r) =>
          r.idResena === actualizada.idResena ? actualizada : r,
        ),
      );
      setResenaADenunciar(null);
      setMensajeResena(
        "La reseña fue denunciada y será revisada por un administrador.",
      );
    } catch (err) {
      setErrorResenas(
        err instanceof Error ? err.message : "No se pudo denunciar la reseña.",
      );
      setResenaADenunciar(null);
    } finally {
      setEnviandoAccionResena(false);
    }
  };

  const confirmarEliminarResena = async () => {
    if (!resenaAEliminar || !club) return;
    setEnviandoAccionResena(true);
    setErrorResenas(null);
    setMensajeResena(null);
    try {
      await eliminarResena(resenaAEliminar.idResena);
      setResenaAEliminar(null);
      setMensajeResena("Reseña eliminada.");
      await recargarClub(club.idClub);
    } catch (err) {
      setErrorResenas(
        err instanceof Error ? err.message : "No se pudo eliminar la reseña.",
      );
      setResenaAEliminar(null);
    } finally {
      setEnviandoAccionResena(false);
    }
  };

  const handleDesestimarDenuncia = async (idResena: number) => {
    setEnviandoAccionResena(true);
    setErrorResenas(null);
    setMensajeResena(null);
    try {
      const actualizada = await desestimarDenunciaResena(idResena);
      setResenas((prev) =>
        prev.map((r) =>
          r.idResena === actualizada.idResena ? actualizada : r,
        ),
      );
      setMensajeResena("Se quitó la denuncia de la reseña.");
    } catch (err) {
      setErrorResenas(
        err instanceof Error
          ? err.message
          : "No se pudo actualizar el estado de la denuncia.",
      );
    } finally {
      setEnviandoAccionResena(false);
    }
  };

  const resenasOrdenadas = useMemo(
    () => ordenarResenas(resenas, ordenResenas),
    [resenas, ordenResenas],
  );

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
  const esPrivado = Boolean(club.esPrivado);
  const esMiembroEfectivo =
    Boolean(club.esMiembro) || esAdminDelClub || estadoSolicitud === "aceptado";
  const puedeVerContenido =
    Boolean(club.puedeVerContenidoInterno) || esMiembroEfectivo || isAdminGlobal;
  const puedeVerPosteos =
    Boolean(club.puedeVerPosteos) || esMiembroEfectivo || isAdminGlobal;
  const puedeGestionarMiembros =
    Boolean(club.puedeGestionar) || esAdminDelClub || isAdminGlobal;

  const tieneMiResena = Boolean(
    currentUserId != null &&
      resenas.some((r) => r.idUsuario === currentUserId),
  );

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

    if (esMiembroEfectivo) {
      return (
        <button
          type="button"
          className="club-leave-btn"
          disabled={eliminandoMiembro}
          onClick={() => setConfirmarAbandono(true)}
        >
          Abandonar club
        </button>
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
      <div className="club-detail-grid">
        <div className="club-main-column book-info">
          <div className="club-header-card">
            <div className="club-header-top">
              <div>
                <p className="eyebrow">Club de lectura</p>
                <h1>{club.nombreClub}</h1>
              </div>
            </div>

            <div className="book-meta">
              <span className="club-privacy-tag">
                {esPrivado ? "🔒 Club privado" : "🌐 Club público"}
              </span>
              <span>
                👥 {club.cantidadMiembros}{" "}
                {club.cantidadMiembros === 1 ? "miembro" : "miembros"}
              </span>
              {club.admin && (
                <span>
                  Administrador de club: {nombreUsuarioResumen(club.admin)}
                </span>
              )}
            </div>

            {club.genero && (
              <div className="club-genre-row">
                <span className="club-genre-pill">{club.genero}</span>
              </div>
            )}
            {club.descripcion && (
              <div className="club-header-description">
                <h2>Descripción</h2>
                <p>{club.descripcion}</p>
              </div>
            )}

            <div className="club-actions-panel">
              {!isLoggedIn ? (
                <div className="review-login-prompt">
                  <p>
                    Iniciá sesión para unirte a este club de lectura y
                    participar en los posteos.
                  </p>
                  <Link to="/login" className="primary">
                    Iniciar sesión
                  </Link>
                </div>
              ) : (
                <>
                  <div className="club-actions-row">
                    {renderControlesMembresia()}
                    {isAdminGlobal && !esAdminDelClub && (
                      <span className="club-membership-badge status-admin">
                        Permisos de Administrador
                      </span>
                    )}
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
                    <p className="review-feedback success">
                      {mensajeSolicitud}
                    </p>
                  )}
                  {errorSolicitud && (
                    <p className="review-feedback error">{errorSolicitud}</p>
                  )}
                </>
              )}

              <div className="club-secondary-actions">
                {puedeGestionarSolicitudes && (
                  <Link
                    to={`/clubes/${club.idClub}/solicitudes`}
                    className="ghost"
                  >
                    Gestionar solicitudes
                    {cantidadPendientes != null && cantidadPendientes > 0
                      ? ` (${cantidadPendientes})`
                      : ""}
                  </Link>
                )}
                <button
                  type="button"
                  className="ghost"
                  onClick={() => void handleCompartir()}
                >
                  {copiado ? "✓ Enlace copiado" : "Compartir enlace"}
                </button>
              </div>
            </div>
          </div>

          {/* Reseñas del libro del mes hechas por Miembros */}
          {club.libroMes && (
            <section className="book-reviews-section">
              <div className="book-reviews-header">
                <div>
                  <p className="eyebrow">Miembros del club</p>
                  <h2>
                    Reseñas del libro del mes
                    {puedeVerContenido ? ` (${resenas.length})` : ""}
                  </h2>
                </div>

                {puedeVerContenido && resenas.length > 1 && (
                  <select
                    className="review-sort-select"
                    value={ordenResenas}
                    onChange={(e) =>
                      setOrdenResenas(e.target.value as OrdenResenas)
                    }
                    aria-label="Ordenar reseñas del club"
                  >
                    <option value="recientes">Más recientes</option>
                    <option value="mayor">Mayor puntaje</option>
                    <option value="menor">Menor puntaje</option>
                  </select>
                )}
              </div>

              {mensajeResena && (
                <p className="review-feedback success">{mensajeResena}</p>
              )}
              {errorResenas && (
                <p className="review-feedback error">{errorResenas}</p>
              )}

              {!puedeVerContenido ? (
                <div className="club-private-lock">
                  <p>
                    🔒 Este es un club privado. Unite como miembro para leer las
                    reseñas del libro del mes.
                  </p>
                </div>
              ) : cargandoResenas ? (
                <p className="status-text">Cargando reseñas del club...</p>
              ) : resenasOrdenadas.length === 0 ? (
                <div className="review-empty">
                  <p>
                    Todavía ningún miembro reseñó{" "}
                    <strong>{club.libroMes.titulo}</strong>.
                    {esMiembroEfectivo
                      ? " ¡Sé el primero en compartir tu opinión!"
                      : ""}
                  </p>
                </div>
              ) : (
                <div className="review-list">
                  {resenasOrdenadas.map((resena) => {
                    const esMia =
                      currentUserId != null &&
                      resena.idUsuario === currentUserId;
                    const esAutorAdminClub =
                      club.admin?.idUsuario != null &&
                      resena.idUsuario === club.admin.idUsuario;

                    return (
                      <ResenaCard
                        key={resena.idResena}
                        resena={resena}
                        esMia={esMia}
                        esAdminGlobal={isAdminGlobal}
                        badgeExtra={
                          esAutorAdminClub ? "Administrador de club" : null
                        }
                        isLoggedIn={isLoggedIn}
                        deshabilitarAcciones={enviandoAccionResena}
                        onEliminar={(idResena, propia) =>
                          setResenaAEliminar({ idResena, esMia: propia })
                        }
                        onDesestimarDenuncia={(idResena) =>
                          void handleDesestimarDenuncia(idResena)
                        }
                        onDenunciar={(r) => setResenaADenunciar(r)}
                      />
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Posteos del club (visibles en clubes públicos; en clubes privados solo para Miembros y Administrador) */}
          <section id="posteos" className="club-posts-section">
            <div className="book-reviews-header">
              <div>
                <p className="eyebrow">Conversación</p>
                <h2>
                  Posteos{puedeVerPosteos ? ` (${club.posteos.length})` : ""}
                </h2>
              </div>
            </div>

            {!puedeVerPosteos ? (
              <div className="club-private-lock">
                <p>
                  🔒 Este es un club privado. Unite al club para ver los posteos
                  de sus miembros.
                </p>
              </div>
            ) : (
              <>
                {esMiembroEfectivo ? (
                  <form className="club-post-form" onSubmit={handleCrearPosteo}>
                    <label htmlFor="nuevo-posteo-textarea" className="club-post-form-label">
                      Publicar en el club
                    </label>
                    <textarea
                      id="nuevo-posteo-textarea"
                      className="review-textarea"
                      rows={3}
                      maxLength={500}
                      placeholder="Compartí una opinión, pregunta o comentario con los miembros del club..."
                      value={contenidoPosteo}
                      onChange={(e) => {
                        setContenidoPosteo(e.target.value);
                        if (errorPosteo) setErrorPosteo(null);
                        if (mensajePosteo) setMensajePosteo(null);
                      }}
                      disabled={enviandoPosteo}
                    />
                    <div className="club-post-form-footer">
                      <span className="club-post-char-count">
                        {contenidoPosteo.length}/500
                      </span>
                      <button
                        type="submit"
                        className="primary"
                        disabled={enviandoPosteo || contenidoPosteo.trim().length === 0}
                      >
                        {enviandoPosteo ? "Publicando..." : "Publicar posteo"}
                      </button>
                    </div>
                    {mensajePosteo && (
                      <p className="review-feedback success">{mensajePosteo}</p>
                    )}
                    {errorPosteo && (
                      <p className="review-feedback error">{errorPosteo}</p>
                    )}
                  </form>
                ) : (
                  !esPrivado && (
                    <div className="review-login-prompt club-posts-join-prompt">
                      <p>
                        {isLoggedIn
                          ? "Unite al club para publicar posteos."
                          : "Iniciá sesión y unite al club para publicar posteos."}
                      </p>
                      {isLoggedIn ? (
                        <button
                          type="button"
                          className="primary"
                          disabled={enviandoSolicitud || cargandoSolicitud}
                          onClick={() => void handleSolicitarIngreso()}
                        >
                          {enviandoSolicitud ? "Uniéndote..." : "Unirme al club"}
                        </button>
                      ) : (
                        <Link
                          to="/login"
                          state={{ from: `/clubes/${club.idClub}#posteos` }}
                          className="primary"
                        >
                          Iniciar sesión
                        </Link>
                      )}
                    </div>
                  )
                )}

                {!esMiembroEfectivo && mensajePosteo && (
                  <p className="review-feedback success">{mensajePosteo}</p>
                )}
                {!esMiembroEfectivo && errorPosteo && (
                  <p className="review-feedback error">{errorPosteo}</p>
                )}

                {club.posteos.length === 0 ? (
                  <div className="review-empty">
                    <p>Este club aún no tiene posteos.</p>
                  </div>
                ) : (
                  <div className="club-posts-list">
                    {club.posteos.map((post) => {
                      const autorNombre = nombreUsuarioResumen(post.usuario);
                      const esMio =
                        currentUserId != null &&
                        post.usuario?.idUsuario === currentUserId;
                      const esAutorAdminClub =
                        club.admin?.idUsuario != null &&
                        post.usuario?.idUsuario === club.admin.idUsuario;
                      const puedeEditarPost = isLoggedIn && esMio;
                      const puedeEliminarPost =
                        isLoggedIn && (esMio || esAdminDelClub || isAdminGlobal);
                      const estaEditando = editandoPosteoId === post.idPosteo;

                      return (
                        <article
                          key={post.idPosteo}
                          className={`club-post-card ${esMio ? "review-card-own" : ""}`}
                        >
                          <div className="club-post-header">
                            <div className="review-author">
                              <UserAvatar
                                name={autorNombre}
                                urlFotoPerfil={post.usuario?.urlFotoPerfil}
                              />
                              <div>
                                <div className="review-author-name">
                                  <strong>{autorNombre}</strong>
                                  {post.usuario?.username && (
                                    <span className="review-username">
                                      @{post.usuario.username}
                                    </span>
                                  )}
                                  {esAutorAdminClub && (
                                    <span className="review-club-admin-badge">
                                      Administrador de club
                                    </span>
                                  )}
                                  {esMio && (
                                    <span className="review-own-badge">
                                      Tu posteo
                                    </span>
                                  )}
                                </div>
                                <span className="review-date">
                                  {new Date(
                                    post.fechaHoraCreacion,
                                  ).toLocaleDateString("es-AR", {
                                    year: "numeric",
                                    month: "short",
                                    day: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              </div>
                            </div>

                            {(puedeEditarPost || puedeEliminarPost) && (
                              <div className="club-post-header-actions">
                                {puedeEditarPost && !estaEditando && (
                                  <button
                                    type="button"
                                    className="club-post-icon-btn"
                                    aria-label="Editar mi posteo"
                                    title="Editar posteo"
                                    onClick={() =>
                                      handleIniciarEdicionPosteo(
                                        post.idPosteo,
                                        post.contenido,
                                      )
                                    }
                                    disabled={
                                      eliminandoPosteo || guardandoEdicionPosteo
                                    }
                                  >
                                    <svg
                                      viewBox="0 0 24 24"
                                      width="17"
                                      height="17"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      aria-hidden="true"
                                    >
                                      <path d="M12 20h9" />
                                      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                                    </svg>
                                  </button>
                                )}

                                {puedeEliminarPost && (
                                  <button
                                    type="button"
                                    className="club-post-icon-btn danger"
                                    aria-label={
                                      esMio
                                        ? "Eliminar mi posteo"
                                        : "Eliminar posteo"
                                    }
                                    title={
                                      esMio
                                        ? "Eliminar posteo"
                                        : esAdminDelClub
                                          ? "Eliminar posteo (Administrador de club)"
                                          : "Eliminar posteo (Administrador)"
                                    }
                                    onClick={() =>
                                      setPosteoAEliminar({
                                        idPosteo: post.idPosteo,
                                        esMio,
                                      })
                                    }
                                    disabled={
                                      eliminandoPosteo || guardandoEdicionPosteo
                                    }
                                  >
                                    <TrashIcon />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          {estaEditando ? (
                            <form
                              className="club-post-edit-form"
                              onSubmit={(e) =>
                                void handleGuardarEdicionPosteo(e, post.idPosteo)
                              }
                            >
                              <textarea
                                className="review-textarea"
                                rows={3}
                                maxLength={500}
                                value={contenidoEdicionPosteo}
                                onChange={(e) =>
                                  setContenidoEdicionPosteo(e.target.value)
                                }
                                disabled={guardandoEdicionPosteo}
                                aria-label="Editar contenido del posteo"
                              />
                              <div className="club-post-form-footer">
                                <span className="club-post-char-count">
                                  {contenidoEdicionPosteo.length}/500
                                </span>
                                <div className="club-post-edit-actions">
                                  <button
                                    type="button"
                                    className="ghost"
                                    onClick={handleCancelarEdicionPosteo}
                                    disabled={guardandoEdicionPosteo}
                                  >
                                    Cancelar
                                  </button>
                                  <button
                                    type="submit"
                                    className="primary"
                                    disabled={
                                      guardandoEdicionPosteo ||
                                      contenidoEdicionPosteo.trim().length === 0
                                    }
                                  >
                                    {guardandoEdicionPosteo
                                      ? "Guardando..."
                                      : "Guardar"}
                                  </button>
                                </div>
                              </div>
                            </form>
                          ) : (
                            <p className="club-post-content">{post.contenido}</p>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        {/* Columna derecha: Libro del mes */}
        <aside className="club-sidebar">
          <div className="club-month-sidebar-header">
            <p className="eyebrow">
              {club.mesAnio
                ? `Lectura de ${formatearMesAnio(club.mesAnio)}`
                : "Lectura actual"}
            </p>
            <h2>Libro del mes</h2>
          </div>

          {!puedeVerContenido ? (
            <div className="club-private-lock">
              <p>🔒 Unite al club para ver el libro del mes.</p>
            </div>
          ) : club.libroMes ? (
            <article className="club-book-month-card">
              <Link
                to={`/libros/${club.libroMes.idLibro}`}
                className="club-book-month-cover-link"
                aria-label={`Ver ${club.libroMes.titulo}`}
              >
                {club.libroMes.urlPortada ? (
                  <img
                    src={
                      assetUrl(club.libroMes.urlPortada) ??
                      club.libroMes.urlPortada
                    }
                    alt={club.libroMes.titulo}
                    className="club-book-month-cover-img"
                  />
                ) : (
                  <div className="club-book-month-cover-placeholder">
                    <span>
                      {club.libroMes.titulo.slice(0, 1).toUpperCase()}
                    </span>
                  </div>
                )}
              </Link>

              <div className="club-book-month-body">
                <h3>
                  <Link to={`/libros/${club.libroMes.idLibro}`}>
                    {club.libroMes.titulo}
                  </Link>
                </h3>

                {club.libroMes.autores.length > 0 && (
                  <p className="club-book-month-authors">
                    Por{" "}
                    {club.libroMes.autores.map((autor, index) => (
                      <span key={autor.idAutor}>
                        <Link to={`/autores/${autor.idAutor}`}>
                          {autor.nombre} {autor.apellido}
                        </Link>
                        {index < club.libroMes!.autores.length - 1 ? ", " : ""}
                      </span>
                    ))}
                  </p>
                )}

                <div className="club-book-month-ratings">
                  {puedeVerContenido && club.promedioClubLibroMes != null && (
                    <span className="club-rating-pill">
                      ★ {club.promedioClubLibroMes.toFixed(1)} en el club (
                      {club.cantidadResenasClub ?? resenas.length}{" "}
                      {(club.cantidadResenasClub ?? resenas.length) === 1
                        ? "reseña"
                        : "reseñas"}
                      )
                    </span>
                  )}
                  {club.libroMes.valoracionGeneral != null && (
                    <span className="club-rating-general">
                      ★ {club.libroMes.valoracionGeneral.toFixed(1)} general
                    </span>
                  )}
                </div>

                {club.libroMes.generos.length > 0 && (
                  <div className="tag-list">
                    {club.libroMes.generos.map((g) => (
                      <span key={g} className="tag">
                        {g}
                      </span>
                    ))}
                  </div>
                )}

                <div className="club-book-month-actions">
                  {esMiembroEfectivo && (
                    <Link
                      to={`/libros/${club.libroMes.idLibro}#resenas`}
                      className="primary"
                    >
                      {tieneMiResena
                        ? "Editar mi reseña"
                        : "Escribir mi reseña"}
                    </Link>
                  )}
                  <Link
                    to={`/libros/${club.libroMes.idLibro}`}
                    className="ghost"
                  >
                    Ver libro
                  </Link>
                </div>
              </div>
            </article>
          ) : (
            <div className="review-empty">
              <p>Este club todavía no tiene un libro del mes asignado.</p>
            </div>
          )}

          {/* Listado de Miembros debajo del Libro del mes */}
          <section className="club-members-sidebar">
            <div className="club-month-sidebar-header">
              <p className="eyebrow">Club</p>
              <h2>Miembros ({club.cantidadMiembros})</h2>
            </div>

            {mensajeMiembros && (
              <p className="review-feedback success">{mensajeMiembros}</p>
            )}
            {errorMiembros && (
              <p className="review-feedback error">{errorMiembros}</p>
            )}

            {!puedeVerContenido ? (
              <div className="club-private-lock">
                <p>🔒 Unite al club para ver el listado de miembros.</p>
              </div>
            ) : !club.miembros || club.miembros.length === 0 ? (
              <div className="review-empty">
                <p>Todavía no hay miembros registrados.</p>
              </div>
            ) : (
              <ul className="club-members-card">
                {club.miembros.map((miembro) => {
                  const nombreMiembro = nombreUsuarioResumen(miembro);
                  const esVos =
                    currentUserId != null &&
                    miembro.idUsuario === currentUserId;
                  const esAdminDeEsteClub = Boolean(
                    miembro.esAdminClub || miembro.esAdministradorClub,
                  );
                  const puedeExpulsar =
                    puedeGestionarMiembros && !esAdminDeEsteClub && !esVos;

                  return (
                    <li key={miembro.idUsuario} className="club-member-item">
                      <div className="club-member-main">
                        <UserAvatar
                          name={nombreMiembro}
                          urlFotoPerfil={miembro.urlFotoPerfil}
                          className="club-member-avatar"
                        />
                        <div className="club-member-info">
                          <div className="club-member-name-row">
                            <strong>{nombreMiembro}</strong>
                            {esAdminDeEsteClub && (
                              <span className="review-club-admin-badge">
                                Administrador de club
                              </span>
                            )}
                            {esVos && (
                              <span className="review-own-badge">Vos</span>
                            )}
                          </div>
                          {miembro.username && (
                            <span className="review-username">
                              @{miembro.username}
                            </span>
                          )}
                        </div>
                      </div>

                      {puedeExpulsar && (
                        <button
                          type="button"
                          className="club-post-icon-btn danger"
                          aria-label={`Eliminar a ${nombreMiembro} del club`}
                          title={`Eliminar a ${nombreMiembro} del club`}
                          onClick={() => setMiembroAEliminar(miembro)}
                          disabled={eliminandoMiembro}
                        >
                          <TrashIcon size={17} />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </aside>
      </div>

      <ReportModal
        key={resenaADenunciar?.idResena ?? "closed"}
        isOpen={resenaADenunciar != null}
        loading={enviandoAccionResena}
        onClose={() => setResenaADenunciar(null)}
        onConfirm={confirmarDenunciaResena}
      />

      <ConfirmModal
        isOpen={resenaAEliminar != null}
        title="Eliminar reseña"
        message={
          resenaAEliminar?.esMia
            ? "¿Seguro que querés eliminar tu reseña de este libro?"
            : "¿Seguro que querés eliminar esta reseña como administrador?"
        }
        loading={enviandoAccionResena}
        onClose={() => setResenaAEliminar(null)}
        onConfirm={confirmarEliminarResena}
      />

      <ConfirmModal
        isOpen={posteoAEliminar != null}
        title="Eliminar posteo"
        message={
          posteoAEliminar?.esMio
            ? "¿Seguro que querés eliminar tu posteo de este club?"
            : "¿Seguro que querés eliminar este posteo del club?"
        }
        loading={eliminandoPosteo}
        onClose={() => setPosteoAEliminar(null)}
        onConfirm={confirmarEliminarPosteo}
      />

      <ConfirmModal
        isOpen={miembroAEliminar != null}
        title="Eliminar miembro del club"
        message={`¿Seguro que querés eliminar a ${nombreUsuarioResumen(miembroAEliminar)} de este club?`}
        loading={eliminandoMiembro}
        onClose={() => setMiembroAEliminar(null)}
        onConfirm={confirmarEliminarMiembro}
      />

      <ConfirmModal
        isOpen={confirmarAbandono}
        title="Abandonar el club"
        message={`¿Seguro que querés abandonar ${club.nombreClub}? Dejarás de ver los posteos y participar como miembro.`}
        loading={eliminandoMiembro}
        onClose={() => setConfirmarAbandono(false)}
        onConfirm={confirmarAbandonarClub}
      />
    </div>
  );
}
