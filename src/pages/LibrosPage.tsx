import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { fetchLibros, fetchLibrosRecomendados } from "../api/libro";
import { fetchGeneros } from "../api/genero";
import type { Libro } from "../entities/libro";
import type { GeneroListado } from "../entities/generoListado";
import { assetUrl, getAuthToken, isCurrentUserAdmin } from "../api/client";
import LibroFormModal from "../components/LibroFormModal";

function parseGeneroId(raw: string | null): number | null {
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export default function LibrosPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlGeneroId = parseGeneroId(searchParams.get("generoId"));
  const urlQuery = searchParams.get("q") ?? "";

  const [libros, setLibros] = useState<Libro[]>([]);
  const [generos, setGeneros] = useState<GeneroListado[]>([]);
  const [recomendados, setRecomendados] = useState<Libro[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingRecomendados, setLoadingRecomendados] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState(urlQuery);
  const [createOpen, setCreateOpen] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isLoggedIn = Boolean(getAuthToken());
  const isAdmin = isCurrentUserAdmin();

  // Sincronizar input cuando cambian los query params externamente (ej. navegación atrás/adelante)
  useEffect(() => {
    setSearchInput(urlQuery);
  }, [urlQuery]);

  // Debounce de búsqueda por título/autor hacia los query params
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlQuery.trim()) {
      return;
    }

    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (trimmed) {
        next.set("q", trimmed);
      } else {
        next.delete("q");
      }
      setSearchParams(next, { replace: true });
    }, 250);

    return () => window.clearTimeout(timer);
  }, [searchInput, urlQuery, searchParams, setSearchParams]);

  // Cargar géneros y recomendaciones una sola vez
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
      .catch(() => {
        // Si falla la carga de géneros, el catálogo sigue funcionando
      });

    if (getAuthToken()) {
      setLoadingRecomendados(true);
      fetchLibrosRecomendados(4)
        .then((data) => {
          if (active) {
            setRecomendados(data);
          }
        })
        .catch(() => {
          // Si falla no interrumpimos el catálogo general
        })
        .finally(() => {
          if (active) {
            setLoadingRecomendados(false);
          }
        });
    }

    return () => {
      active = false;
    };
  }, []);

  // Cargar libros filtrados desde el backend cuando cambian generoId o q
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetchLibros({ generoId: urlGeneroId, q: urlQuery })
      .then((data) => {
        if (active) {
          setLibros(data);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Error cargando libros",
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
  }, [urlGeneroId, urlQuery, reloadTick]);

  const handleGeneroChange = (value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set("generoId", value);
    } else {
      next.delete("generoId");
    }
    setSearchParams(next, { replace: true });
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters =
    urlGeneroId !== null || Boolean(urlQuery.trim()) || Boolean(searchInput.trim());

  const selectedGeneroNombre = useMemo(() => {
    if (urlGeneroId === null) return null;
    return generos.find((g) => g.idGenero === urlGeneroId)?.nombreGen ?? null;
  }, [generos, urlGeneroId]);

  return (
    <div className="page">
      {isLoggedIn && (
        <section className="catalog">
          <div className="catalog-header">
            <div className="catalog-heading">
              <p className="catalog-eyebrow">Basado en los géneros que leés</p>
              <h2 className="catalog-title catalog-title-sm">
                Recomendados para vos
              </h2>
            </div>
          </div>
          {loadingRecomendados ? (
            <p className="status-text">Cargando recomendaciones...</p>
          ) : recomendados.length === 0 ? (
            <p className="status-text">
              Agregá libros a tu lista de lectura para recibir recomendaciones
              basadas en tus géneros favoritos.
            </p>
          ) : (
            <div className="catalog-grid">
              {recomendados.map((libro) => (
                <Link
                  key={`rec-${libro.idLibro}`}
                  to={`/libros/${libro.idLibro}`}
                  className="catalog-card-link"
                >
                  <article className="catalog-card">
                    <div className="catalog-card-cover">
                      {libro.valoracion != null && (
                        <div className="book-card-rating">
                          <span>⭐</span>
                          <span>{libro.valoracion.toFixed(1)}</span>
                        </div>
                      )}
                      {libro.urlPortada ? (
                        <img
                          src={assetUrl(libro.urlPortada)}
                          alt={libro.titulo}
                        />
                      ) : (
                        <div className="catalog-card-placeholder">
                          <span>{libro.titulo.slice(0, 1)}</span>
                        </div>
                      )}
                    </div>
                    <div className="catalog-card-body">
                      <h3>{libro.titulo}</h3>
                      <p className="book-card-details">
                        <span>
                          {libro.autores
                            ?.map(
                              (autor) => `${autor.nombre} ${autor.apellido}`,
                            )
                            .join(", ") || "Anónimo"}
                        </span>
                      </p>
                    </div>
                  </article>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="catalog">
        <div className="catalog-header">
          <div className="catalog-heading">
            <p className="catalog-eyebrow">Catálogo literario</p>
            <h2 className="catalog-title">
              {selectedGeneroNombre
                ? `Libros de ${selectedGeneroNombre}`
                : "Explorar libros"}
            </h2>
            <p className="catalog-subtitle">
              Descubrí nuevas lecturas filtrando por género o buscando por
              título y autor.
            </p>
          </div>
          <div className="catalog-header-actions">
            {!loading && !error && (
              <span className="catalog-count-pill">
                {libros.length === 1
                  ? "1 libro"
                  : `${libros.length} libros`}
              </span>
            )}
            <Link to="/sagas" className="ghost admin-action-btn">
              {isAdmin ? "Gestionar sagas" : "Ver sagas"}
            </Link>
            {isAdmin && (
              <button
                type="button"
                className="primary admin-action-btn"
                onClick={() => {
                  setSuccessMessage(null);
                  setCreateOpen(true);
                }}
              >
                + Nuevo libro
              </button>
            )}
          </div>
        </div>

        {successMessage && (
          <div className="feedback-success-banner" role="status">
            {successMessage}
          </div>
        )}

        <div className="filters-container">
          <input
            type="search"
            placeholder="Buscar por título o autor..."
            aria-label="Buscar por título o autor"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="filter-input filter-input-grow"
          />
          <select
            aria-label="Filtrar por género"
            value={urlGeneroId ?? ""}
            onChange={(e) => handleGeneroChange(e.target.value)}
            className="filter-select"
          >
            <option value="">Todos los géneros</option>
            {generos.map((genero) => (
              <option key={genero.idGenero} value={genero.idGenero}>
                {genero.nombreGen}
              </option>
            ))}
          </select>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="filter-clear-btn"
            >
              Limpiar filtros
            </button>
          )}
        </div>

        {loading ? (
          <p className="status-text">Cargando libros...</p>
        ) : error ? (
          <p className="status-text error-text">{error}</p>
        ) : libros.length === 0 ? (
          <div className="catalog-empty-state">
            <p className="status-text">
              {hasActiveFilters
                ? "No se encontraron libros que coincidan con los filtros aplicados."
                : "No hay libros disponibles en el catálogo."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="ghost"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <div className="catalog-grid">
            {libros.map((libro) => (
              <Link
                key={libro.idLibro}
                to={`/libros/${libro.idLibro}`}
                className="catalog-card-link"
              >
                <article className="catalog-card">
                  <div className="catalog-card-cover">
                    {libro.valoracion != null && (
                      <div className="book-card-rating">
                        <span>⭐</span>
                        <span>{libro.valoracion.toFixed(1)}</span>
                      </div>
                    )}
                    {libro.urlPortada ? (
                      <img
                        src={assetUrl(libro.urlPortada)}
                        alt={libro.titulo}
                      />
                    ) : (
                      <div className="catalog-card-placeholder">
                        <span>{libro.titulo.slice(0, 1)}</span>
                      </div>
                    )}
                  </div>
                  <div className="catalog-card-body">
                    <h3>{libro.titulo}</h3>
                    <p className="book-card-details">
                      <span>
                        {libro.autores
                          ?.map((autor) => `${autor.nombre} ${autor.apellido}`)
                          .join(", ") || "Anónimo"}
                      </span>
                    </p>
                  </div>
                </article>
              </Link>
            ))}
          </div>
        )}
      </section>

      <LibroFormModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={(nuevoLibro) => {
          setReloadTick((t) => t + 1);
          setSuccessMessage(`Libro "${nuevoLibro.titulo}" creado correctamente.`);
        }}
      />
    </div>
  );
}
