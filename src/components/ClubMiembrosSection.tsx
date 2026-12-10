import type { MiembroClub } from "../entities/club";
import { formatearFechaClub } from "../utils/clubFormat";
import { ClubPersonaInfo } from "./ClubPersonaInfo";

interface ClubMiembrosSectionProps {
  miembros: MiembroClub[];
  loading: boolean;
  error: string | null;
  onRetry?: () => void;
}

export function ClubMiembrosSection({
  miembros,
  loading,
  error,
  onRetry,
}: ClubMiembrosSectionProps) {
  return (
    <section className="club-section" aria-label="Miembros del club">
      <div className="club-section-header">
        <div>
          <p className="eyebrow">Membresía</p>
          <h2>
            Miembros{!loading && !error ? ` (${miembros.length})` : ""}
          </h2>
        </div>
      </div>

      {loading ? (
        <p className="status-text">Cargando miembros...</p>
      ) : error ? (
        <div className="club-membership-error-box">
          <p className="review-feedback error">{error}</p>
          {onRetry && (
            <button type="button" className="ghost" onClick={onRetry}>
              Reintentar
            </button>
          )}
        </div>
      ) : miembros.length === 0 ? (
        <div className="review-empty">
          <p>Todavía no hay miembros registrados en este club.</p>
        </div>
      ) : (
        <div className="club-members-grid">
          {miembros.map((miembro) => {
            const fechaUnion = !miembro.esAdministradorClub
              ? formatearFechaClub(miembro.fechaUnion)
              : "";
            const etiquetaRol = miembro.esAdministradorClub
              ? "Administrador de club"
              : "Miembro";
            const claseRol = miembro.esAdministradorClub
              ? "club-membership-badge status-admin"
              : "club-membership-badge status-aceptado";

            return (
              <article key={miembro.idUsuario} className="club-member-card">
                <ClubPersonaInfo
                  persona={miembro}
                  subtitulo={
                    fechaUnion ? `Miembro desde ${fechaUnion}` : undefined
                  }
                />
                <span className={claseRol}>{etiquetaRol}</span>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
