// The ring on its own, for the og card (scripts/brand_assets.py).
import { useEffect, useRef } from "react";
import { createRing } from "../ring/ring";

export default function CustomVisual({ className }: { className?: string }) {
  const cv = useRef<HTMLCanvasElement>(null),
    box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const r = createRing(cv.current!, box.current!, { still: true });
    r.launch();
    return r.destroy;
  }, []);
  return (
    <div className={`ringbox ${className ?? ""}`} ref={box}>
      <canvas ref={cv} />
    </div>
  );
}
