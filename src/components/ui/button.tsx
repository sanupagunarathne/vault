import { Slot } from "@radix-ui/react-slot";
import type { ComponentProps } from "react";
// Local shadcn-style button with the application's semantic color tokens.
export function Button({
  asChild = false,
  className = "",
  variant = "default",
  ...props
}: ComponentProps<"button"> & {
  asChild?: boolean;
  variant?: "default" | "outline";
}) {
  const Element = asChild ? Slot : "button";
  return (
    <Element
      data-slot="button"
      className={[variant === "default" ? "primary" : "", className].join(" ")}
      {...props}
    />
  );
}
