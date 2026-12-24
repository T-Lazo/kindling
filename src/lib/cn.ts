import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const merge = extendTailwindMerge({
  extend: { theme: { radius: ["tag", "control", "card", "panel"], shadow: ["lifted"] } },
});

export const cn = (...inputs: ClassValue[]) => merge(clsx(inputs));
