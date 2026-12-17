import type { Metadata } from "next";
import Link from "next/link";
import { EnveloppeVitrine } from "@/components/layout/EnveloppeVitrine";
import { recupereContenuSite } from "@/lib/contenu";
import { recupereSprints } from "@/lib/edition";
import { recupereSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "À propos d'AIDevClassroom — Formation Web & IA en Côte d'Ivoire",
  description:
    "Découvrez la mission d'AIDevClassroom à Yamoussoukro (Yakro) : former les développeurs en Côte d'Ivoire à utiliser l'IA avec rigueur, sécurité et autonomie.",
  alternates: { canonical: "/a-propos" },
};

export default async function PageAPropos() {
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
            name: "À propos",
            item: `${baseUrl}/a-propos`,
          },
        ],
      },
      {
        "@type": "AboutPage",
        name: "À propos d'AIDevClassroom",
        url: `${baseUrl}/a-propos`,
        mainEntity: {
          "@type": "EducationalOrganization",
          name: "AIDevClassroom",
          url: baseUrl,
          address: {
            "@type": "PostalAddress",
            addressLocality: "Yamoussoukro",
            addressRegion: "Lacs",
            addressCountry: "CI",
          },
        },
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
        <article className="shell max-w-4xl space-y-10">
          <header className="space-y-4">
            <p className="font-mono text-small uppercase tracking-[0.16em] text-accent">
              À propos · AIDevClassroom
            </p>
            <h1 className="text-display font-bold leading-tight text-fg">
              Former une nouvelle génération de développeurs en Côte d&apos;Ivoire
            </h1>
            <p className="text-body leading-relaxed text-fg/75">
              AIDevClassroom est un programme de formation pratique né à
              Yamoussoukro (Yakro) pour répondre à un constat simple :
              l&apos;intelligence artificielle accélère le code, mais seule une
              solide maîtrise de l&apos;ingénierie logicielle permet de livrer des
              produits fiables, sécurisés et durables.
            </p>
          </header>

          <section className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-card border border-fg/15 bg-surface p-6 space-y-3">
              <h2 className="text-lg font-semibold text-fg">
                Notre approche pédagogique
              </h2>
              <p className="text-small leading-relaxed text-fg/75">
                Plutôt que de subir le code généré par l&apos;IA, chaque
                apprenant apprend à poser le cadre technique : architecture,
                règles métier, validation serveur, tests et déploiement sur un
                serveur réel.
              </p>
            </div>
            <div className="rounded-card border border-fg/15 bg-surface p-6 space-y-3">
              <h2 className="text-lg font-semibold text-fg">
                Ancrage local à Yamoussoukro
              </h2>
              <p className="text-small leading-relaxed text-fg/75">
                Les sessions ont lieu en présentiel à Yamoussoukro (Côte
                d&apos;Ivoire), avec des groupes à taille humaine pour garantir un
                accompagnement direct par les mentors sur chaque poste.
              </p>
            </div>
          </section>

          <section className="rounded-card border border-fg/15 bg-surface p-6 space-y-4">
            <h2 className="text-xl font-semibold text-fg">
              Contact et informations pratiques
            </h2>
            <p className="text-small leading-relaxed text-fg/75">
              Vous souhaitez rejoindre la prochaine cohorte, poser une question
              sur les prérequis ou proposer un partenariat à Yamoussoukro ou en
              Côte d&apos;Ivoire ?
            </p>
            <div className="flex flex-wrap gap-4 font-mono text-small">
              {contenu.contactEmail ? (
                <a
                  href={`mailto:${contenu.contactEmail}`}
                  className="rounded-field border border-fg/20 px-4 py-2 text-fg hover:border-accent hover:text-accent"
                >
                  {contenu.contactEmail}
                </a>
              ) : null}
              <a
                href={contenu.whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="rounded-field border border-fg/20 px-4 py-2 text-fg hover:border-accent hover:text-accent"
              >
                WhatsApp : {contenu.whatsappDisplay}
              </a>
            </div>
          </section>

          <div className="flex flex-wrap gap-4">
            <Link
              href="/programme"
              className="rounded-pill bg-accent px-6 py-3 font-mono text-small font-semibold text-bg"
            >
              Découvrir le programme
            </Link>
            <Link
              href="/blog"
              className="rounded-pill border border-fg/20 px-6 py-3 font-mono text-small text-fg/80 hover:border-fg/40 hover:text-fg"
            >
              Consulter le blog technique
            </Link>
          </div>
        </article>
      </main>
    </EnveloppeVitrine>
  );
}
