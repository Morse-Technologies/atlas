import type { Metadata, Viewport } from "next";
import { Providers } from "./providers";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // lets env(safe-area-inset-*) carry the notch and home-bar insets
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f6f6" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0c0c" },
  ],
};

export const metadata: Metadata = {
  title: { default: "Atlas", template: "%s | Atlas" },
  description: "Answers from your organization's documentation, always with the source.",
  icons: { icon: "/atlas-icon.svg" },
};

// Applies the theme before first paint so there is no flash. data-theme is always set (the library is dark
// without it); with nothing saved it keeps following the system.
const themeScript = `try{var d=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)");
var read=function(k){try{return localStorage.getItem(k)}catch(e){return null}};
var apply=function(){var t=read("atlas-theme");d.dataset.theme=t==="dark"||t==="light"?t:m.matches?"dark":"light"};
apply();m.addEventListener("change",apply)}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-palette="graphite" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
