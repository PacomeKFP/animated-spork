const CRETES = [
  ["var(--lilas)", 0.2, "M0 70C120 34 210 88 330 58S560 22 800 66V140H0Z"],
  ["var(--argile)", 0.22, "M0 96C140 60 260 112 420 82S660 62 800 92V140H0Z"],
  ["var(--mousse)", 0.24, "M0 116C160 92 300 130 470 108S700 100 800 116V140H0Z"],
] as const;

export default function Dunes() {
  return (
    <svg viewBox="0 0 800 140" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-24 w-full" aria-hidden>
      {CRETES.map(([couleur, voile, trace]) => (
        <path key={trace} d={trace} fill={couleur} fillOpacity={voile} />
      ))}
    </svg>
  );
}
