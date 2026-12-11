import type { ReactNode } from "react";
import { cx } from "./ui";

export function Logo({ className, tamano = 30 }: { className?: string; tamano?: number }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 32 32" width={tamano} height={tamano} aria-hidden className="shrink-0">
        <rect width="32" height="32" rx="9" fill="#1E1A16" />
        <path d="M23.8 11.5A9 9 0 1 0 25 17" stroke="#E5A436" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M24.7 6.6l-.9 5.2-5.1-1.1" stroke="#E5A436" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M11.9 16.3l2.9 2.9 5.1-5.5" stroke="#FFFDF9" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="titulo text-[22px] font-extrabold leading-none tracking-tight">Repazo</span>
    </span>
  );
}

/** Palabra destacada con un subrayado hecho a mano que se dibuja una vez. */
export function Subrayado({
  children,
  color = "#E5A436",
  className,
}: {
  children: ReactNode;
  color?: string;
  className?: string;
}) {
  return (
    <span className={cx("relative inline-block whitespace-nowrap", className)}>
      <span className="relative z-[1]">{children}</span>
      <svg
        aria-hidden
        viewBox="0 0 300 24"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -bottom-[0.1em] left-[-3%] z-0 h-[0.42em] w-[106%]"
      >
        <path
          className="trazo-mano"
          pathLength={1}
          d="M4 15.5C58 8.2 121 5.6 182 7.4c42 1.2 79 4.5 114 9.4"
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
