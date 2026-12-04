import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/packages/", "/about", "/contact"],
        disallow: [
          "/admin",
          "/admin/",
          "/broker",
          "/broker/",
          "/api/",
          "/checkout/",
          "/ticket/",
          "/trips/",
          "/login",
          "/dev/",
        ],
      },
    ],
    host: "https://ajinkyatours.com",
  };
}
