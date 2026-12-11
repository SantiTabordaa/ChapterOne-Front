import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  actualizarClub,
  crearClub,
  formatMesAnioNombre,
  getCurrentMesAnio,
} from "../api/club";
import { fetchGeneros } from "../api/genero";
import { fetchLibrosOrdenados } from "../api/libro";
import { TrashIcon } from "./UiIcons";
import type { ClubDetalleDTO } from "../entities/club";
import type { GeneroListado } from "../entities/generoListado";
import type { Libro } from "../entities/libro";

interface ClubFormModalProps {
  isOpen: boolean;
  initialClub?: ClubDetalleDTO | null;
  onClose: () => void;
  onSaved: (club: ClubDetalleDTO) => Promise<void> | void;
  onRequestDelete?: () => void;
}

export default function ClubFormModal({
  isOpen,
  initialClub = null,
  onClose,
  onSaved,
  onRequestDelete,
}: ClubFormModalProps) {
  const isEditing = Boolean(initialClub?.idClub);
  const currentMesAnio = getCurrentMesAnio();
  const currentMesNombre = formatMesAnioNombre(currentMesAnio);

  const [nombreClub, setNombreClub] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [idGenero, setIdGenero] = useState<number | "">("");
  const [esPrivado, setEsPrivado] = useState(false);
  const [idLibroMes, setIdLibroMes] = useState<number | "">("");

  const [generos, setGeneros] = useState<GeneroListado[]>([]);
  const [libros, setLibros] = useState<Libro[]>([]);
  const [loadingGeneros, setLoadingGeneros] = useState(false);
  const [loadingLibros, setLoadingLibros] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    setError(null);
    setNombreClub(initialClub?.nombreClub ?? "");
    setDescripcion(initialClub?.descripcion ?? "");
    setEsPrivado(Boolean(initialClub?.esPrivado));
    setIdGenero(initialClub?.idGenero ?? "");
    setIdLibroMes("");
    setLibros([]);
    setLoadingGeneros(true);

    fetchGeneros()
      .then((generosData) => {
        if (!active) return;
        const sorted = [...generosData].sort((a, b) =>
          a.nombreGen.localeCompare(b.nombreGen, "es"),
        );
        setGeneros(sorted);
        if (initialClub?.idGenero) {
          setIdGenero(initialClub.idGenero);
        } else if (initialClub?.genero) {
          const matched = sorted.find(
            (g) => g.nombreGen.toLowerCase() === initialClub.genero?.toLowerCase(),
          );
          setIdGenero(matched ? matched.idGenero : "");
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "No se pudieron cargar los géneros.",
          );
        }
      })
      .finally(() => {
        if (active) setLoadingGeneros(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, initialClub]);

  useEffect(() => {
    if (!isOpen || isEditing) return;
    if (typeof idGenero !== "number") {
      setLibros([]);
      setIdLibroMes("");
      return;
    }

    let active = true;
    setLoadingLibros(true);
    setIdLibroMes("");

    fetchLibrosOrdenados({ generoId: idGenero })
      .then((librosData) => {
        if (!active) return;
        setLibros(librosData);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "No se pudieron cargar los libros del género seleccionado.",
          );
        }
      })
      .finally(() => {
        if (active) setLoadingLibros(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, isEditing, idGenero]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const nombreTrimmed = nombreClub.trim();
    if (!nombreTrimmed) {
      setError("El nombre del club es obligatorio.");
      return;
    }
    if (typeof idGenero !== "number") {
      setError("Debes seleccionar un género para el club.");
      return;
    }
    if (!isEditing && typeof idLibroMes !== "number") {
      setError("Debes elegir el libro del mes inicial para crear el club.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        nombreClub: nombreTrimmed,
        descripcion: descripcion.trim() || null,
        idGenero,
        esPrivado,
        ...(isEditing
          ? {}
          : {
              idLibroMes: idLibroMes as number,
              mesAnio: currentMesAnio,
            }),
      };

      const saved =
        isEditing && initialClub
          ? await actualizarClub(initialClub.idClub, payload)
          : await crearClub(payload);

      await onSaved(saved);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo guardar el club.",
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
      aria-labelledby="club-modal-title"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <form
        className="modal-card modal-card-wide"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="modal-header">
          <p className="eyebrow">
            {isEditing ? "Gestión del club" : "Nuevo club"}
          </p>
          <h3 id="club-modal-title">
            {isEditing ? "Editar club" : "Crear club de lectura"}
          </h3>
          <p className="modal-subtitle">
            {isEditing
              ? "Actualizá los datos principales del club."
              : "Elegí un nombre, el género del club y el libro con el que van a arrancar este mes."}
          </p>
        </div>

        {error && (
          <div className="feedback-error-banner" role="alert">
            {error}
          </div>
        )}

        {loadingGeneros ? (
          <p className="status-text">Cargando géneros...</p>
        ) : (
          <div className="modal-form-grid">
            <div className="modal-field modal-field-full">
              <label htmlFor="club-nombre">Nombre del club *</label>
              <input
                id="club-nombre"
                type="text"
                className="modal-input"
                maxLength={100}
                placeholder="Ej. Lectores de Fantasía"
                value={nombreClub}
                onChange={(e) => setNombreClub(e.target.value)}
                disabled={saving}
                required
              />
            </div>

            <div className="modal-field modal-field-full">
              <label htmlFor="club-descripcion">Descripción</label>
              <textarea
                id="club-descripcion"
                className="modal-textarea"
                maxLength={200}
                rows={3}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                disabled={saving}
                placeholder="Contá de qué trata el club y qué suelen leer..."
              />
            </div>

            <div className="modal-field">
              <label htmlFor="club-genero">Género del club *</label>
              <select
                id="club-genero"
                className="modal-select"
                value={idGenero}
                onChange={(e) =>
                  setIdGenero(e.target.value ? Number(e.target.value) : "")
                }
                disabled={saving}
                required
              >
                <option value="">Seleccionar género...</option>
                {generos.map((g) => (
                  <option key={g.idGenero} value={g.idGenero}>
                    {g.nombreGen}
                  </option>
                ))}
              </select>
            </div>

            <div className="modal-field">
              <label htmlFor="club-privacidad">Visibilidad</label>
              <label htmlFor="club-privacidad" className="modal-checkbox-label">
                <input
                  id="club-privacidad"
                  type="checkbox"
                  checked={esPrivado}
                  onChange={(e) => setEsPrivado(e.target.checked)}
                  disabled={saving}
                />
                <span>Club privado (requiere solicitud)</span>
              </label>
            </div>

            {!isEditing && (
              <div className="modal-field modal-field-full">
                <label htmlFor="club-libro-mes">
                  Libro del mes ({currentMesNombre}) *
                </label>
                {typeof idGenero !== "number" ? (
                  <p className="status-text" style={{ margin: "2px 0" }}>
                    Seleccioná primero un género para ver los libros disponibles.
                  </p>
                ) : loadingLibros ? (
                  <p className="status-text" style={{ margin: "2px 0" }}>
                    Cargando libros del género...
                  </p>
                ) : libros.length === 0 ? (
                  <p className="status-text" style={{ margin: "2px 0" }}>
                    No hay libros cargados para este género todavía.
                  </p>
                ) : (
                  <select
                    id="club-libro-mes"
                    className="modal-select"
                    value={idLibroMes}
                    onChange={(e) =>
                      setIdLibroMes(
                        e.target.value ? Number(e.target.value) : "",
                      )
                    }
                    disabled={saving}
                    required
                  >
                    <option value="">Seleccionar libro del mes...</option>
                    {libros.map((libro) => (
                      <option key={libro.idLibro} value={libro.idLibro}>
                        {libro.titulo}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>
        )}

        <div className="modal-actions">
          {isEditing && onRequestDelete && (
            <button
              type="button"
              className="ghost"
              aria-label="Eliminar club"
              title="Eliminar club"
              onClick={onRequestDelete}
              disabled={saving}
              style={{
                marginRight: "auto",
                color: "#9e2a2b",
                borderColor: "rgba(158, 42, 43, 0.3)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "9px 12px",
              }}
            >
              <TrashIcon size={16} />
            </button>
          )}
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
            disabled={saving || loadingGeneros || (!isEditing && loadingLibros)}
          >
            {saving
              ? "Guardando..."
              : isEditing
                ? "Guardar cambios"
                : "Crear club"}
          </button>
        </div>
      </form>
    </div>
  );
}
