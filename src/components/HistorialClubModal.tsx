import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { getCurrentMesAnio } from "../api/club";
import {
  actualizarHistorialClub,
  crearHistorialClub,
} from "../api/historialClub";
import { fetchLibrosOrdenados } from "../api/libro";
import type { GeneroClubRef } from "../entities/club";
import type { HistorialClubDTO } from "../entities/historialClub";
import type { Libro } from "../entities/libro";

interface HistorialClubModalProps {
  isOpen: boolean;
  idClub: number;
  genero?: GeneroClubRef | null;
  initialItem?: HistorialClubDTO | null;
  onClose: () => void;
  onSaved: (item: HistorialClubDTO) => Promise<void> | void;
}

const MES_ANIO_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

export default function HistorialClubModal({
  isOpen,
  idClub,
  genero = null,
  initialItem = null,
  onClose,
  onSaved,
}: HistorialClubModalProps) {
  const isEditing = Boolean(initialItem?.idHistorial);
  const idGenero = genero?.id ?? null;
  const generoNombre = genero?.nombre ?? null;

  const [mesAnio, setMesAnio] = useState(getCurrentMesAnio());
  const [idLibro, setIdLibro] = useState<number | "">("");
  const [libros, setLibros] = useState<Libro[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    setError(null);
    setMesAnio(initialItem?.mesAnio ?? getCurrentMesAnio());
    setIdLibro(initialItem?.idLibro ?? "");
    setLoading(true);

    const filters =
      idGenero != null
        ? { generoId: idGenero }
        : generoNombre
          ? { genero: generoNombre }
          : undefined;

    fetchLibrosOrdenados(filters)
      .then((data) => {
        if (!active) return;
        if (
          initialItem?.idLibro != null &&
          !data.some((l) => l.idLibro === initialItem.idLibro)
        ) {
          setLibros([
            {
              idLibro: initialItem.idLibro,
              titulo: initialItem.tituloLibro || `Libro #${initialItem.idLibro}`,
            } as Libro,
            ...data,
          ]);
        } else {
          setLibros(data);
        }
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
  }, [isOpen, idGenero, generoNombre, initialItem]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const mesTrimmed = mesAnio.trim();
    if (!MES_ANIO_REGEX.test(mesTrimmed)) {
      setError("El período debe tener formato YYYY-MM (por ejemplo 2026-12).");
      return;
    }
    if (typeof idLibro !== "number") {
      setError("Debes seleccionar un libro.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        idClub,
        idLibro,
        mesAnio: mesTrimmed,
      };
      const saved =
        isEditing && initialItem
          ? await actualizarHistorialClub(initialItem.idHistorial, payload)
          : await crearHistorialClub(payload);

      await onSaved(saved);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo guardar la lectura en el historial.",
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
      aria-labelledby="historial-modal-title"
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
          <p className="eyebrow">Historial de lecturas</p>
          <h3 id="historial-modal-title">
            {isEditing ? "Editar lectura programada" : "Programar lectura"}
          </h3>
          {generoNombre && (
            <p className="modal-subtitle">
              Mostrando libros del género <strong>{generoNombre}</strong>.
            </p>
          )}
        </div>

        {error && (
          <div className="feedback-error-banner" role="alert">
            {error}
          </div>
        )}

        <div className="modal-field">
          <label htmlFor="historial-mes-anio">Mes y año *</label>
          <input
            id="historial-mes-anio"
            type="month"
            className="modal-input"
            value={mesAnio}
            onChange={(e) => setMesAnio(e.target.value)}
            disabled={saving}
            required
          />
        </div>

        {loading ? (
          <p className="status-text">Cargando libros...</p>
        ) : libros.length === 0 ? (
          <p className="status-text">
            No hay libros disponibles para este género.
          </p>
        ) : (
          <div className="modal-field">
            <label htmlFor="historial-libro-select">Libro *</label>
            <select
              id="historial-libro-select"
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
            {saving
              ? "Guardando..."
              : isEditing
                ? "Guardar cambios"
                : "Agregar al historial"}
          </button>
        </div>
      </form>
    </div>
  );
}
