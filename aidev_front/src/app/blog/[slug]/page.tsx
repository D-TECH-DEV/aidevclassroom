import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EnveloppeVitrine } from "@/components/layout/EnveloppeVitrine";
import { BoutonReserver } from "@/components/inscription/BoutonReserver";
import { ARTICLES_BLOG, trouveArticleParSlug } from "@/lib/blog";
import { recupereContenuSite } from "@/lib/contenu";
import { recupereSprints } from "@/lib/edition";
import { recupereSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Params = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return ARTICLES_BLOG.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const article = trouveArticleParSlug(slug);
  if (!article) return {};
  return {
    title: article.titre,
    description: article.description,
    keywords: article.motsCles,
    alternates: { canonical: `/blog/${article.slug}` },
    openGraph: {
      title: article.titre,
      description: article.description,
      type: "article",
      publishedTime: article.datePublication,
    },
  };
}

export default async function PageArticleBlog({ params }: Params) {
  const { slug } = await params;
  const article = trouveArticleParSlug(slug);
  if (!article) notFound();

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
          {
            "@type": "ListItem",
            position: 3,
            name: article.titre,
            item: `${baseUrl}/blog/${article.slug}`,
          },
        ],
      },
      {
        "@type": "Article",
        headline: article.titre,
        description: article.description,
        datePublished: article.datePublication,
        author: {
          "@type": "Organization",
          name: "AIDevClassroom",
          url: baseUrl,
        },
        publisher: {
          "@type": "Organization",
          name: "AIDevClassroom",
          url: baseUrl,
        },
        mainEntityOfPage: `${baseUrl}/blog/${article.slug}`,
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
        <article className="shell max-w-3xl space-y-8">
          <div>
            <Link
              href="/blog"
              className="font-mono text-small text-fg/60 transition-colors hover:text-fg"
            >
              ← Retour au blog
            </Link>
          </div>

          <header className="space-y-4 border-b border-fg/10 pb-6">
            <div className="flex flex-wrap items-center gap-3 font-mono text-[0.76rem] text-accent">
              <span>{article.categorie}</span>
              <span className="text-fg/40">·</span>
              <span className="text-fg/60">{article.datePublication}</span>
              <span className="text-fg/40">·</span>
              <span className="text-fg/60">{article.tempsLecture} de lecture</span>
            </div>
            <h1 className="text-display font-bold leading-tight text-fg">
              {article.titre}
            </h1>
            <p className="text-body leading-relaxed text-fg/80">
              {article.introduction}
            </p>
          </header>

          <div className="space-y-8">
            {article.sections.map((section, idx) => (
              <section key={idx} className="space-y-3">
                <h2 className="text-xl font-semibold text-fg">
                  {section.titre}
                </h2>
                {section.paragraphes.map((p, i) => (
                  <p key={i} className="text-body leading-relaxed text-fg/75">
                    {p}
                  </p>
                ))}
                {section.liste ? (
                  <ul className="space-y-2 rounded-card border border-fg/15 bg-surface p-5 text-small text-fg/85">
                    {section.liste.map((item, j) => (
                      <li key={j} className="flex items-start gap-2.5">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))}
          </div>

          <footer className="rounded-card border border-accent/35 bg-surface p-6 space-y-4">
            <h2 className="text-lg font-semibold text-fg">
              Passer à la pratique en présentiel à Yamoussoukro
            </h2>
            <p className="text-small leading-relaxed text-fg/75">
              Rejoignez le prochain atelier AIDevClassroom pour construire,
              sécuriser et déployer votre projet web assisté par l&apos;IA avec
              l&apos;accompagnement de nos mentors.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/programme"
                className="rounded-pill bg-accent px-5 py-2.5 font-mono text-small font-semibold text-bg"
              >
                Voir le programme
              </Link>
              <BoutonReserver />
            </div>
          </footer>
        </article>
      </main>
    </EnveloppeVitrine>
  );
}
