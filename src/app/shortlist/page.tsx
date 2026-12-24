import type { Metadata } from "next";
import { Dusk } from "@/components/scene/dusk";
import { ShortlistScreen } from "@/components/screens/shortlist-screen";

export const metadata: Metadata = { title: "Shortlist" };

export default function ShortlistPage() {
  return (
    <div className="mx-auto max-w-[1360px] px-4 lg:px-8">
      <Dusk />
      <ShortlistScreen />
    </div>
  );
}
