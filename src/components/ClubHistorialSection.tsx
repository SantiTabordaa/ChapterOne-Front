import { useMemo } from "react";
import { Link } from "react-router-dom";
import { getCurrentMesAnio } from "../api/club";
import type { HistorialClubDTO } from "../entities/historialClub";

interface ClubHistorialSectionProps {
  historial: HistorialClubDTO[];
  loading: boolean;
  error: string | null;
}

interface Periodo {
  year: number;
  month: number;
}

function parsePeriodo(mesAnio: string): Periodo | null {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(mesAnio.trim());
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]) };
}

function formatPeriodo(mesAnio: string): string {
  const periodo = parsePeriodo(mesAnio);
  if (!periodo) return mesAnio;
  const date = new Date(periodo.year, periodo.month - 1, 1);
  const text = date.toLocaleDateString("es-AR", {
    month: "long",
    year: "numeric",
  });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function comparePeriodos(a: string, b: string): number {
  const pa = parsePeriodo(a);
  const pb = parsePeriodo(b);
  if (!pa || !pb) return a.localeCompare(b);
  return pa.year !== pb.year ? pa.year - pb.year : pa.month - pb.month;
}

function getEstadoPeriodo(
  mesAnio: string,
  mesActual: string,
): { label: string; className: string } {
  const cmp = comparePeriodos(mesAnio, mesActual);
  if (cmp === 0) return { label: "Actual", className: "actual" };
  if (cmp > 0) return { label: "Próximo", className: "proximo" };
  return { label: "Anterior", className: "anterior" };
}

export default function ClubHistorialSection({
  historial,
  loading,
  error,
}: ClubHistorialSectionProps) {
  const mesActual = getCurrentMesAnio();

  const sortedHistorial = useMemo(() => {
    return [...historial].sort((a, b) => {
      const cmp = comparePeriodos(b.mesAnio, a.mesAnio);
      return cmp !== 0 ? cmp : b.idHistorial - a.idHistorial;
    });
  }, [historial]);

  return (
    <section className="club-members-sidebar">
      <div className="club-month-sidebar-header">
        <p className="eyebrow">Cronograma</p>
        <h2>Historial de lecturas ({sortedHistorial.length})</h2>
      </div>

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
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
