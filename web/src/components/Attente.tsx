import { LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";

type Props = { titre: string; detail: string; depuis: number };

export default function Attente({ titre, detail, depuis }: Props) {
  const [maintenant, setMaintenant] = useState(() => Date.now());
  useEffect(() => {
    const horloge = setInterval(() => setMaintenant(Date.now()), 1000);
    return () => clearInterval(horloge);
  }, []);
  return (
    <div role="status" className="flex items-start gap-3.5 rounded-3xl bg-lilas-pale p-4">
      <LoaderCircle className="mt-0.5 size-5 flex-none animate-spin text-lilas-encre" aria-hidden />
      <div className="min-w-0 flex-1 text-sm">
        <p className="flex justify-between gap-3 font-medium">
          {titre} <span className="font-normal text-douce tabular-nums">{Math.max(0, Math.round((maintenant - depuis) / 1000))} s</span>
        </p>
        <p className="text-douce">{detail}</p>
        <span className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-papier">
          <span className="block h-full w-1/3 animate-[glisse_1.6s_ease-in-out_infinite] rounded-full bg-lilas" />
        </span>
      </div>
    </div>
  );
}
