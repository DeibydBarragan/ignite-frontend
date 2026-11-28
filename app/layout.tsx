import type { Metadata } from "next";
import { Figtree, JetBrains_Mono } from "next/font/google";
import { BotProvider } from "@/context/bot-context";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

// Figtree es una fuente variable: no hace falta indicar los pesos.
const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
  display: "swap",
});

// La monoespaciada es solo para cifras y metadatos.
const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Ignite · Discord Bot Controller",
  description: "Controla la música, la voz TTS y el soundboard de tu servidor de Discord desde la web.",
  icons: {
    icon: "/ignite.svg",
  },
  openGraph: {
    title: "Ignite · Discord Bot Controller",
    description: "Controla la música, la voz TTS y el soundboard de tu servidor de Discord desde la web.",
    locale: "es_ES",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Ignite · Discord Bot Controller",
    description: "Controla la música, la voz TTS y el soundboard de tu servidor de Discord desde la web.",
  },
};

const themeScript = `(function(){try{var t=localStorage.getItem("theme");if(!t){t="dark";}if(t==="dark"){document.documentElement.classList.add("dark");}else{document.documentElement.classList.remove("dark");}}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`dark ${figtree.variable} ${jetbrains.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen flex flex-col font-sans">
        <ToastProvider>
          <BotProvider>
            {children}
          </BotProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
