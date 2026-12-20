import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", start_url: "/", scope: "/", name: "Ignite Music", short_name: "Ignite", lang: "es",
    description: "Controla la música y los sonidos de tu servidor de Discord.",
    display: "standalone", theme_color: "#131416", background_color: "#131416",
    icons: [
      { src: "/ignite-192.png", sizes: "192x192", type: "image/png" },
      { src: "/ignite-512.png", sizes: "512x512", type: "image/png" },
      { src: "/ignite-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
