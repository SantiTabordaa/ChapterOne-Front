import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  establecerLibroMesClub,
  formatMesAnioNombre,
  getCurrentMesAnio,
} from "../api/club";
import { fetchLibrosOrdenados } from "../api/libro";
import type { ClubDetalleDTO } from "../entities/club";
import type { Libro } from "../entities/libro";

interface GeneroClubRef {
  id?: number | null;
  nombre?: string | null;
}

interface LibroMesModalProps {
  isOpen: boolean;
  idClub: number;
  genero?: GeneroClubRef | null;
  currentLibroId?: number | null;
  onClose: () => void;
  onSaved: (club: ClubDetalleDTO) => Promise<void> | void;
}

export default function LibroMesModal({
  isOpen,
  idClub,
  genero = null,
  currentLibroId = null,
  onClose,
  onSaved,
}: LibroMesModalProps) {
  const currentMesAnio = getCurrentMesAnio();
  const currentMesNombre = formatMesAnioNombre(currentMesAnio);
  const idGenero = genero?.id ?? null;
  const generoNombre = genero?.nombre ?? null;

  const [libros, setLibros] = useState<Libro[]>([]);
  const [idLibro, setIdLibro] = useState<number | "">("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    setLoading(true);
    setError(null);
    setIdLibro(currentLibroId ?? "");

    const filters =
      idGenero != null
        ? { generoId: idGenero }
        : generoNombre
          ? { genero: generoNombre }
          : undefined;

    if (!filters) {
      setLibros([]);
      setLoading(false);
      return;
    }

    fetchLibrosOrdenados(filters)
      .then((data) => {
        if (active) setLibros(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "No se pudieron cargar los libros disponibles.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, idGenero, generoNombre, currentLibroId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (typeof idLibro !== "number") {
      setError("Debes seleccionar un libro.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const updated = await establecerLibroMesClub(idClub, {
        idLibro,
        mesAnio: currentMesAnio,
      });
      await onSaved(updated);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo actualizar el libro del mes.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="libro-mes-modal-title"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <form
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="modal-header">
          <p className="eyebrow">Libro del mes ({currentMesNombre})</p>
          <h3 id="libro-mes-modal-title">Cambiar libro del mes</h3>
          {generoNombre && (
            <p className="modal-subtitle">
              Solo se muestran libros del género <strong>{generoNombre}</strong>.
            </p>
          )}
        </div>

        {error && (
          <div className="feedback-error-banner" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <p className="status-text">Cargando libros...</p>
        ) : libros.length === 0 ? (
          <p className="status-text">
            No hay libros registrados para este género todavía.
          </p>
        ) : (
          <div className="modal-field">
            <label htmlFor="libro-mes-select">Libro seleccionado *</label>
            <select
              id="libro-mes-select"
              className="modal-select"
              value={idLibro}
              onChange={(e) =>
                setIdLibro(e.target.value ? Number(e.target.value) : "")
              }
              disabled={saving}
              required
            >
              <option value="">Seleccionar libro...</option>
              {libros.map((libro) => (
                <option key={libro.idLibro} value={libro.idLibro}>
                  {libro.titulo}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="modal-actions">
          <button
            type="button"
            className="ghost"
            onClick={onClose}
            disabled={saving}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="primary"
            disabled={saving || loading || libros.length === 0}
          >
            {saving ? "Guardando..." : "Guardar libro del mes"}
          </button>
        </div>
      </form>
    </div>
  );
}
