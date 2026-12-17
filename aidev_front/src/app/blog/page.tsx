import type { Metadata } from "next";
import Link from "next/link";
import { EnveloppeVitrine } from "@/components/layout/EnveloppeVitrine";
import { ARTICLES_BLOG } from "@/lib/blog";
import { recupereContenuSite } from "@/lib/contenu";
import { recupereSprints } from "@/lib/edition";
import { recupereSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Blog Développement Web, Sécurité & IA en Côte d'Ivoire",
  description:
    "Articles et guides pratiques pour les développeurs en Côte d'Ivoire (Yamoussoukro, Abidjan) : coder avec l'IA sans faille de sécurité, portfolio développeur et ateliers présentiels.",
  alternates: { canonical: "/blog" },
};

export default async function PageBlog() {
  const [sprints, contenu] = await Promise.all([
    recupereSprints(),
    recupereContenuSite(),
  ]);
  const edition = sprints.find((s) => s.statut === "ACTIVE") ?? null;
  const baseUrl = recupereSiteUrl();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Accueil", item: `${baseUrl}/` },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${baseUrl}/blog` },
        ],
      },
      {
        "@type": "Blog",
        name: "Blog technique AIDevClassroom",
        url: `${baseUrl}/blog`,
        blogPost: ARTICLES_BLOG.map((a) => ({
          "@type": "BlogPosting",
          headline: a.titre,
          description: a.description,
          datePublished: a.datePublication,
          url: `${baseUrl}/blog/${a.slug}`,
        })),
      },
    ],
  };

  return (
    <EnveloppeVitrine sprints={sprints} edition={edition} contenu={contenu}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <main className="pb-20 pt-[calc(clamp(6rem,14svh,10rem)+env(safe-area-inset-top,0rem))]">
        <section className="shell space-y-10">
          <div className="max-w-3xl space-y-4">
            <p className="font-mono text-small uppercase tracking-[0.16em] text-accent">
              Ressources &amp; Guides · AIDevClassroom
            </p>
            <h1 className="text-display font-bold leading-tight text-fg">
              Guides pratiques pour coder avec l&apos;IA en production
            </h1>
            <p className="text-body leading-relaxed text-fg/75">
              Sécurité web, architecture logicielle, portfolio développeur et
              retours d&apos;expérience depuis nos ateliers à Yamoussoukro.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {ARTICLES_BLOG.map((article) => (
              <article
                key={article.slug}
                className="flex flex-col justify-between rounded-card border border-fg/15 bg-surface p-6 transition-colors hover:border-accent/45"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 font-mono text-[0.74rem] text-accent">
                    <span>{article.categorie}</span>
                    <span className="text-fg/50">{article.tempsLecture}</span>
                  </div>
                  <h2 className="text-lg font-semibold leading-snug text-fg">
                    <Link
                      href={`/blog/${article.slug}`}
                      className="hover:text-accent"
                    >
                      {article.titre}
                    </Link>
                  </h2>
                  <p className="text-small leading-relaxed text-fg/70">
                    {article.description}
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-fg/10">
                  <Link
                    href={`/blog/${article.slug}`}
                    className="font-mono text-small font-semibold text-accent hover:underline"
                  >
                    Lire l&apos;article →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </EnveloppeVitrine>
  );
}
