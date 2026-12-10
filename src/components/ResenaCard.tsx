import type { Resena } from "../entities/resena";
import { UserAvatar } from "./UiIcons";

export type OrdenResenas = "recientes" | "mayor" | "menor";

export function formatearFechaResena(fechaStr?: string | null): string {
  if (!fechaStr) return "";
  const partes = fechaStr.split("-");
  if (partes.length === 3) {
    const fecha = new Date(
      Number(partes[0]),
      Number(partes[1]) - 1,
      Number(partes[2]),
    );
    if (!isNaN(fecha.getTime())) {
      return fecha.toLocaleDateString("es-AR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    }
  }
  return fechaStr;
}

export function renderEstrellas(puntaje: number): string {
  const llenas = Math.round(puntaje);
  return (
    "★".repeat(Math.max(0, Math.min(5, llenas))) +
    "☆".repeat(Math.max(0, 5 - Math.min(5, llenas)))
  );
}

export function ordenarResenas(
  resenas: Resena[],
  orden: OrdenResenas,
): Resena[] {
  return [...resenas].sort((a, b) => {
    if (orden === "mayor") {
      return (b.puntaje ?? 0) - (a.puntaje ?? 0);
    }
    if (orden === "menor") {
      return (a.puntaje ?? 0) - (b.puntaje ?? 0);
    }
    const fa = a.fechaResena ?? "";
    const fb = b.fechaResena ?? "";
    if (fb !== fa) return fb.localeCompare(fa);
    return b.idResena - a.idResena;
  });
}

export interface ResenaCardProps {
  resena: Resena;
  esMia?: boolean;
  esAdminGlobal?: boolean;
  badgeExtra?: string | null;
  isLoggedIn?: boolean;
  deshabilitarAcciones?: boolean;
  ocultarAcciones?: boolean;
  onEditar?: (resena: Resena) => void;
  onEliminar?: (idResena: number, esMia: boolean) => void;
  onDesestimarDenuncia?: (idResena: number) => void;
  onDenunciar?: (resena: Resena) => void;
}

export function ResenaCard({
  resena,
  esMia = false,
  esAdminGlobal = false,
  badgeExtra = null,
  isLoggedIn = false,
  deshabilitarAcciones = false,
  ocultarAcciones = false,
  onEditar,
  onEliminar,
  onDesestimarDenuncia,
  onDenunciar,
}: ResenaCardProps) {
  const nombreMostrar =
    resena.nombreUsuario || resena.apellidoUsuario
      ? `${resena.nombreUsuario ?? ""} ${resena.apellidoUsuario ?? ""}`.trim()
      : resena.username || "Lector de ChapterOne";

  const puedeEditar = Boolean((esMia || esAdminGlobal) && onEditar);
  const puedeEliminar = Boolean((esMia || esAdminGlobal) && onEliminar);
  const puedeDesestimar = Boolean(
    esAdminGlobal && resena.denunciada && onDesestimarDenuncia,
  );
  const puedeDenunciar = Boolean(!esMia && !resena.denunciada && onDenunciar);
  const tieneAcciones =
    isLoggedIn &&
    !ocultarAcciones &&
    (puedeEditar || puedeEliminar || puedeDesestimar || puedeDenunciar);

  return (
    <article
      className={`review-card ${esMia ? "review-card-own" : ""} ${esAdminGlobal && resena.denunciada ? "review-card-reported" : ""}`}
    >
      <div className="review-card-header">
        <div className="review-author">
          <UserAvatar
            name={nombreMostrar}
            urlFotoPerfil={resena.urlFotoPerfil}
          />
          <div>
            <div className="review-author-name">
              <strong>{nombreMostrar}</strong>
              {resena.username && (
                <span className="review-username">@{resena.username}</span>
              )}
              {badgeExtra && (
                <span className="review-club-admin-badge">{badgeExtra}</span>
              )}
              {esMia && <span className="review-own-badge">Tu reseña</span>}
              {resena.denunciada && (
                <span className="review-reported-badge">Denunciada</span>
              )}
            </div>
            {resena.fechaResena && (
              <span className="review-date">
                {formatearFechaResena(resena.fechaResena)}
              </span>
            )}
          </div>
        </div>

        <div className="review-rating-badge">
          <span className="review-stars" aria-hidden="true">
            {renderEstrellas(resena.puntaje)}
          </span>
          <span className="review-score">{resena.puntaje.toFixed(1)}</span>
        </div>
      </div>

      {resena.contenido && resena.contenido.trim() !== "" && (
        <p className="review-content">{resena.contenido}</p>
      )}

      {esAdminGlobal && resena.denunciada && resena.motivoDenuncia && (
        <p className="review-report-reason">
          <strong>Motivo de denuncia:</strong> {resena.motivoDenuncia}
        </p>
      )}

      {tieneAcciones && (
        <div className="review-card-actions">
          {puedeEditar && onEditar && (
            <button
              type="button"
              className="review-action-btn"
              onClick={() => onEditar(resena)}
              disabled={deshabilitarAcciones}
            >
              {esMia ? "Editar reseña" : "Editar (Administrador)"}
            </button>
          )}

          {puedeEliminar && onEliminar && (
            <button
              type="button"
              className="review-action-btn danger"
              onClick={() => onEliminar(resena.idResena, esMia)}
              disabled={deshabilitarAcciones}
            >
              {esMia ? "Eliminar" : "Eliminar (Administrador)"}
            </button>
          )}

          {puedeDesestimar && onDesestimarDenuncia && (
            <button
              type="button"
              className="review-action-btn"
              onClick={() => onDesestimarDenuncia(resena.idResena)}
              disabled={deshabilitarAcciones}
            >
              Quitar denuncia
            </button>
          )}

          {puedeDenunciar && onDenunciar && (
            <button
              type="button"
              className="review-action-btn report"
              onClick={() => onDenunciar(resena)}
              disabled={deshabilitarAcciones}
            >
              Denunciar
            </button>
          )}
        </div>
      )}
    </article>
  );
}
