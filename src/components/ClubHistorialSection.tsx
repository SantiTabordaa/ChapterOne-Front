import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getCurrentMesAnio } from "../api/club";
import { eliminarHistorialClub } from "../api/historialClub";
import type { HistorialClubDTO } from "../entities/historialClub";
import HistorialClubModal from "./HistorialClubModal";
import { ConfirmModal } from "./ReportModal";
import { TrashIcon } from "./UiIcons";

interface GeneroClubRef {
  id?: number | null;
  nombre?: string | null;
}

interface ClubHistorialSectionProps {
  idClub: number;
  genero?: GeneroClubRef | null;
  historial: HistorialClubDTO[];
  loading: boolean;
  error: string | null;
  puedeGestionar: boolean;
  onChanged: () => Promise<void> | void;
}

function formatPeriodo(mesAnio: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(mesAnio.trim());
  if (!match) return mesAnio;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  if (isNaN(date.getTime())) return mesAnio;
  const text = date.toLocaleDateString("es-AR", {
    month: "long",
    year: "numeric",
  });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function getEstadoPeriodo(
  mesAnio: string,
  mesActual: string,
): { label: string; className: string } {
  if (mesAnio === mesActual) {
    return { label: "Actual", className: "actual" };
  }
  if (mesAnio > mesActual) {
    return { label: "Próximo", className: "proximo" };
  }
  return { label: "Anterior", className: "anterior" };
}

export default function ClubHistorialSection({
  idClub,
  genero = null,
  historial,
  loading,
  error,
  puedeGestionar,
  onChanged,
}: ClubHistorialSectionProps) {
  const mesActual = getCurrentMesAnio();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<HistorialClubDTO | null>(null);
  const [deletingItem, setDeletingItem] = useState<HistorialClubDTO | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const sortedHistorial = useMemo(() => {
    return [...historial].sort((a, b) => {
      const cmp = b.mesAnio.localeCompare(a.mesAnio);
      return cmp !== 0 ? cmp : b.idHistorial - a.idHistorial;
    });
  }, [historial]);

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setDeleting(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await eliminarHistorialClub(deletingItem.idHistorial);
      setDeletingItem(null);
      setActionSuccess("Lectura eliminada del historial.");
      await onChanged();
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "No se pudo eliminar la lectura del historial.",
      );
      setDeletingItem(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="club-members-sidebar">
      <div className="club-historial-header">
        <div className="club-month-sidebar-header">
          <p className="eyebrow">Cronograma</p>
          <h2>Historial de lecturas ({sortedHistorial.length})</h2>
        </div>
        {puedeGestionar && (
          <button
            type="button"
            className="ghost club-historial-add-btn"
            onClick={() => {
              setEditingItem(null);
              setActionError(null);
              setActionSuccess(null);
              setModalOpen(true);
            }}
          >
            + Programar
          </button>
        )}
      </div>

      {actionSuccess && (
        <p className="review-feedback success">{actionSuccess}</p>
      )}
      {actionError && <p className="review-feedback error">{actionError}</p>}

      {loading ? (
        <p className="status-text">Cargando historial...</p>
      ) : error ? (
        <p className="review-feedback error">{error}</p>
      ) : sortedHistorial.length === 0 ? (
        <p className="status-text">Todavía no hay lecturas registradas.</p>
      ) : (
        <ul className="club-historial-list">
          {sortedHistorial.map((item) => {
            const estado = getEstadoPeriodo(item.mesAnio, mesActual);
            return (
              <li key={item.idHistorial} className="club-historial-item">
                <div className="club-historial-main">
                  <div className="club-historial-meta">
                    <span className="club-historial-period">
                      {formatPeriodo(item.mesAnio)}
                    </span>
                    <span
                      className={`club-historial-badge ${estado.className}`}
                    >
                      {estado.label}
                    </span>
                  </div>
                  {item.idLibro ? (
                    <Link
                      to={`/libros/${item.idLibro}`}
                      className="club-historial-book"
                    >
                      {item.tituloLibro || "Ver libro"}
                    </Link>
                  ) : (
                    <span className="club-historial-book">
                      {item.tituloLibro || "Libro sin título"}
                    </span>
                  )}
                </div>

                {puedeGestionar && (
                  <div className="club-historial-actions">
                    <button
                      type="button"
                      className="club-post-icon-btn"
                      aria-label={`Editar lectura de ${formatPeriodo(item.mesAnio)}`}
                      title="Editar lectura"
                      onClick={() => {
                        setEditingItem(item);
                        setActionError(null);
                        setActionSuccess(null);
                        setModalOpen(true);
                      }}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="15"
                        height="15"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      className="club-post-icon-btn danger"
                      aria-label={`Eliminar lectura de ${formatPeriodo(item.mesAnio)}`}
                      title="Eliminar del historial"
                      onClick={() => setDeletingItem(item)}
                    >
                      <TrashIcon size={15} />
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <HistorialClubModal
        isOpen={modalOpen}
        idClub={idClub}
        genero={genero}
        initialItem={editingItem}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        onSaved={async () => {
          setActionSuccess(
            editingItem
              ? "Lectura del historial actualizada."
              : "Lectura agregada al historial.",
          );
          await onChanged();
        }}
      />

      <ConfirmModal
        isOpen={deletingItem != null}
        title="Eliminar del historial"
        message={
          deletingItem
            ? `¿Seguro que querés eliminar "${deletingItem.tituloLibro || "esta lectura"}" (${formatPeriodo(deletingItem.mesAnio)}) del historial del club?`
            : ""
        }
        loading={deleting}
        onClose={() => setDeletingItem(null)}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
}
