import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BachatBite — Deal Bandit Optimizer",
    short_name: "BachatBite",
    description:
      "Find the true lowest-cost takeout deal across Pakistan. Catch hidden fees, match your bank cards locally, and compare pickup vs delivery.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f4f6f1",
    theme_color: "#0f5c3e",
    categories: ["food", "shopping", "finance"],
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
