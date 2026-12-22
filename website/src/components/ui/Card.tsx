import type { ComponentProps } from "react";

export type CardVariant = "surface" | "elevated" | "inset";

export function Card({
  variant = "surface",
  className = "",
  ...props
}: ComponentProps<"div"> & { variant?: CardVariant }) {
  const variantClass =
    variant === "elevated"
      ? "site-card--elevated"
      : variant === "inset"
        ? "site-card--inset"
        : "bg-surface";
  return (
    <div
      className={`site-card min-w-0 ${variantClass} ${className}`}
      {...props}
    />
  );
}
