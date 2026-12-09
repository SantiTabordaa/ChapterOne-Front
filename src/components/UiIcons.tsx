import { assetUrl } from "../api/client";

interface UserAvatarProps {
  name: string;
  urlFotoPerfil?: string | null;
  className?: string;
}

export function UserAvatar({
  name,
  urlFotoPerfil,
  className = "review-avatar",
}: UserAvatarProps) {
  const inicial = (name.trim() || "U").slice(0, 1).toUpperCase();
  const resolvedUrl = urlFotoPerfil ? assetUrl(urlFotoPerfil) : undefined;

  return (
    <div className={className}>
      {resolvedUrl ? <img src={resolvedUrl} alt={name} /> : <span>{inicial}</span>}
    </div>
  );
}

export function TrashIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  );
}
