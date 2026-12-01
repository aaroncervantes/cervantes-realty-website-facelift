import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

/**
 * One-shot scroll reveal — soft fade + slight rise (~500ms).
 * Honors prefers-reduced-motion by showing immediately.
 */
export function Reveal({
  id,
  children,
  className,
  delay = 0,
  as: Tag = "div",
}: {
  id?: string;
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "section" | "article";
}) {
  const ref = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const [visible, setVisible] = useState(reduced);

  useEffect(() => {
    if (reduced) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reduced]);

  return (
    <Tag
      ref={ref as never}
      id={id}
      style={reduced ? undefined : { transitionDelay: `${delay}ms` }}
      className={`cr-reveal ${visible ? "cr-reveal-in" : ""} ${className || ""}`}
    >
      {children}
    </Tag>
  );
}
