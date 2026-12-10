import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ApiError, getAuthToken, isCurrentUserAdmin } from "../api/client";
import {
  desestimarDenunciaPosteoClub,
  eliminarPosteoClub,
  fetchPosteosDenunciados,
} from "../api/club";
import {
  desestimarDenunciaResena,
  eliminarResena,
  fetchResenasDenunciadas,
} from "../api/resena";
import { ConfirmModal } from "../components/ReportModal";
import { UserAvatar } from "../components/UiIcons";
import type { PosteoClubResumen } from "../entities/club";
import type { Resena } from "../entities/resena";

export default function ModeracionPage() {
  const [searchParams] = useSearchParams();
  const clubIdParam = searchParams.get("clubId");
  const clubId = clubIdParam && Number.isFinite(Number(clubIdParam))
    ? Number(clubIdParam)
    : undefined;

  const isAuthenticated = Boolean(getAuthToken());
  const isAdminGlobal = isCurrentUserAdmin();

  const [posteos, setPosteos] = useState<PosteoClubResumen[]>([]);
  const [resenas, setResenas] = useState<Resena[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const [confirmDelete, setConfirmDelete] = useState<{
    tipo: "posteo" | "resena";
    id: number;
  } | null>(null);
  const [processing, setProcessing] = useState(false);

  const cargarReportes = useCallback(async () => {
    if (!isAuthenticated || (!isAdminGlobal && clubId == null)) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [posteosData, resenasData] = await Promise.all([
        fetchPosteosDenunciados(clubId),
        isAdminGlobal && clubId == null
          ? fetchResenasDenunciadas()
          : Promise.resolve([] as Resena[]),
      ]);
      setPosteos(posteosData);
      setResenas(resenasData);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setError("No tenés permisos para ver esta sección de moderación.");
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "No se pudo cargar el contenido denunciado.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, isAdminGlobal, clubId]);

  useEffect(() => {
    void cargarReportes();
  }, [cargarReportes]);

  const ejecutarAccionModeracion = async (
    accion: () => Promise<void>,
    mensajeExito: string,
    mensajeErrorPorDefecto: string,
  ) => {
    setProcessing(true);
    setFeedbackError(null);
    setFeedbackSuccess(null);
    try {
      await accion();
      setFeedbackSuccess(mensajeExito);
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : mensajeErrorPorDefecto,
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleDesestimarPosteo = (idPosteo: number) =>
    ejecutarAccionModeracion(
      async () => {
        await desestimarDenunciaPosteoClub(idPosteo);
        setPosteos((prev) => prev.filter((p) => p.idPosteo !== idPosteo));
      },
      "La denuncia del posteo fue desestimada.",
      "No se pudo desestimar la denuncia del posteo.",
    );

  const handleDesestimarResena = (idResena: number) =>
    ejecutarAccionModeracion(
      async () => {
        await desestimarDenunciaResena(idResena);
        setResenas((prev) => prev.filter((r) => r.idResena !== idResena));
      },
      "La denuncia de la reseña fue desestimada.",
      "No se pudo desestimar la denuncia de la reseña.",
    );

  const handleConfirmEliminar = () => {
    if (!confirmDelete) return;
    const { tipo, id } = confirmDelete;
    return ejecutarAccionModeracion(
      async () => {
        if (tipo === "posteo") {
          await eliminarPosteoClub(id);
          setPosteos((prev) => prev.filter((p) => p.idPosteo !== id));
        } else {
          await eliminarResena(id);
          setResenas((prev) => prev.filter((r) => r.idResena !== id));
        }
        setConfirmDelete(null);
      },
      tipo === "posteo"
        ? "El posteo denunciado fue eliminado."
        : "La reseña denunciada fue eliminada.",
      "No se pudo eliminar el contenido.",
    );
  };

  if (!isAuthenticated || (!isAdminGlobal && clubId == null)) {
    return (
      <div className="page">
        <div className="club-access-state">
          <p className="status-text error-text">
            No tenés permisos para acceder a la vista de moderación.
          </p>
          <Link to="/" className="ghost">
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <section className="catalog">
        <div className="catalog-header">
          <div className="catalog-heading">
            <p className="catalog-eyebrow">Administración</p>
            <h2 className="catalog-title">
              {clubId != null
                ? "Moderación del club"
                : "Moderación de denuncias"}
            </h2>
            <p className="catalog-subtitle">
              Revisá posteos y reseñas reportadas para desestimar denuncias o
              eliminar contenido inapropiado.
            </p>
          </div>
          {clubId != null && (
            <Link to={`/clubes/${clubId}`} className="ghost">
              Volver al club
            </Link>
          )}
        </div>

        {feedbackSuccess && (
          <p className="review-feedback success">{feedbackSuccess}</p>
        )}
        {feedbackError && (
          <p className="review-feedback error">{feedbackError}</p>
        )}

        {loading ? (
          <p className="status-text">Cargando reportes...</p>
        ) : error ? (
          <p className="status-text error-text">{error}</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "32px" }}>
            <section>
              <div className="book-reviews-header">
                <div>
                  <p className="eyebrow">Clubes</p>
                  <h2>Posteos denunciados ({posteos.length})</h2>
                </div>
              </div>

              {posteos.length === 0 ? (
                <div className="review-empty">
                  <p>No hay posteos denunciados pendientes de revisión.</p>
                </div>
              ) : (
                <div className="club-posts-list">
                  {posteos.map((post) => {
                    const autorNombre =
                      `${post.usuario?.nombre ?? ""} ${post.usuario?.apellido ?? ""}`.trim() ||
                      post.usuario?.username ||
                      "Lector";
                    return (
                      <article
                        key={post.idPosteo}
                        className="club-post-card review-card-reported"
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
                                <span className="review-reported-badge">
                                  Denunciado
                                </span>
                              </div>
                              <span className="review-date">
                                {post.nombreClub && post.idClub ? (
                                  <>
                                    En{" "}
                                    <Link to={`/clubes/${post.idClub}`}>
                                      {post.nombreClub}
                                    </Link>
                                    {" · "}
                                  </>
                                ) : null}
                                {new Date(
                                  post.fechaHoraCreacion,
                                ).toLocaleDateString("es-AR", {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                })}
                              </span>
                            </div>
                          </div>
                        </div>

                        <p className="club-post-content">{post.contenido}</p>

                        {post.motivoDenuncia && (
                          <div className="review-report-banner">
                            <strong>Motivo de denuncia:</strong>{" "}
                            {post.motivoDenuncia}
                          </div>
                        )}

                        <div className="review-actions" style={{ marginTop: "8px" }}>
                          <button
                            type="button"
                            className="review-action-btn"
                            onClick={() =>
                              void handleDesestimarPosteo(post.idPosteo)
                            }
                            disabled={processing}
                          >
                            Desestimar denuncia
                          </button>
                          <button
                            type="button"
                            className="review-action-btn review-report-btn"
                            onClick={() =>
                              setConfirmDelete({
                                tipo: "posteo",
                                id: post.idPosteo,
                              })
                            }
                            disabled={processing}
                          >
                            Eliminar posteo
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {isAdminGlobal && clubId == null && (
              <section>
                <div className="book-reviews-header">
                  <div>
                    <p className="eyebrow">Libros</p>
                    <h2>Reseñas denunciadas ({resenas.length})</h2>
                  </div>
                </div>

                {resenas.length === 0 ? (
                  <div className="review-empty">
                    <p>No hay reseñas denunciadas pendientes de revisión.</p>
                  </div>
                ) : (
                  <div className="club-posts-list">
                    {resenas.map((resena) => {
                      const autorNombre =
                        `${resena.nombreUsuario ?? ""} ${resena.apellidoUsuario ?? ""}`.trim() ||
                        resena.username ||
                        "Lector";
                      return (
                        <article
                          key={resena.idResena}
                          className="review-card review-card-reported"
                        >
                          <div className="review-card-header">
                            <div className="review-author">
                              <UserAvatar
                                name={autorNombre}
                                urlFotoPerfil={resena.urlFotoPerfil}
                              />
                              <div>
                                <div className="review-author-name">
                                  <strong>{autorNombre}</strong>
                                  {resena.username && (
                                    <span className="review-username">
                                      @{resena.username}
                                    </span>
                                  )}
                                  <span className="review-reported-badge">
                                    Denunciada
                                  </span>
                                </div>
                                <span className="review-date">
                                  {resena.idLibro && (
                                    <>
                                      En{" "}
                                      <Link to={`/libros/${resena.idLibro}`}>
                                        {resena.tituloLibro || "Ver libro"}
                                      </Link>
                                      {" · "}
                                    </>
                                  )}
                                  ★ {resena.puntaje}/5
                                </span>
                              </div>
                            </div>
                          </div>

                          {resena.contenido && (
                            <p className="review-comment">{resena.contenido}</p>
                          )}

                          {resena.motivoDenuncia && (
                            <div className="review-report-banner">
                              <strong>Motivo de denuncia:</strong>{" "}
                              {resena.motivoDenuncia}
                            </div>
                          )}

                          <div className="review-actions">
                            <button
                              type="button"
                              className="review-action-btn"
                              onClick={() =>
                                void handleDesestimarResena(resena.idResena)
                              }
                              disabled={processing}
                            >
                              Desestimar denuncia
                            </button>
                            <button
                              type="button"
                              className="review-action-btn review-report-btn"
                              onClick={() =>
                                setConfirmDelete({
                                  tipo: "resena",
                                  id: resena.idResena,
                                })
                              }
                              disabled={processing}
                            >
                              Eliminar reseña
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </section>

      <ConfirmModal
        isOpen={confirmDelete != null}
        title={
          confirmDelete?.tipo === "posteo"
            ? "Eliminar posteo denunciado"
            : "Eliminar reseña denunciada"
        }
        message={
          confirmDelete?.tipo === "posteo"
            ? "¿Seguro que querés eliminar este posteo del club?"
            : "¿Seguro que querés eliminar esta reseña?"
        }
        loading={processing}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleConfirmEliminar}
      />
    </div>
  );
}
