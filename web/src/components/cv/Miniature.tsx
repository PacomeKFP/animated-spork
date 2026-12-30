import { cn } from "cn";
import { memo, startTransition, useEffect, useRef, useState } from "react";
import Feuille from "@/components/cv/Feuille";
import type { CvDocument } from "@/lib/cv";

/** Dessinée seulement quand elle approche de l'écran. */
function useVisible() {
  const zone = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!zone.current) return;
    const observateur = new IntersectionObserver(([{ isIntersecting }]) => isIntersecting && startTransition(() => setVisible(true)), { rootMargin: "300px" });
    observateur.observe(zone.current);
    return () => observateur.disconnect();
  }, []);
  return { zone, visible };
}

function Miniature({ cv, className }: { cv: CvDocument; className?: string }) {
  const { zone, visible } = useVisible();
  return (
    <span ref={zone} inert className={cn("block aspect-[210/240] overflow-hidden rounded-2xl bg-white text-left ring-1 ring-trait", className)}>
      {visible && <Feuille figee cv={cv} />}
    </span>
  );
}

export default memo(Miniature);
