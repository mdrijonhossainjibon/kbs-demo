import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Captask — Human Tasks, Real Rewards",
    short_name: "Captask",
    description:
      "Solve captcha & data tasks and earn real rewards. Withdraw anytime to crypto.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f4f6fb",
    theme_color: "#2563eb",
    categories: ["productivity", "finance", "utilities"],
  };
}
