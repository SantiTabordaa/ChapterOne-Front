import { assetUrl } from "../api/client";
import type { PerfilUsuarioClub } from "../entities/club";
import {
  formatearNombreUsuario,
  obtenerInicialUsuario,
} from "../utils/clubFormat";

interface ClubPersonaInfoProps {
  persona: PerfilUsuarioClub;
  subtitulo?: string;
}

export function ClubPersonaInfo({ persona, subtitulo }: ClubPersonaInfoProps) {
  const nombre = formatearNombreUsuario(persona);
  const avatar = assetUrl(persona.urlFotoPerfil);
  const inicial = obtenerInicialUsuario(persona);

  return (
    <div className="review-author">
      <div className="review-avatar">
        {avatar ? <img src={avatar} alt={nombre} /> : <span>{inicial}</span>}
      </div>
      <div className="club-person-info">
        <span className="review-author-name">{nombre}</span>
        <span className="review-username">@{persona.username}</span>
        {subtitulo && <span className="review-date">{subtitulo}</span>}
      </div>
    </div>
  );
}
