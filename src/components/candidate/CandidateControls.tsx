import type { ComponentProps, ReactNode } from "react";

const buttonVariants = {
  primary: "border-transparent bg-stone-900 text-white hover:bg-stone-800",
  outline: "border-stone-300 bg-white text-stone-900 hover:bg-stone-50",
};

const buttonSizes = {
  sm: "px-3 py-1 text-xs",
  md: "px-4 py-2 text-sm",
};

export function CandidateButton({
  variant = "primary",
  size = "md",
  type = "button",
  ...props
}: Omit<ComponentProps<"button">, "className"> & {
  variant?: keyof typeof buttonVariants;
  size?: keyof typeof buttonSizes;
}) {
  return (
    <button
      {...props}
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-full border font-medium
        transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900
        disabled:cursor-not-allowed disabled:opacity-60 ${buttonVariants[variant]} ${buttonSizes[size]}`}
    />
  );
}

const badgeTones = {
  neutral: "border-transparent bg-stone-100 text-stone-700",
  success: "border-green-200 bg-green-50 text-green-800",
  outline: "border-stone-200 bg-white text-stone-700",
  danger: "border-red-200 bg-red-50 text-red-700",
};

export function CandidateBadge({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof badgeTones;
  children: ReactNode;
}) {
  return (
    <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs leading-tight ${badgeTones[tone]}`}>
      {children}
    </span>
  );
}
