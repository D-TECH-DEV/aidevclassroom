import type { MetadataRoute } from "next";

import { ARTICLES_BLOG } from "@/lib/blog";
import { recupereSiteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = recupereSiteUrl();
  const maintenant = new Date();
  return [
    {
      url: `${baseUrl}/`,
      lastModified: maintenant,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/programme`,
      lastModified: maintenant,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/formateurs`,
      lastModified: maintenant,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/a-propos`,
      lastModified: maintenant,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: maintenant,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...ARTICLES_BLOG.map((article) => ({
      url: `${baseUrl}/blog/${article.slug}`,
      lastModified: new Date(article.datePublication),
      changeFrequency: "monthly" as const,
      priority: 0.75,
    })),
    {
      url: `${baseUrl}/llms.txt`,
      lastModified: maintenant,
      changeFrequency: "weekly",
      priority: 0.6,
    },
  ];
}
