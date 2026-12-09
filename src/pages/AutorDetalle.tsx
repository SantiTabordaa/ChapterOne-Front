import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { eliminarAutor, fetchAutorById } from "../api/autor";
import { fetchLibroById } from "../api/libro";
import type { Autor } from "../entities/autor";
import { assetUrl, isCurrentUserAdmin } from "../api/client";
import AutorFormModal from "../components/AutorFormModal";
import { ConfirmModal } from "../components/ReportModal";

function formatDate(value?: string | null) {
  if (!value) return null;

  const parts = value.split("-");
  if (parts.length === 3) {
    const localDate = new Date(
      Number(parts[0]),
      Number(parts[1]) - 1,
      Number(parts[2]),
    );
    if (!Number.isNaN(localDate.getTime())) {
      return new Intl.DateTimeFormat("es-AR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }).format(localDate);
    }
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

export default function AutorDetalle() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [autor, setAutor] = useState<Autor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isAdmin = isCurrentUserAdmin();

  const loadAutor = useCallback(async (autorId: number) => {
    const data = await fetchAutorById(autorId);
    let enriched = data;

    if (data.libros && data.libros.length > 0) {
      const missing = data.libros
        .filter((b) => !b.urlPortada)
        .map((b) => b.idLibro);
      if (missing.length > 0) {
        try {
          const fetched = await Promise.all(
            missing.map((idLibro) => fetchLibroById(idLibro)),
          );
          const map = new Map<number, string>();
          fetched.forEach((f) => {
            if (f && f.urlPortada) {
              map.set(f.idLibro, f.urlPortada);
            }
          });
          if (map.size > 0) {
            enriched = {
              ...data,
              libros: data.libros.map((lb) => ({
                ...lb,
                urlPortada: lb.urlPortada ?? map.get(lb.idLibro) ?? null,
              })),
            };
          }
        } catch {
          // Si falla la portada secundaria, mostramos el placeholder
        }
      }
    }

    setAutor(enriched);
  }, []);

  useEffect(() => {
    if (!id) return;

    let active = true;
    setLoading(true);
    loadAutor(parseInt(id, 10))
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Error cargando el autor",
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
  }, [id, loadAutor]);

  const handleConfirmDelete = async () => {
    if (!autor) return;
    setDeleting(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await eliminarAutor(autor.idAutor);
      navigate("/autores");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "No se pudo eliminar el autor.",
      );
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="page">
        <p className="status-text">Cargando autor...</p>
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

  if (!autor) {
    return (
      <div className="page">
        <p className="status-text">Autor no encontrado.</p>
      </div>
    );
  }

  const nacimiento = formatDate(autor.fechaNacimiento);
  const fallecimiento = formatDate(autor.fechaFallecimiento);

  const nacimientoLinea = (() => {
    const parts: string[] = [];
    if (nacimiento) parts.push(nacimiento);
    if (autor.lugarNacimiento) parts.push(autor.lugarNacimiento);
    return parts.length > 0 ? parts.join(", ") : null;
  })();

  const fallecimientoLinea = (() => {
    const parts: string[] = [];
    if (fallecimiento) parts.push(fallecimiento);
    if (autor.lugarFallecimiento) parts.push(autor.lugarFallecimiento);
    return parts.length > 0 ? parts.join(", ") : null;
  })();

  return (
    <div className="page">
      {actionError && (
        <div className="feedback-error-banner" role="alert">
          {actionError}
        </div>
      )}
      {actionSuccess && (
        <div className="feedback-success-banner" role="status">
          {actionSuccess}
        </div>
      )}

      <div className="author-detail-grid">
        <div className="author-card">
          <div className="author-top">
            <div className="avatar-large">
              {autor.urlFoto ? (
                <img
                  src={assetUrl(autor.urlFoto) ?? ""}
                  alt={`${autor.nombre} ${autor.apellido}`}
                />
              ) : (
                <div className="avatar-placeholder">
                  <span>{autor.nombre.slice(0, 1)}</span>
                </div>
              )}
            </div>

            <div className="author-info">
              <h1>
                {autor.nombre} {autor.apellido}
              </h1>
              {autor.pseudonimo && (
                <p className="muted">"{autor.pseudonimo}"</p>
              )}
              <div className="author-meta">
                <p>{autor.nacionalidad ?? "Sin nacionalidad"}</p>
                {nacimientoLinea && <p>Nacimiento: {nacimientoLinea}</p>}
                {fallecimientoLinea && (
                  <p>Fallecimiento: {fallecimientoLinea}</p>
                )}
              </div>
              {isAdmin && (
                <div className="admin-inline-actions">
                  <button
                    type="button"
                    className="ghost admin-action-btn"
                    onClick={() => {
                      setActionError(null);
                      setActionSuccess(null);
                      setEditOpen(true);
                    }}
                  >
                    Editar autor
                  </button>
                  <button
                    type="button"
                    className="admin-danger-btn"
                    onClick={() => {
                      setActionError(null);
                      setDeleteOpen(true);
                    }}
                  >
                    Eliminar autor
                  </button>
                </div>
              )}
            </div>
          </div>

          {autor.resumen && (
            <div className="author-summary">
              <h2>Sobre el escritor</h2>
              <p>{autor.resumen}</p>
            </div>
          )}
        </div>

        <div className="author-books">
          <h2>Libros</h2>
          {autor.libros && autor.libros.length > 0 ? (
            <ul className="book-list">
              {autor.libros.map((libro) => (
                <li className="book-item" key={libro.idLibro}>
                  <Link to={`/libros/${libro.idLibro}`} className="book-link">
                    <div className="book-thumb">
                      {libro.urlPortada ? (
                        <img
                          src={assetUrl(libro.urlPortada)!}
                          alt={libro.titulo}
                        />
                      ) : (
                        <div className="book-thumb-placeholder">
                          {libro.titulo.slice(0, 1)}
                        </div>
                      )}
                    </div>
                    <div className="book-title">
                      {libro.titulo}
                      {libro.nroTomo ? ` #${libro.nroTomo}` : ""}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>Sin libros asociados.</p>
          )}
        </div>
      </div>

      <AutorFormModal
        isOpen={editOpen}
        initialAutor={autor}
        onClose={() => setEditOpen(false)}
        onSaved={async (autorId) => {
          await loadAutor(autorId);
          setActionSuccess("Autor actualizado correctamente.");
        }}
      />

      <ConfirmModal
        isOpen={deleteOpen}
        title="Eliminar autor"
        message={`¿Seguro que querés eliminar a "${autor.nombre} ${autor.apellido}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        loading={deleting}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
