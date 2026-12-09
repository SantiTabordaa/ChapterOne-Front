import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  actualizarSaga,
  crearSaga,
  eliminarSaga,
  fetchSagas,
} from "../api/saga";
import { fetchLibros } from "../api/libro";
import { assetUrl, isCurrentUserAdmin } from "../api/client";
import { ConfirmModal } from "../components/ReportModal";
import type { Libro } from "../entities/libro";
import type { Saga } from "../entities/saga";

export default function SagasPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const sagaFiltro = searchParams.get("saga")?.trim() || "";

  const [sagas, setSagas] = useState<Saga[]>([]);
  const [libros, setLibros] = useState<Libro[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSaga, setEditingSaga] = useState<Saga | null>(null);
  const [nombreForm, setNombreForm] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deletingSaga, setDeletingSaga] = useState<Saga | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isAdmin = isCurrentUserAdmin();

  const loadData = async () => {
    const [sagasData, librosData] = await Promise.all([
      fetchSagas(),
      fetchLibros(),
    ]);
    setSagas(
      [...sagasData].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
    );
    setLibros(librosData);
  };

  useEffect(() => {
    let active = true;
    Promise.all([fetchSagas(), fetchLibros()])
      .then(([sagasData, librosData]) => {
        if (!active) return;
        setSagas(
          [...sagasData].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
        );
        setLibros(librosData);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Error cargando las sagas",
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const librosPorSaga = useMemo(() => {
    const map = new Map<string, Libro[]>();
    for (const libro of libros) {
      if (!libro.saga) continue;
      const key = libro.saga.trim().toLowerCase();
      const bucket = map.get(key) ?? [];
      bucket.push(libro);
      map.set(key, bucket);
    }
    for (const bucket of map.values()) {
      bucket.sort((a, b) => {
        const tomoA = a.nroTomo ?? Number.MAX_SAFE_INTEGER;
        const tomoB = b.nroTomo ?? Number.MAX_SAFE_INTEGER;
        if (tomoA !== tomoB) return tomoA - tomoB;
        return a.titulo.localeCompare(b.titulo, "es");
      });
    }
    return map;
  }, [libros]);

  const sagasVisibles = useMemo(() => {
    if (!sagaFiltro) return sagas;
    const normalized = sagaFiltro.toLowerCase();
    return sagas.filter((s) => s.nombre.trim().toLowerCase() === normalized);
  }, [sagas, sagaFiltro]);

  const openCreateModal = () => {
    setEditingSaga(null);
    setNombreForm("");
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (saga: Saga) => {
    setEditingSaga(saga);
    setNombreForm(saga.nombre);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFeedbackError(null);
    setFeedbackSuccess(null);

    const trimmed = nombreForm.trim();
    if (!trimmed) {
      setFormError("El nombre de la saga es obligatorio.");
      return;
    }

    setSaving(true);
    try {
      if (editingSaga) {
        await actualizarSaga(editingSaga.idSaga, trimmed);
        if (
          sagaFiltro &&
          editingSaga.nombre.trim().toLowerCase() === sagaFiltro.toLowerCase()
        ) {
          setSearchParams({ saga: trimmed }, { replace: true });
        }
        setFeedbackSuccess(`Saga "${trimmed}" actualizada correctamente.`);
      } else {
        await crearSaga(trimmed);
        setFeedbackSuccess(`Saga "${trimmed}" creada correctamente.`);
      }
      await loadData();
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "No se pudo guardar la saga.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingSaga) return;
    setDeleting(true);
    setFeedbackError(null);
    setFeedbackSuccess(null);
    try {
      await eliminarSaga(deletingSaga.idSaga);
      setSagas((prev) =>
        prev.filter((s) => s.idSaga !== deletingSaga.idSaga),
      );
      if (
        sagaFiltro &&
        deletingSaga.nombre.trim().toLowerCase() === sagaFiltro.toLowerCase()
      ) {
        setSearchParams({}, { replace: true });
      }
      setFeedbackSuccess(
        `Saga "${deletingSaga.nombre}" eliminada correctamente.`,
      );
      setDeletingSaga(null);
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : "No se pudo eliminar la saga.",
      );
      setDeletingSaga(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page">
      <section className="catalog">
        <div className="catalog-header">
          <div className="catalog-heading">
            <p className="catalog-eyebrow">Colecciones y series</p>
            <h2 className="catalog-title">
              {sagaFiltro ? `Saga: ${sagaFiltro}` : "Sagas literarias"}
            </h2>
            <p className="catalog-subtitle">
              Explorá las sagas del catálogo y descubrí el orden de lectura de
              sus tomos.
            </p>
          </div>
          <div className="catalog-header-actions">
            {!loading && !error && (
              <span className="catalog-count-pill">
                {sagasVisibles.length === 1
                  ? "1 saga"
                  : `${sagasVisibles.length} sagas`}
              </span>
            )}
            {sagaFiltro && (
              <button
                type="button"
                className="filter-clear-btn"
                onClick={() => setSearchParams({}, { replace: true })}
              >
                Ver todas las sagas
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                className="primary admin-action-btn"
                onClick={openCreateModal}
              >
                + Nueva saga
              </button>
            )}
          </div>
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
          <p className="status-text">Cargando sagas...</p>
        ) : error ? (
          <p className="status-text error-text">{error}</p>
        ) : sagasVisibles.length === 0 ? (
          <div className="catalog-empty-state">
            <p className="status-text">
              {sagaFiltro
                ? `No se encontró la saga "${sagaFiltro}".`
                : "Todavía no hay sagas cargadas en el catálogo."}
            </p>
            {sagaFiltro && (
              <button
                type="button"
                className="ghost"
                onClick={() => setSearchParams({}, { replace: true })}
              >
                Ver todas las sagas
              </button>
            )}
          </div>
        ) : (
          <div className="sagas-grid">
            {sagasVisibles.map((saga) => {
              const tomos =
                librosPorSaga.get(saga.nombre.trim().toLowerCase()) ?? [];
              return (
                <article key={saga.idSaga} className="saga-card">
                  <div className="saga-card-header">
                    <div>
                      <h3>{saga.nombre}</h3>
                      <p className="status-text">
                        {tomos.length === 1
                          ? "1 libro en la saga"
                          : `${tomos.length} libros en la saga`}
                      </p>
                    </div>
                    {isAdmin && (
                      <div className="genero-admin-bar">
                        <button
                          type="button"
                          className="ghost admin-action-btn"
                          onClick={() => openEditModal(saga)}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="admin-danger-btn"
                          onClick={() => setDeletingSaga(saga)}
                        >
                          Eliminar
                        </button>
                      </div>
                    )}
                  </div>

                  {tomos.length === 0 ? (
                    <p className="status-text">
                      Sin libros asociados todavía.
                    </p>
                  ) : (
                    <ul className="saga-books-list">
                      {tomos.map((libro) => (
                        <li key={libro.idLibro}>
                          <Link
                            to={`/libros/${libro.idLibro}`}
                            className="saga-book-row"
                          >
                            <div className="saga-book-thumb">
                              {libro.urlPortada ? (
                                <img
                                  src={assetUrl(libro.urlPortada) ?? ""}
                                  alt={libro.titulo}
                                />
                              ) : (
                                <span>{libro.titulo.slice(0, 1)}</span>
                              )}
                            </div>
                            <div className="saga-book-info">
                              <span className="saga-book-title">
                                {libro.nroTomo != null && (
                                  <strong className="saga-tomo-badge">
                                    #{libro.nroTomo}
                                  </strong>
                                )}{" "}
                                {libro.titulo}
                              </span>
                              {libro.autores && libro.autores.length > 0 && (
                                <span className="saga-book-author">
                                  {libro.autores
                                    .map((a) => `${a.nombre} ${a.apellido}`)
                                    .join(", ")}
                                </span>
                              )}
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {modalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!saving) setModalOpen(false);
          }}
        >
          <form
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSave}
          >
            <div className="modal-header">
              <p className="eyebrow">Administración</p>
              <h3>{editingSaga ? "Editar saga" : "Nueva saga"}</h3>
            </div>

            {formError && (
              <div className="feedback-error-banner" role="alert">
                {formError}
              </div>
            )}

            <div className="admin-field">
              <label htmlFor="saga-nombre-input">Nombre de la saga</label>
              <input
                id="saga-nombre-input"
                type="text"
                className="admin-input"
                value={nombreForm}
                onChange={(e) => setNombreForm(e.target.value)}
                placeholder="Ej. Crónica del Asesino de Reyes"
                disabled={saving}
                required
              />
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="ghost"
                onClick={() => setModalOpen(false)}
                disabled={saving}
              >
                Cancelar
              </button>
              <button type="submit" className="primary" disabled={saving}>
                {saving
                  ? "Guardando..."
                  : editingSaga
                    ? "Guardar cambios"
                    : "Crear saga"}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deletingSaga)}
        title="Eliminar saga"
        message={
          deletingSaga
            ? `¿Seguro que querés eliminar la saga "${deletingSaga.nombre}"? Esta acción no se puede deshacer.`
            : ""
        }
        confirmLabel="Eliminar"
        loading={deleting}
        onClose={() => setDeletingSaga(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
