import type { MetadataRoute } from "next";
import { color } from "../../../design-system/website/tokens";
import { SITE } from "@/lib/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Web3Chess — Play Chess Online in Telegram",
    short_name: "Web3Chess",
    description: SITE.description,
    start_url: "/",
    display: "standalone",
    background_color: color.warmCanvas,
    theme_color: color.warmCanvas,
    icons: [
      {
        src: "/icon.png",
        sizes: "any",
        type: "image/png",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
