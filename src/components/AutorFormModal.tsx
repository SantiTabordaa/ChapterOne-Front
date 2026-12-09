import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { actualizarAutor, crearAutor, subirFotoAutor } from "../api/autor";
import { assetUrl } from "../api/client";
import ImageUploader from "./ImageUploader";
import type { Autor } from "../entities/autor";

interface AutorFormModalProps {
  isOpen: boolean;
  initialAutor?: Autor | null;
  onClose: () => void;
  onSaved: (autorId: number) => Promise<void> | void;
}

function toInputDate(value?: string | null): string {
  if (!value) return "";
  return value.length >= 10 ? value.slice(0, 10) : value;
}

function emptyToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export default function AutorFormModal({
  isOpen,
  initialAutor = null,
  onClose,
  onSaved,
}: AutorFormModalProps) {
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [pseudonimo, setPseudonimo] = useState("");
  const [nacionalidad, setNacionalidad] = useState("");
  const [fechaNacimiento, setFechaNacimiento] = useState("");
  const [lugarNacimiento, setLugarNacimiento] = useState("");
  const [fechaFallecimiento, setFechaFallecimiento] = useState("");
  const [lugarFallecimiento, setLugarFallecimiento] = useState("");
  const [resumen, setResumen] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [createdId, setCreatedId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setNombre(initialAutor?.nombre ?? "");
    setApellido(initialAutor?.apellido ?? "");
    setPseudonimo(initialAutor?.pseudonimo ?? "");
    setNacionalidad(initialAutor?.nacionalidad ?? "");
    setFechaNacimiento(toInputDate(initialAutor?.fechaNacimiento));
    setLugarNacimiento(initialAutor?.lugarNacimiento ?? "");
    setFechaFallecimiento(toInputDate(initialAutor?.fechaFallecimiento));
    setLugarFallecimiento(initialAutor?.lugarFallecimiento ?? "");
    setResumen(initialAutor?.resumen ?? "");
    setPhotoFile(null);
    setCreatedId(null);
    setError(null);
  }, [isOpen, initialAutor]);

  if (!isOpen) return null;

  const isEditing = Boolean(initialAutor);
  const activeAutorId = initialAutor?.idAutor ?? createdId;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedNombre = nombre.trim();
    const trimmedApellido = apellido.trim();
    if (!trimmedNombre || !trimmedApellido) {
      setError("El nombre y el apellido del autor son obligatorios.");
      return;
    }
    if (
      fechaNacimiento &&
      fechaFallecimiento &&
      fechaFallecimiento < fechaNacimiento
    ) {
      setError(
        "La fecha de fallecimiento no puede ser anterior a la fecha de nacimiento.",
      );
      return;
    }

    const payload = {
      nombre: trimmedNombre,
      apellido: trimmedApellido,
      pseudonimo: emptyToNull(pseudonimo),
      nacionalidad: emptyToNull(nacionalidad),
      fechaNacimiento: emptyToNull(fechaNacimiento),
      lugarNacimiento: emptyToNull(lugarNacimiento),
      fechaFallecimiento: emptyToNull(fechaFallecimiento),
      lugarFallecimiento: emptyToNull(lugarFallecimiento),
      resumen: emptyToNull(resumen),
      urlFoto: initialAutor?.urlFoto ?? null,
    };

    setSaving(true);
    try {
      let targetId = activeAutorId;
      if (targetId != null) {
        await actualizarAutor(targetId, payload);
      } else {
        const created = await crearAutor(payload);
        targetId = created.idAutor;
        setCreatedId(targetId);
      }

      if (photoFile && targetId != null) {
        try {
          await subirFotoAutor(targetId, photoFile);
        } catch (uploadErr) {
          await onSaved(targetId);
          setError(
            uploadErr instanceof Error
              ? `El autor se guardó, pero falló la subida de la foto: ${uploadErr.message}`
              : "El autor se guardó, pero no se pudo subir la foto.",
          );
          return;
        }
      }

      if (targetId != null) {
        await onSaved(targetId);
      }
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo guardar el autor.",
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
      aria-labelledby="autor-modal-title"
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
          <p className="eyebrow">Administración</p>
          <h3 id="autor-modal-title">
            {isEditing ? "Editar autor" : "Nuevo autor"}
          </h3>
        </div>

        {error && (
          <div className="feedback-error-banner" role="alert">
            {error}
          </div>
        )}

        <div className="admin-form-grid">
          <div className="admin-field">
            <label htmlFor="autor-nombre">Nombre *</label>
            <input
              id="autor-nombre"
              type="text"
              className="admin-input"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              disabled={saving}
              required
            />
          </div>

          <div className="admin-field">
            <label htmlFor="autor-apellido">Apellido *</label>
            <input
              id="autor-apellido"
              type="text"
              className="admin-input"
              value={apellido}
              onChange={(e) => setApellido(e.target.value)}
              disabled={saving}
              required
            />
          </div>

          <div className="admin-field">
            <label htmlFor="autor-pseudonimo">Pseudónimo</label>
            <input
              id="autor-pseudonimo"
              type="text"
              className="admin-input"
              value={pseudonimo}
              onChange={(e) => setPseudonimo(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="autor-nacionalidad">Nacionalidad</label>
            <input
              id="autor-nacionalidad"
              type="text"
              className="admin-input"
              value={nacionalidad}
              onChange={(e) => setNacionalidad(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="autor-fecha-nac">Fecha de nacimiento</label>
            <input
              id="autor-fecha-nac"
              type="date"
              className="admin-input"
              value={fechaNacimiento}
              onChange={(e) => setFechaNacimiento(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="autor-lugar-nac">Lugar de nacimiento</label>
            <input
              id="autor-lugar-nac"
              type="text"
              className="admin-input"
              value={lugarNacimiento}
              onChange={(e) => setLugarNacimiento(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="autor-fecha-fall">Fecha de fallecimiento</label>
            <input
              id="autor-fecha-fall"
              type="date"
              className="admin-input"
              value={fechaFallecimiento}
              onChange={(e) => setFechaFallecimiento(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="autor-lugar-fall">Lugar de fallecimiento</label>
            <input
              id="autor-lugar-fall"
              type="text"
              className="admin-input"
              value={lugarFallecimiento}
              onChange={(e) => setLugarFallecimiento(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="admin-field admin-field-full">
            <label htmlFor="autor-resumen">Resumen biográfico</label>
            <textarea
              id="autor-resumen"
              className="admin-textarea"
              maxLength={2000}
              value={resumen}
              onChange={(e) => setResumen(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="admin-field admin-field-full">
            <label>Foto del autor (JPG, PNG o WEBP, máx. 5 MB)</label>
            <ImageUploader
              onImageUpload={setPhotoFile}
              initialPreviewUrl={assetUrl(initialAutor?.urlFoto) ?? null}
              label="Adjuntar foto del autor"
              accept="image/jpeg,image/png,image/webp"
              disabled={saving}
            />
          </div>
        </div>

        <div className="modal-actions">
          <button
            type="button"
            className="ghost"
            onClick={onClose}
            disabled={saving}
          >
            Cancelar
          </button>
          <button type="submit" className="primary" disabled={saving}>
            {saving
              ? "Guardando..."
              : isEditing
                ? "Guardar cambios"
                : "Crear autor"}
          </button>
        </div>
      </form>
    </div>
  );
}
