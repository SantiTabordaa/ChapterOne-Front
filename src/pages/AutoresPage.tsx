import { useEffect, useState } from "react";
import { fetchAutoresListado } from "../api/autor";
import { assetUrl, isCurrentUserAdmin } from "../api/client";
import { Link } from "react-router-dom";
import AutorFormModal from "../components/AutorFormModal";
import type { AutorListado } from "../entities/autorListado";

export default function AutoresPage() {
  const [autores, setAutores] = useState<AutorListado[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isAdmin = isCurrentUserAdmin();

  const loadAutores = async () => {
    const data = await fetchAutoresListado();
    setAutores(data);
  };

  useEffect(() => {
    let active = true;
    fetchAutoresListado()
      .then((data) => {
        if (active) {
          setAutores(data);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Error cargando autores",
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

  return (
    <div className="page">
      <section className="catalog">
        <div className="catalog-header">
          <div className="catalog-heading">
            <p className="catalog-eyebrow">Voces del catálogo</p>
            <h2 className="catalog-title">Autores</h2>
            <p className="catalog-subtitle">
              Conocé la biografía y las obras de los escritores de Chapter One.
            </p>
          </div>
          <div className="catalog-header-actions">
            {!loading && !error && (
              <span className="catalog-count-pill">
                {autores.length === 1
                  ? "1 autor"
                  : `${autores.length} autores`}
              </span>
            )}
            {isAdmin && (
              <button
                type="button"
                className="primary admin-action-btn"
                onClick={() => {
                  setSuccessMessage(null);
                  setCreateOpen(true);
                }}
              >
                + Nuevo autor
              </button>
            )}
          </div>
        </div>

        {successMessage && (
          <div className="feedback-success-banner" role="status">
            {successMessage}
          </div>
        )}

        {loading ? (
          <p className="status-text">Cargando autores...</p>
        ) : error ? (
          <p className="status-text error-text">{error}</p>
        ) : (
          <div className="catalog-grid">
            {autores.map((autor) => (
              <article key={autor.id_autor} className="catalog-card">
                <Link to={`/autores/${autor.id_autor}`} className="card-link">
                  <div className="avatar">
                    {autor.url_foto ? (
                      <img
                        src={assetUrl(autor.url_foto) ?? ""}
                        alt={autor.nombre}
                      />
                    ) : (
                      <span>{autor.nombre.slice(0, 1)}</span>
                    )}
                  </div>
                  <h3>
                    {autor.nombre} {autor.apellido}
                  </h3>
                  <p>
                    {autor.pseudonimo ? `"${autor.pseudonimo}" · ` : ""}
                    {autor.nacionalidad || "Sin nacionalidad"}
                  </p>
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>

      <AutorFormModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={async () => {
          await loadAutores();
          setSuccessMessage("Autor creado correctamente.");
        }}
      />
    </div>
  );
}
