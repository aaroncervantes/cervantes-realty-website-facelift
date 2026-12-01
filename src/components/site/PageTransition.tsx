import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

/**
 * Short opacity crossfade between routes — no hard cut.
 * ~450ms ease-out; skipped when prefers-reduced-motion.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const reduced = usePrefersReducedMotion();
  const [show, setShow] = useState(true);

  useEffect(() => {
    if (reduced) {
      setShow(true);
      return;
    }
    setShow(false);
    let nested = 0;
    const id = requestAnimationFrame(() => {
      nested = requestAnimationFrame(() => setShow(true));
    });
    return () => {
      cancelAnimationFrame(id);
      cancelAnimationFrame(nested);
    };
  }, [location.pathname, reduced]);

  return (
    <div
      key={location.pathname}
      className={
        reduced
          ? undefined
          : `transition-opacity duration-500 ease-out ${
              show ? "opacity-100" : "opacity-0"
            }`
      }
    >
      {children}
    </div>
  );
}
