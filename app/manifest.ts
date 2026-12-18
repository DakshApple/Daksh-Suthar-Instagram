import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "Frame One", short_name: "Frame One", start_url: "/today", display: "standalone", background_color: "#3d2b1f", theme_color: "#3d2b1f", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }] };
}
