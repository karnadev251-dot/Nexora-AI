import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NEXORA AI", short_name: "NEXORA", start_url: "/", display: "standalone",
    background_color: "#F7F5EC", theme_color: "#063B2B",
    icons: [192, 512].map((s) => ({ src: `/icons/icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png" })),
  };
}
