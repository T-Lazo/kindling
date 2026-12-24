import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const LOOKS = {
  ember: "bg-ember text-coal hover:bg-[#ffa653]",
  plain: "border border-line bg-moss text-cream hover:bg-fern",
  quiet: "text-linen hover:bg-moss hover:text-cream",
};

const SIZES = {
  small: "h-9 gap-2 px-3 text-[14px]",
  medium: "h-11 gap-2 px-4 text-[15px]",
  icon: "size-9 justify-center",
};

type Look = { look?: keyof typeof LOOKS; size?: keyof typeof SIZES };

export const buttonStyle = ({ look = "plain", size = "medium" }: Look = {}) =>
  cn(
    "inline-flex shrink-0 items-center justify-center rounded-control font-medium whitespace-nowrap",
    "transition-[background-color,color,transform] duration-150 ease-settle active:scale-[0.97]",
    "disabled:pointer-events-none disabled:opacity-40",
    LOOKS[look],
    SIZES[size],
  );

export function Button({ look, size, className, ...props }: ComponentProps<"button"> & Look) {
  return <button type="button" className={cn(buttonStyle({ look, size }), className)} {...props} />;
}
