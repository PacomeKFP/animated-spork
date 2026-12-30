import type { Trace } from "@/lib/lettre";

const COTE = 100;

/** Formes reprises d'un CV importé, en points depuis le coin du bloc qui les porte. */
export default function Dessins({ traces }: { traces?: Trace[] }) {
  if (!traces?.length) return null;
  return (
    <svg className="traces" viewBox={`0 0 ${COTE} ${COTE}`} aria-hidden="true">
      {traces.map(({ d, fond = "none", bord, epais }, rang) => (
        <path key={rang} d={d} fill={fond} stroke={bord} strokeWidth={epais} />
      ))}
    </svg>
  );
}
