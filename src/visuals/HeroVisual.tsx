import CurveVisual from "./CurveVisual";
import CustomVisual from "../brand/CustomVisual";
import type { Layout } from "../brand/theme";

export function HeroVisual({ kind, className = "" }: { kind: Layout["visual"]; className?: string }) {
  return kind === "curve" ? <CurveVisual className={className} /> : <CustomVisual className={className} />;
}
