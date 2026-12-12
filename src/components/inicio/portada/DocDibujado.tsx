import { cx } from "@/components/ui";

/*
 * Hoja dibujada de 28×36 (SPEC §7.6): papel con sombra suave, franja superior de color
 * y tres líneas de texto. Acompaña cada entregable del split del material.
 * Sin "use client" y sin ids: es solo CSS.
 */
export function DocDibujado({ color, className }: { color: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cx(
        "inline-flex h-9 w-7 shrink-0 flex-col overflow-hidden rounded-[5px] bg-hoja shadow-suave",
        className,
      )}
    >
      <span className="h-1.5 w-full shrink-0" style={{ background: color }} />
      <span className="flex flex-1 flex-col gap-[4px] px-[5px] pt-[6px]">
        <span className="h-[2px] w-full rounded-full bg-papel-3" />
        <span className="h-[2px] w-[76%] rounded-full bg-papel-3" />
        <span className="h-[2px] w-[90%] rounded-full bg-papel-3" />
      </span>
    </span>
  );
}
