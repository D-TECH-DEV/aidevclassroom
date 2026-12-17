import type { Metadata } from "next";
import Link from "next/link";
import { EnveloppeVitrine } from "@/components/layout/EnveloppeVitrine";
import { Formateurs } from "@/components/sections/Formateurs";
import { recupereContenuSite } from "@/lib/contenu";
import { recupereSprints } from "@/lib/edition";
import { recupereSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Formateurs & Mentors Développement Web et IA",
  description:
    "Rencontrez les formateurs et ingénieurs mentors d'AIDevClassroom à Yamoussoukro (Côte d'Ivoire) : accompagnement pratique sur le code, la sécurité et le déploiement.",
  alternates: { canonical: "/formateurs" },
};

export default async function PageFormateurs() {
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
          {
            "@type": "ListItem",
            position: 2,
            name: "Formateurs",
            item: `${baseUrl}/formateurs`,
          },
        ],
      },
      ...contenu.trainers.map((t) => ({
        "@type": "Person",
        name: [t.firstName, t.lastName].filter(Boolean).join(" ").trim(),
        jobTitle: t.role,
        ...(t.bio ? { description: t.bio } : {}),
        worksFor: {
          "@type": "EducationalOrganization",
          name: "AIDevClassroom",
          url: baseUrl,
        },
      })),
    ],
  };

  return (
    <EnveloppeVitrine sprints={sprints} edition={edition} contenu={contenu}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <main className="pb-20 pt-[calc(clamp(6rem,14svh,10rem)+env(safe-area-inset-top,0rem))]">
        <section className="shell mb-8 max-w-3xl space-y-4">
          <p className="font-mono text-small uppercase tracking-[0.16em] text-accent">
            Équipe pédagogique · Côte d&apos;Ivoire
          </p>
          <h1 className="text-display font-bold leading-tight text-fg">
            Des mentors développeurs pour encadrer chaque projet
          </h1>
          <p className="text-body leading-relaxed text-fg/75">
            Nos ateliers à Yamoussoukro sont animés par des praticiens qui
            conçoivent et déploient des applications en production. L&apos;objectif :
            vous transmettre les bons réflexes d&apos;architecture et de relecture
            face à l&apos;intelligence artificielle.
          </p>
          <div className="pt-2">
            <Link
              href="/programme"
              className="inline-block rounded-pill border border-accent/50 bg-accent/15 px-5 py-2.5 font-mono text-small font-semibold text-accent transition-colors hover:bg-accent/25"
            >
              Voir le programme de la formation
            </Link>
          </div>
        </section>

        <Formateurs formateurs={contenu.trainers} />
      </main>
    </EnveloppeVitrine>
  );
}
