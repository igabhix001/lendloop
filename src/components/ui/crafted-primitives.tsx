"use client";

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react";
import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * 1. Inspired by ui.aceternity.com — razor-thin scroll-linked progress rule
 * along the bottom edge of the sticky header.
 */
export function ScrollProgressRule({ className }: { className?: string }) {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  if (prefersReduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: "0% 50%" }}
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[var(--color-forest)] via-[var(--color-forest)] to-[var(--color-honey)]",
        className,
      )}
    />
  );
}

/**
 * 2. Inspired by animate-ui.com — calm rolling digit transition for real counts.
 */
export function SlidingNumber({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <span className={cn("tabular-nums", className)}>{value}</span>;
  }

  return (
    <span className={cn("relative inline-flex overflow-hidden tabular-nums", className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: "65%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-65%", opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * 3. Inspired by magicui.design — restrained warm specular sheen on the hero pill.
 */
export function AnimatedShinyBadge({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "lendloop-shiny-badge relative inline-flex items-center gap-2 overflow-hidden rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-1 text-xs font-medium text-[var(--color-forest)]",
        className,
      )}
    >
      {children}
    </span>
  );
}

/**
 * 4. Inspired by reactbits.dev & ui.aceternity.com — subtle radial sage cursor
 * spotlight strictly on pointer hover (zero glow spam, off under reduced motion).
 */
export function SpotlightCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  function handleMove(e: PointerEvent<HTMLDivElement>) {
    if (prefersReduced || e.pointerType !== "mouse" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
    ref.current.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
  }

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      className={cn("lendloop-spotlight relative overflow-hidden", className)}
    >
      {children}
    </div>
  );
}

/**
 * 5. Inspired by reactbits.dev & design-spells — gentle tactile magnetic follow
 * (±4px spring) for the primary hero CTA only.
 */
export function MagneticCta({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 320, damping: 24, mass: 0.4 });
  const y = useSpring(rawY, { stiffness: 320, damping: 24, mass: 0.4 });

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  function onMove(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    rawX.set(Math.max(-5, Math.min(5, (e.clientX - cx) * 0.14)));
    rawY.set(Math.max(-4, Math.min(4, (e.clientY - cy) * 0.14)));
  }

  function onLeave() {
    rawX.set(0);
    rawY.set(0);
  }

  return (
    <motion.div
      style={{ x, y }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={cn("inline-block", className)}
    >
      {children}
    </motion.div>
  );
}

/**
 * 6. Inspired by motion-primitives.com — restrained architectural tilt (±2deg)
 * on the hero workshop photograph frame for tactile physical depth.
 */
export function TiltEditorialFrame({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const rawRx = useMotionValue(0);
  const rawRy = useMotionValue(0);
  const rotateX = useSpring(rawRx, { stiffness: 180, damping: 22 });
  const rotateY = useSpring(rawRy, { stiffness: 180, damping: 22 });

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  function onMove(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rawRy.set(px * 3.2);
    rawRx.set(-py * 2.6);
  }

  function onLeave() {
    rawRx.set(0);
    rawRy.set(0);
  }

  return (
    <div style={{ perspective: 1100 }} className={className}>
      <motion.div
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * 7. Inspired by coss.com/ui (Origin UI) — global "/" keyboard listener hook
 * that focuses the search bar instantly when not typing inside another field.
 */
export function useSlashFocusShortcut(inputRef: React.RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      inputRef.current?.focus();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [inputRef]);
}
