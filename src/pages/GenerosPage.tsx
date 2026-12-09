import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  actualizarGenero,
  crearGenero,
  eliminarGenero,
  fetchGeneros,
} from "../api/genero";
import { isCurrentUserAdmin } from "../api/client";
import { ConfirmModal } from "../components/ReportModal";
import type { Genero } from "../entities/genero";

const genreIcons: Record<string, string> = {
  fantasia: "🐉",
  "ciencia ficcion": "🚀",
  misterio: "🔍",
  romance: "❤️",
  historia: "🏛️",
  terror: "👻",
  aventura: "⛰️",
  ficcion: "📖",
  poesia: "📝",
  drama: "🎭",
  comedia: "😄",
  biografia: "👤",
  ensayo: "📜",
  infantil: "🧒",
  juvenil: "🌟",
  clasicos: "🖋️",
  "no ficcion": "🧭",
};

const genreColors: Record<string, string> = {
  fantasia: "rgba(180, 120, 240, 0.07)",
  "ciencia ficcion": "rgba(80, 160, 220, 0.07)",
  misterio: "rgba(180, 140, 100, 0.07)",
  romance: "rgba(230, 140, 160, 0.07)",
  historia: "rgba(200, 170, 120, 0.07)",
  terror: "rgba(160, 100, 120, 0.07)",
  aventura: "rgba(140, 200, 120, 0.07)",
  ficcion: "rgba(160, 180, 200, 0.07)",
  poesia: "rgba(220, 190, 140, 0.07)",
  drama: "rgba(200, 150, 130, 0.07)",
  comedia: "rgba(240, 210, 100, 0.07)",
  biografia: "rgba(170, 190, 200, 0.07)",
  ensayo: "rgba(180, 180, 170, 0.07)",
  infantil: "rgba(140, 220, 200, 0.07)",
  juvenil: "rgba(240, 200, 80, 0.07)",
  clasicos: "rgba(190, 155, 115, 0.08)",
  "no ficcion": "rgba(110, 165, 165, 0.08)",
};

function normalizeGenreKey(nombre: string): string {
  return nombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function getGenreIcon(nombre: string): string {
  const key = normalizeGenreKey(nombre);
  return genreIcons[key] || "📚";
}

function getGenreColor(nombre: string): string {
  const key = normalizeGenreKey(nombre);
  return genreColors[key] || "rgba(200, 180, 160, 0.07)";
}

export default function GenerosPage() {
  const [generos, setGeneros] = useState<Genero[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGenero, setEditingGenero] = useState<Genero | null>(null);
  const [nombreForm, setNombreForm] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deletingGenero, setDeletingGenero] = useState<Genero | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isAdmin = isCurrentUserAdmin();

  const loadGeneros = async () => {
    const data = await fetchGeneros();
    setGeneros(
      [...data].sort((a, b) => a.nombreGen.localeCompare(b.nombreGen, "es")),
    );
  };

  useEffect(() => {
    let active = true;
    fetchGeneros()
      .then((data) => {
        if (active) {
          setGeneros(
            [...data].sort((a, b) =>
              a.nombreGen.localeCompare(b.nombreGen, "es"),
            ),
          );
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Error cargando generos",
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

  const openCreateModal = () => {
    setEditingGenero(null);
    setNombreForm("");
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (genero: Genero) => {
    setEditingGenero(genero);
    setNombreForm(genero.nombreGen);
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
      setFormError("El nombre del género es obligatorio.");
      return;
    }

    setSaving(true);
    try {
      if (editingGenero) {
        await actualizarGenero(editingGenero.idGenero, trimmed);
        setFeedbackSuccess(`Género "${trimmed}" actualizado correctamente.`);
      } else {
        await crearGenero(trimmed);
        setFeedbackSuccess(`Género "${trimmed}" creado correctamente.`);
      }
      await loadGeneros();
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "No se pudo guardar el género.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingGenero) return;
    setDeleting(true);
    setFeedbackError(null);
    setFeedbackSuccess(null);
    try {
      await eliminarGenero(deletingGenero.idGenero);
      setGeneros((prev) =>
        prev.filter((g) => g.idGenero !== deletingGenero.idGenero),
      );
      setFeedbackSuccess(
        `Género "${deletingGenero.nombreGen}" eliminado correctamente.`,
      );
      setDeletingGenero(null);
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : "No se pudo eliminar el género.",
      );
      setDeletingGenero(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page">
      <section className="catalog">
        <div className="catalog-header">
          <div className="catalog-heading">
            <p className="catalog-eyebrow">Explorá por temática</p>
            <h2 className="catalog-title">Géneros literarios</h2>
            <p className="catalog-subtitle">
              Elegí una categoría para ver todos los libros disponibles de ese
              género.
            </p>
          </div>
          <div className="catalog-header-actions">
            {!loading && !error && (
              <span className="catalog-count-pill">
                {generos.length === 1
                  ? "1 género"
                  : `${generos.length} géneros`}
              </span>
            )}
            {isAdmin && (
              <button
                type="button"
                className="primary admin-action-btn"
                onClick={openCreateModal}
              >
                + Nuevo género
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
          <p className="status-text">Cargando géneros...</p>
        ) : error ? (
          <p className="status-text error-text">{error}</p>
        ) : (
          <div className="generos-grid">
            {generos.map((genero) => (
              <div key={genero.idGenero} className="genero-card-wrapper">
                <Link
                  to={`/libros?generoId=${genero.idGenero}`}
                  className="genero-card-link"
                >
                  <article
                    className="genero-card"
                    style={{
                      background: `
                    linear-gradient(145deg, ${getGenreColor(genero.nombreGen)}, ${getGenreColor(genero.nombreGen)}),
                    linear-gradient(145deg, #fffaf2, #fdf0e0)
                  `,
                    }}
                  >
                    <span className="genero-icon">
                      {getGenreIcon(genero.nombreGen)}
                    </span>
                    <h3>{genero.nombreGen}</h3>
                  </article>
                </Link>
                {isAdmin && (
                  <div className="genero-admin-bar">
                    <button
                      type="button"
                      className="ghost admin-action-btn"
                      onClick={() => openEditModal(genero)}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className="admin-danger-btn"
                      onClick={() => setDeletingGenero(genero)}
                    >
                      Eliminar
                    </button>
                  </div>
                )}
              </div>
            ))}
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
              <h3>{editingGenero ? "Editar género" : "Nuevo género"}</h3>
            </div>

            {formError && (
              <div className="feedback-error-banner" role="alert">
                {formError}
              </div>
            )}

            <div className="admin-field">
              <label htmlFor="genero-nombre-input">Nombre del género</label>
              <input
                id="genero-nombre-input"
                type="text"
                className="admin-input"
                value={nombreForm}
                onChange={(e) => setNombreForm(e.target.value)}
                placeholder="Ej. Realismo mágico"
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
                  : editingGenero
                    ? "Guardar cambios"
                    : "Crear género"}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deletingGenero)}
        title="Eliminar género"
        message={
          deletingGenero
            ? `¿Seguro que querés eliminar el género "${deletingGenero.nombreGen}"? Esta acción no se puede deshacer.`
            : ""
        }
        confirmLabel="Eliminar"
        loading={deleting}
        onClose={() => setDeletingGenero(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
