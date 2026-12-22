"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

export interface EditorialAccordionItem {
  src: string;
  alt: string;
  label: string;
  caption: string;
}

/**
 * Inspired by 21st.dev Interactive Image Accordion & reactbits.dev Accordion Gallery.
 * Smooth flex-grow expansion on desktop hover/focus/click; crisp stacked cards on mobile.
 */
export function EditorialAccordionGallery({
  items,
}: {
  items: EditorialAccordionItem[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <div className="flex flex-col gap-4 md:h-[380px] md:flex-row">
      {items.map((item, idx) => {
        const active = idx === activeIndex;
        return (
          <button
            key={item.label}
            type="button"
            onMouseEnter={() => setActiveIndex(idx)}
            onFocus={() => setActiveIndex(idx)}
            onClick={() => setActiveIndex(idx)}
            aria-expanded={active}
            className={cn(
              "group relative flex min-h-[220px] flex-1 cursor-pointer flex-col justify-end overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-forest-deep)] text-left transition-[flex-grow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-forest)] md:min-h-0",
              active ? "md:flex-[2.6]" : "md:flex-[1]",
            )}
          >
            <Image
              src={item.src}
              alt={item.alt}
              fill
              loading="eager"
              sizes="(max-width: 768px) 100vw, 50vw"
              className={cn(
                "object-cover transition-transform duration-700 ease-out",
                active ? "scale-[1.03]" : "scale-100 opacity-85",
              )}
            />
            <div
              aria-hidden="true"
              className={cn(
                "absolute inset-0 transition-opacity duration-300",
                active
                  ? "bg-gradient-to-t from-[#102620]/88 via-[#102620]/25 to-transparent"
                  : "bg-gradient-to-t from-[#102620]/82 via-[#102620]/40 to-[#102620]/15",
              )}
            />
            <div className="relative z-10 p-5 md:p-6">
              <p className="font-display text-lg font-medium leading-tight tracking-[-0.015em] text-[var(--color-footer-ink)] md:text-xl">
                {item.label}
              </p>
              <p
                className={cn(
                  "mt-1.5 max-w-md text-sm leading-relaxed text-[var(--color-footer-ink)]/85 transition-opacity duration-300",
                  active ? "opacity-100" : "md:line-clamp-1 md:opacity-75",
                )}
              >
                {item.caption}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
