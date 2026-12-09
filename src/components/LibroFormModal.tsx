import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { fetchAutoresListado } from "../api/autor";
import { fetchGeneros } from "../api/genero";
import {
  actualizarLibro,
  crearLibro,
  subirPortadaLibro,
} from "../api/libro";
import { fetchSagas } from "../api/saga";
import { assetUrl } from "../api/client";
import ImageUploader from "./ImageUploader";
import type { AutorListado } from "../entities/autorListado";
import type { GeneroListado } from "../entities/generoListado";
import type { Libro } from "../entities/libro";
import type { Saga } from "../entities/saga";

interface LibroFormModalProps {
  isOpen: boolean;
  initialLibro?: Libro | null;
  onClose: () => void;
  onSaved: (libro: Libro) => Promise<void> | void;
}

type OptionalIntResult = { ok: true; value: number | null } | { ok: false };

function parseOptionalPositiveInt(raw: string): OptionalIntResult {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: null };
  const parsed = Number(trimmed);
  return Number.isInteger(parsed) && parsed > 0
    ? { ok: true, value: parsed }
    : { ok: false };
}

export default function LibroFormModal({
  isOpen,
  initialLibro = null,
  onClose,
  onSaved,
}: LibroFormModalProps) {
  const [titulo, setTitulo] = useState("");
  const [sinopsis, setSinopsis] = useState("");
  const [cantPag, setCantPag] = useState("");
  const [saga, setSaga] = useState("");
  const [nroTomo, setNroTomo] = useState("");
  const [selectedAutores, setSelectedAutores] = useState<number[]>([]);
  const [selectedGeneros, setSelectedGeneros] = useState<number[]>([]);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [createdId, setCreatedId] = useState<number | null>(null);

  const [autores, setAutores] = useState<AutorListado[]>([]);
  const [generos, setGeneros] = useState<GeneroListado[]>([]);
  const [sagas, setSagas] = useState<Saga[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    setLoadingOptions(true);
    setError(null);
    setTitulo(initialLibro?.titulo ?? "");
    setSinopsis(initialLibro?.sinopsis ?? "");
    setCantPag(
      initialLibro?.cantPag != null ? String(initialLibro.cantPag) : "",
    );
    setSaga(initialLibro?.saga ?? "");
    setNroTomo(
      initialLibro?.nroTomo != null ? String(initialLibro.nroTomo) : "",
    );
    setSelectedAutores(
      initialLibro?.autores?.map((a) => a.idAutor) ?? [],
    );
    setSelectedGeneros([]);
    setCoverFile(null);
    setCreatedId(null);

    Promise.all([fetchAutoresListado(), fetchGeneros(), fetchSagas()])
      .then(([autoresData, generosData, sagasData]) => {
        if (!active) return;

        const sortedAutores = [...autoresData].sort((a, b) =>
          `${a.apellido} ${a.nombre}`.localeCompare(
            `${b.apellido} ${b.nombre}`,
            "es",
          ),
        );
        const sortedGeneros = [...generosData].sort((a, b) =>
          a.nombreGen.localeCompare(b.nombreGen, "es"),
        );
        const sortedSagas = [...sagasData].sort((a, b) =>
          a.nombre.localeCompare(b.nombre, "es"),
        );

        setAutores(sortedAutores);
        setGeneros(sortedGeneros);
        setSagas(sortedSagas);

        if (initialLibro?.generos && initialLibro.generos.length > 0) {
          const wanted = new Set(
            initialLibro.generos.map((g) => g.trim().toLowerCase()),
          );
          const matchedIds = sortedGeneros
            .filter((g) => wanted.has(g.nombreGen.trim().toLowerCase()))
            .map((g) => g.idGenero);
          setSelectedGeneros(matchedIds);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "No se pudieron cargar autores, géneros y sagas.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoadingOptions(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isOpen, initialLibro]);

  if (!isOpen) return null;

  const isEditing = Boolean(initialLibro);
  const activeLibroId = initialLibro?.idLibro ?? createdId;

  const toggleId = (list: number[], id: number): number[] =>
    list.includes(id) ? list.filter((item) => item !== id) : [...list, id];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitulo = titulo.trim();
    if (!trimmedTitulo) {
      setError("El título del libro es obligatorio.");
      return;
    }

    if (selectedAutores.length === 0) {
      setError("Seleccioná al menos un autor.");
      return;
    }

    if (selectedGeneros.length === 0) {
      setError("Seleccioná al menos un género.");
      return;
    }

    const cantPagResult = parseOptionalPositiveInt(cantPag);
    if (!cantPagResult.ok) {
      setError("La cantidad de páginas debe ser un número entero positivo.");
      return;
    }

    const nroTomoResult = parseOptionalPositiveInt(nroTomo);
    if (!nroTomoResult.ok) {
      setError("El número de tomo debe ser un número entero positivo.");
      return;
    }

    const payload = {
      titulo: trimmedTitulo,
      sinopsis: sinopsis.trim() || null,
      cantPag: cantPagResult.value,
      saga: saga.trim() || null,
      nroTomo: nroTomoResult.value,
      urlPortada: initialLibro?.urlPortada ?? null,
      autoresIds: selectedAutores,
      generosIds: selectedGeneros,
    };

    setSaving(true);
    try {
      let savedLibro: Libro;
      if (activeLibroId != null) {
        savedLibro = await actualizarLibro(activeLibroId, payload);
      } else {
        savedLibro = await crearLibro(payload);
        setCreatedId(savedLibro.idLibro);
      }

      if (coverFile) {
        try {
          savedLibro = await subirPortadaLibro(savedLibro.idLibro, coverFile);
        } catch (uploadErr) {
          await onSaved(savedLibro);
          setError(
            uploadErr instanceof Error
              ? `El libro se guardó, pero falló la subida de la portada: ${uploadErr.message}`
              : "El libro se guardó, pero no se pudo subir la portada.",
          );
          return;
        }
      }

      await onSaved(savedLibro);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo guardar el libro.",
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
      aria-labelledby="libro-modal-title"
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
          <h3 id="libro-modal-title">
            {isEditing ? "Editar libro" : "Nuevo libro"}
          </h3>
        </div>

        {error && (
          <div className="feedback-error-banner" role="alert">
            {error}
          </div>
        )}

        {loadingOptions ? (
          <p className="status-text">Cargando autores, géneros y sagas...</p>
        ) : (
          <div className="admin-form-grid">
            <div className="admin-field admin-field-full">
              <label htmlFor="libro-titulo">Título *</label>
              <input
                id="libro-titulo"
                type="text"
                className="admin-input"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                disabled={saving}
                required
              />
            </div>

            <div className="admin-field">
              <label htmlFor="libro-paginas">Cantidad de páginas</label>
              <input
                id="libro-paginas"
                type="number"
                min={1}
                className="admin-input"
                value={cantPag}
                onChange={(e) => setCantPag(e.target.value)}
                disabled={saving}
              />
            </div>

            <div className="admin-field">
              <label htmlFor="libro-saga">Saga</label>
              <select
                id="libro-saga"
                className="admin-select"
                value={saga}
                onChange={(e) => setSaga(e.target.value)}
                disabled={saving}
              >
                <option value="">Sin saga</option>
                {sagas.map((s) => (
                  <option key={s.idSaga} value={s.nombre}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="admin-field">
              <label htmlFor="libro-tomo">Número de tomo</label>
              <input
                id="libro-tomo"
                type="number"
                min={1}
                className="admin-input"
                value={nroTomo}
                onChange={(e) => setNroTomo(e.target.value)}
                disabled={saving}
              />
            </div>

            <div className="admin-field admin-field-full">
              <label>Autores * ({selectedAutores.length} seleccionados)</label>
              <div className="admin-checkbox-grid">
                {autores.map((autor) => {
                  const selected = selectedAutores.includes(autor.id_autor);
                  return (
                    <label
                      key={autor.id_autor}
                      className={`admin-checkbox-chip ${selected ? "selected" : ""}`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        disabled={saving}
                        onChange={() =>
                          setSelectedAutores((prev) =>
                            toggleId(prev, autor.id_autor),
                          )
                        }
                      />
                      {autor.nombre} {autor.apellido}
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="admin-field admin-field-full">
              <label>Géneros * ({selectedGeneros.length} seleccionados)</label>
              <div className="admin-checkbox-grid">
                {generos.map((genero) => {
                  const selected = selectedGeneros.includes(genero.idGenero);
                  return (
                    <label
                      key={genero.idGenero}
                      className={`admin-checkbox-chip ${selected ? "selected" : ""}`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        disabled={saving}
                        onChange={() =>
                          setSelectedGeneros((prev) =>
                            toggleId(prev, genero.idGenero),
                          )
                        }
                      />
                      {genero.nombreGen}
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="admin-field admin-field-full">
              <label htmlFor="libro-sinopsis">Sinopsis</label>
              <textarea
                id="libro-sinopsis"
                className="admin-textarea"
                value={sinopsis}
                onChange={(e) => setSinopsis(e.target.value)}
                disabled={saving}
              />
            </div>

            <div className="admin-field admin-field-full">
              <label>Portada del libro (JPG, PNG o WEBP, máx. 5 MB)</label>
              <ImageUploader
                onImageUpload={setCoverFile}
                initialPreviewUrl={assetUrl(initialLibro?.urlPortada) ?? null}
                label="Adjuntar portada del libro"
                accept="image/jpeg,image/png,image/webp"
                disabled={saving}
              />
            </div>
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
            disabled={saving || loadingOptions}
          >
            {saving
              ? "Guardando..."
              : isEditing
                ? "Guardar cambios"
                : "Crear libro"}
          </button>
        </div>
      </form>
    </div>
  );
}
