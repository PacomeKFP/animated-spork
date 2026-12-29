export default function Marque({ sousTitre }: { sousTitre: string }) {
  return (
    <div className="flex items-center gap-3 px-2 pt-1 lg:px-3 lg:pt-3">
      <svg viewBox="0 0 40 40" className="size-10 flex-none" aria-hidden>
        <circle cx="15" cy="16" r="12" fill="var(--argile)" />
        <circle cx="26" cy="24" r="12" fill="var(--lilas)" fillOpacity="0.85" />
        <path d="M14 26a12 12 0 0 1 13-13.9A12 12 0 0 1 14 26Z" fill="var(--prune)" fillOpacity="0.55" />
      </svg>
      <div className="min-w-0">
        <p className="font-rond text-lg leading-tight font-bold">Candidatures</p>
        <p className="truncate text-sm text-douce">{sousTitre}</p>
      </div>
    </div>
  );
}
