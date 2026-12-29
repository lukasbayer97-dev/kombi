import type { MetadataRoute } from "next";

/** Gives the home screen its icon. It opens in the browser, because that is where the closet is stored. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kombi",
    short_name: "Kombi",
    description: "Outfits from the clothes you already own.",
    start_url: "/",
    display: "browser",
    background_color: "#fafaf8",
    theme_color: "#fafaf8",
    icons: [
      { src: "/app-icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/app-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/app-icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
