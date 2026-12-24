import type { Metadata } from "next";
import { TogetherScreen } from "@/components/screens/together-screen";

export const metadata: Metadata = {
  title: "Swipe together",
  description: "Two people swipe the same films. You only see the ones you both kept.",
};

export default function TogetherPage() {
  return <TogetherScreen />;
}
