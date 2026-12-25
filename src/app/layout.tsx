import type { Metadata, Viewport } from "next";
import { Literata, National_Park } from "next/font/google";
import { Toaster } from "sonner";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { BurnLayer } from "@/components/scene/burn-layer";
import { Forest } from "@/components/scene/forest";
import "./globals.css";

// The lettering on American national park signs, routed into wood.
const nationalPark = National_Park({
  variable: "--font-national-park",
  subsets: ["latin"],
  // Next has no size data for this face to build a fallback from.
  adjustFontFallback: false,
});
// A book face, for the parts you would read aloud.
const literata = Literata({ variable: "--font-literata", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Kindling: find a film you both want to watch", template: "%s | Kindling" },
  description: "Swipe through films streaming in Ireland, toss the duds on the campfire and see what you both kept.",
  // IMDb's scores are for personal use, so this stays between the people who have the link.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0c1413" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IE" className={`${nationalPark.variable} ${literata.variable}`}>
      <body className="overflow-x-clip">
        <div className="fixed inset-0 -z-20">
          <Forest />
        </div>
        <Header />
        <main>{children}</main>
        <Footer />
        <BurnLayer />
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: "var(--color-moss)",
              color: "var(--color-cream)",
              border: "1px solid var(--color-line)",
              borderRadius: "var(--radius-control)",
              fontFamily: "var(--font-sign)",
              fontSize: 15,
            },
          }}
        />
      </body>
    </html>
  );
}
