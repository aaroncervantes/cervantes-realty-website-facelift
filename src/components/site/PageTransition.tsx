import { useEffect, useState, type ReactNode } from "react";
import { useLocation, type Location } from "react-router-dom";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

const FADE_OUT_MS = 220;

/**
 * Short opacity crossfade between routes.
 * Pins Routes to `displayLocation` so the outgoing page stays painted
 * during fade-out (Routes otherwise re-renders from live router context).
 */
export function PageTransition({
  children,
}: {
  children: (location: Location) => ReactNode;
}) {
  const location = useLocation();
  const reduced = usePrefersReducedMotion();
  const [displayLocation, setDisplayLocation] = useState(location);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (location.pathname === displayLocation.pathname) {
      setDisplayLocation(location);
      return;
    }

    if (reduced) {
      setDisplayLocation(location);
      setVisible(true);
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      return;
    }

    setVisible(false);
    const swap = window.setTimeout(() => {
      setDisplayLocation(location);
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
    }, FADE_OUT_MS);

    return () => clearTimeout(swap);
  }, [location, displayLocation.pathname, reduced]);

  return (
    <div
      className={
        reduced
          ? undefined
          : `transition-opacity duration-500 ease-out ${
              visible ? "opacity-100" : "opacity-0"
            }`
      }
    >
      {children(displayLocation)}
    </div>
  );
}
