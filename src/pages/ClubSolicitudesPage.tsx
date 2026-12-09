import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ApiError, getAuthToken } from "../api/client";
import { fetchClubById } from "../api/club";
import {
  aceptarSolicitudClub,
  fetchSolicitudesPendientesPorClub,
  rechazarSolicitudClub,
} from "../api/solicitud";
import { ClubMiembrosSection } from "../components/ClubMiembrosSection";
import { ClubPersonaInfo } from "../components/ClubPersonaInfo";
import { ConfirmModal } from "../components/ReportModal";
import type { ClubDetalleDTO } from "../entities/club";
import type { SolicitudPendienteClub } from "../entities/solicitud";
import { useClubMiembros } from "../hooks/useClubMiembros";
import {
  formatearFechaClub,
  formatearNombreUsuario,
} from "../utils/clubFormat";

type EstadoAcceso =
  | "loading"
  | "invitado"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "error"
  | "authorized";

interface AccionConfirmacion {
  tipo: "aceptar" | "rechazar";
  solicitud: SolicitudPendienteClub;
}

export default function ClubSolicitudesPage() {
  const { id } = useParams<{ id: string }>();
  const idNum = Number(id);
  const idValido = Boolean(id && Number.isFinite(idNum));

  const [isLoggedIn] = useState(() => Boolean(getAuthToken()));
  const [estadoAcceso, setEstadoAcceso] = useState<EstadoAcceso>("loading");
  const [errorAcceso, setErrorAcceso] = useState<string | null>(null);

  const [club, setClub] = useState<ClubDetalleDTO | null>(null);
  const [solicitudes, setSolicitudes] = useState<SolicitudPendienteClub[]>([]);
  const [cargandoSolicitudes, setCargandoSolicitudes] = useState(false);
  const [errorSolicitudes, setErrorSolicitudes] = useState<string | null>(null);

  const {
    miembros,
    cargandoMiembros,
    errorMiembros,
    cargarMiembros,
    agregarMiembroLocal,
    resetearMiembros,
  } = useClubMiembros();

  const [accionPendiente, setAccionPendiente] =
    useState<AccionConfirmacion | null>(null);
  const [procesandoId, setProcesandoId] = useState<number | null>(null);
  const [mensajeAccion, setMensajeAccion] = useState<string | null>(null);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);

  const recargarSolicitudes = useCallback(async (idClub: number) => {
    setCargandoSolicitudes(true);
    setErrorSolicitudes(null);
    try {
      const pendientes = await fetchSolicitudesPendientesPorClub(idClub);
      setSolicitudes(pendientes);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setErrorAcceso(err.message);
        setEstadoAcceso("unauthorized");
        return;
      }
      if (err instanceof ApiError && err.status === 403) {
        setEstadoAcceso("forbidden");
        return;
      }
      setErrorSolicitudes(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar las solicitudes de ingreso pendientes.",
      );
    } finally {
      setCargandoSolicitudes(false);
    }
  }, []);

  const cargarDatos = useCallback(
    async (idClub: number) => {
      setEstadoAcceso("loading");
      setErrorAcceso(null);
      setErrorSolicitudes(null);

      if (!isLoggedIn) {
        try {
          const clubData = await fetchClubById(idClub);
          setClub(clubData);
          setEstadoAcceso("invitado");
        } catch (err) {
          if (err instanceof ApiError && err.status === 404) {
            setEstadoAcceso("not_found");
            return;
          }
          setErrorAcceso(
            err instanceof Error
              ? err.message
              : "No se pudo cargar la información del club.",
          );
          setEstadoAcceso("error");
        }
        return;
      }

      const [clubRes, pendientesRes] = await Promise.allSettled([
        fetchClubById(idClub),
        fetchSolicitudesPendientesPorClub(idClub),
      ]);

      if (clubRes.status === "rejected") {
        const err = clubRes.reason;
        if (err instanceof ApiError && err.status === 404) {
          setEstadoAcceso("not_found");
          return;
        }
        setErrorAcceso(
          err instanceof Error
            ? err.message
            : "No se pudo cargar la información del club.",
        );
        setEstadoAcceso("error");
        return;
      }

      setClub(clubRes.value);

      if (pendientesRes.status === "rejected") {
        const err = pendientesRes.reason;
        if (err instanceof ApiError && err.status === 401) {
          setErrorAcceso(err.message);
          setEstadoAcceso("unauthorized");
          return;
        }
        if (err instanceof ApiError && err.status === 403) {
          setEstadoAcceso("forbidden");
          return;
        }
        setSolicitudes([]);
        setErrorSolicitudes(
          err instanceof Error
            ? err.message
            : "No se pudieron cargar las solicitudes de ingreso pendientes.",
        );
        setEstadoAcceso("authorized");
        void cargarMiembros(idClub);
        return;
      }

      setSolicitudes(pendientesRes.value);
      setEstadoAcceso("authorized");
      void cargarMiembros(idClub);
    },
    [isLoggedIn, cargarMiembros],
  );

  useEffect(() => {
    if (!idValido) return;
    setMensajeAccion(null);
    setErrorAccion(null);
    setAccionPendiente(null);
    resetearMiembros();
    void cargarDatos(idNum);
  }, [idValido, idNum, cargarDatos, resetearMiembros]);

  const resincronizarListados = useCallback(
    async (idClub: number) => {
      await recargarSolicitudes(idClub);
      await cargarMiembros(idClub, { silent: true });
    },
    [recargarSolicitudes, cargarMiembros],
  );

  const handleConfirmarAccion = async () => {
    if (!accionPendiente || !club) return;
    const { tipo, solicitud } = accionPendiente;
    const nombreMostrado = formatearNombreUsuario(solicitud);

    setProcesandoId(solicitud.idSolicitud);
    setMensajeAccion(null);
    setErrorAccion(null);

    try {
      if (tipo === "aceptar") {
        const actualizada = await aceptarSolicitudClub(solicitud.idSolicitud);
        setSolicitudes((prev) =>
          prev.filter((item) => item.idSolicitud !== solicitud.idSolicitud),
        );
        agregarMiembroLocal({
          idUsuario: solicitud.idUsuario,
          nombre: solicitud.nombre,
          apellido: solicitud.apellido,
          username: solicitud.username,
          urlFotoPerfil: solicitud.urlFotoPerfil,
          rol: actualizada.rol ?? "miembro",
          fechaUnion: actualizada.fechaUnion ?? null,
          esAdministradorClub: false,
        });
        setMensajeAccion(
          `Aceptaste la solicitud de ingreso de ${nombreMostrado} (@${solicitud.username}). Ya es miembro del club.`,
        );
        setAccionPendiente(null);
        void cargarMiembros(club.idClub, { silent: true });
      } else {
        await rechazarSolicitudClub(solicitud.idSolicitud);
        setSolicitudes((prev) =>
          prev.filter((item) => item.idSolicitud !== solicitud.idSolicitud),
        );
        setMensajeAccion(
          `Rechazaste la solicitud de ingreso de ${nombreMostrado} (@${solicitud.username}).`,
        );
        setAccionPendiente(null);
      }
    } catch (err) {
      setAccionPendiente(null);
      if (err instanceof ApiError && err.status === 401) {
        setErrorAcceso(err.message);
        setEstadoAcceso("unauthorized");
        return;
      }
      if (err instanceof ApiError && err.status === 403) {
        setEstadoAcceso("forbidden");
        return;
      }
      setErrorAccion(
        err instanceof Error
          ? err.message
          : "No se pudo procesar la solicitud de ingreso. Intentá nuevamente.",
      );
      if (
        err instanceof ApiError &&
        (err.status === 409 || err.status === 404)
      ) {
        await resincronizarListados(club.idClub);
      }
    } finally {
      setProcesandoId(null);
    }
  };

  if (!idValido) {
    return (
      <div className="page">
        <div className="club-access-state">
          <p className="status-text error-text">ID de club inválido.</p>
          <Link to="/clubes" className="ghost">
            Volver a clubes
          </Link>
        </div>
      </div>
    );
  }

  const backLink = (
    <Link to={`/clubes/${idNum}`} className="club-back-link">
      ← Volver al club
    </Link>
  );

  if (estadoAcceso === "loading") {
    return (
      <div className="page">
        {backLink}
        <p className="status-text">
          Verificando permisos y cargando solicitudes pendientes...
        </p>
      </div>
    );
  }

  if (estadoAcceso === "not_found") {
    return (
      <div className="page">
        <Link to="/clubes" className="club-back-link">
          ← Volver a clubes
        </Link>
        <div className="club-access-state">
          <p className="status-text">Club no encontrado.</p>
        </div>
      </div>
    );
  }

  if (estadoAcceso === "invitado" || estadoAcceso === "unauthorized") {
    return (
      <div className="page">
        {backLink}
        <div className="club-access-state">
          <p className="eyebrow">Acceso restringido</p>
          <h1>{club ? club.nombreClub : "Solicitudes de ingreso"}</h1>
          <p className="status-text">
            {estadoAcceso === "unauthorized" && errorAcceso
              ? errorAcceso
              : "Iniciá sesión para gestionar las solicitudes de ingreso de este club."}
          </p>
          <div className="cta-actions">
            <Link to="/login" className="primary">
              Iniciar sesión
            </Link>
            <Link to={`/clubes/${idNum}`} className="ghost">
              Volver al club
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (estadoAcceso === "forbidden") {
    return (
      <div className="page">
        {backLink}
        <div className="club-access-state">
          <p className="eyebrow">Acceso restringido</p>
          <h1>{club ? club.nombreClub : "Gestión de solicitudes"}</h1>
          <p className="review-feedback error">
            No tenés permisos para gestionar las solicitudes de ingreso de este
            club.
          </p>
          <Link to={`/clubes/${idNum}`} className="ghost">
            Volver al club
          </Link>
        </div>
      </div>
    );
  }

  if (estadoAcceso === "error" || !club) {
    return (
      <div className="page">
        {backLink}
        <div className="club-access-state">
          <p className="eyebrow">Administración del club</p>
          <h1>{club ? club.nombreClub : "Solicitudes de ingreso"}</h1>
          <p className="review-feedback error">
            {errorAcceso ??
              "Ocurrió un error al cargar la información del club."}
          </p>
          <div className="cta-actions">
            <button
              type="button"
              className="primary"
              onClick={() => void cargarDatos(idNum)}
            >
              Reintentar
            </button>
            <Link to={`/clubes/${idNum}`} className="ghost">
              Volver al club
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const esPrivado = Boolean(club.esPrivado);
  const modalNombre = accionPendiente
    ? formatearNombreUsuario(accionPendiente.solicitud)
    : "";

  return (
    <div className="page">
      {backLink}

      <div className="club-admin-header">
        <p className="eyebrow">Administración del club</p>
        <h1>Solicitudes de ingreso — {club.nombreClub}</h1>
        <div className="book-meta">
          <span className="club-privacy-tag">
            {esPrivado ? "🔒 Club privado" : "🌐 Club público"}
          </span>
          {club.genero && <span>Género: {club.genero}</span>}
        </div>
      </div>

      {mensajeAccion && (
        <p className="review-feedback success club-admin-feedback">
          {mensajeAccion}
        </p>
      )}
      {errorAccion && (
        <p className="review-feedback error club-admin-feedback">
          {errorAccion}
        </p>
      )}

      <section className="club-section" aria-label="Solicitudes pendientes">
        <div className="club-section-header">
          <div>
            <p className="eyebrow">Pendientes de aprobación</p>
            <h2>
              Solicitudes pendientes
              {!cargandoSolicitudes && !errorSolicitudes
                ? ` (${solicitudes.length})`
                : ""}
            </h2>
          </div>
        </div>

        {cargandoSolicitudes ? (
          <p className="status-text">Cargando solicitudes pendientes...</p>
        ) : errorSolicitudes ? (
          <div className="club-membership-error-box">
            <p className="review-feedback error">{errorSolicitudes}</p>
            <button
              type="button"
              className="ghost"
              onClick={() => void recargarSolicitudes(club.idClub)}
            >
              Reintentar
            </button>
          </div>
        ) : solicitudes.length === 0 ? (
          <div className="review-empty">
            <p>No hay solicitudes de ingreso pendientes para este club.</p>
          </div>
        ) : (
          <div className="club-request-list">
            {solicitudes.map((solicitud) => {
              const fecha = formatearFechaClub(solicitud.fechaSolicitud);
              const estaProcesando = procesandoId === solicitud.idSolicitud;

              return (
                <article
                  key={solicitud.idSolicitud}
                  className="club-request-card"
                >
                  <ClubPersonaInfo
                    persona={solicitud}
                    subtitulo={fecha ? `Solicitada el ${fecha}` : undefined}
                  />

                  <div className="club-request-actions">
                    <button
                      type="button"
                      className="primary"
                      disabled={procesandoId !== null}
                      onClick={() =>
                        setAccionPendiente({ tipo: "aceptar", solicitud })
                      }
                    >
                      {estaProcesando ? "Procesando..." : "Aceptar"}
                    </button>
                    <button
                      type="button"
                      className="review-action-btn danger"
                      disabled={procesandoId !== null}
                      onClick={() =>
                        setAccionPendiente({ tipo: "rechazar", solicitud })
                      }
                    >
                      Rechazar
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ClubMiembrosSection
        miembros={miembros}
        loading={cargandoMiembros}
        error={errorMiembros}
        onRetry={() => void cargarMiembros(club.idClub)}
      />

      <ConfirmModal
        isOpen={accionPendiente !== null}
        title={
          accionPendiente?.tipo === "aceptar"
            ? "Aceptar solicitud de ingreso"
            : "Rechazar solicitud de ingreso"
        }
        message={
          accionPendiente?.tipo === "aceptar"
            ? `¿Seguro que querés aceptar la solicitud de ingreso de ${modalNombre} (@${accionPendiente.solicitud.username})? Pasará a ser miembro del club.`
            : accionPendiente
              ? `¿Seguro que querés rechazar la solicitud de ingreso de ${modalNombre} (@${accionPendiente.solicitud.username})? Podrá volver a solicitar ingreso más adelante.`
              : ""
        }
        confirmLabel={
          accionPendiente?.tipo === "aceptar" ? "Aceptar" : "Rechazar"
        }
        loading={procesandoId !== null}
        onClose={() => setAccionPendiente(null)}
        onConfirm={() => void handleConfirmarAccion()}
      />
    </div>
  );
}
