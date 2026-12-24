import type { ComponentProps } from "react";

export default function IconButton({
  label,
  title = label,
  ...props
}: Omit<ComponentProps<"button">, "aria-label" | "className" | "type"> & { label: string }) {
  return (
    <button
      {...props}
      type="button"
      title={title}
      aria-label={label}
      className="grid size-8 shrink-0 place-items-center rounded-lg text-stone-600 transition-colors
        hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-stone-900
        disabled:cursor-not-allowed disabled:text-stone-300 disabled:hover:bg-transparent"
    />
  );
}
