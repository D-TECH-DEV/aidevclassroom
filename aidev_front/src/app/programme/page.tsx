import type { Metadata } from "next";
import Link from "next/link";
import { EnveloppeVitrine } from "@/components/layout/EnveloppeVitrine";
import { Parcours } from "@/components/sections/Parcours";
import { BoutonReserver } from "@/components/inscription/BoutonReserver";
import { recupereContenuSite } from "@/lib/contenu";
import { A_DETERMINER, recupereSprints } from "@/lib/edition";
import { normaliseMetaDescription, recupereSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const sprints = await recupereSprints();
  const actives = sprints.filter((s) => s.statut === "ACTIVE");
  const principales = actives.length > 0 ? actives : sprints;
  const noms = principales.map((s) => s.nom).join(" · ");
  const ville =
    principales[0]?.ville && principales[0].ville !== A_DETERMINER
      ? principales[0].ville
      : "Yamoussoukro";

  return {
    title: noms
      ? `Programme : ${noms} (${ville})`
      : `Programme des formations — ${ville}`,
    description: normaliseMetaDescription(principales[0]?.description, ville),
    alternates: { canonical: "/programme" },
  };
}

export default async function PageProgramme() {
  const [sprints, contenu] = await Promise.all([
    recupereSprints(),
    recupereContenuSite(),
  ]);
  const actives = sprints.filter((s) => s.statut === "ACTIVE");
  const formationsAffichees = actives.length > 0 ? actives : sprints;
  const edition = formationsAffichees[0] ?? null;
  const devise = contenu.currencyLabel || "FCFA";
  const baseUrl = recupereSiteUrl();

  const villePrincipale =
    edition?.ville && edition.ville !== A_DETERMINER
      ? edition.ville
      : "Yamoussoukro";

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
            name: "Programme",
            item: `${baseUrl}/programme`,
          },
        ],
      },
      ...formationsAffichees.map((sp) => ({
        "@type": "Course",
        name: `${sp.nom} — AIDevClassroom`,
        description:
          sp.description ??
          `Formation pratique en présentiel à ${sp.ville !== A_DETERMINER ? sp.ville : villePrincipale}.`,
        provider: {
          "@type": "EducationalOrganization",
          name: "AIDevClassroom",
          url: baseUrl,
        },
        offers: sp.offres.map((o) => ({
          "@type": "Offer",
          name: o.label,
          price: o.prixFCFA,
          priceCurrency: contenu.currencyCode || "XOF",
        })),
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
        <section className="shell space-y-8">
          <div className="max-w-3xl space-y-4">
            <p className="font-mono text-small uppercase tracking-[0.16em] text-accent">
              Programme · {villePrincipale} (Côte d&apos;Ivoire)
            </p>
            <h1 className="text-display font-bold leading-tight text-fg">
              {formationsAffichees.length === 1 && edition
                ? edition.nom
                : formationsAffichees.length > 1
                  ? `Programmes des ${formationsAffichees.length} formations en cours`
                  : "Programme des formations AIDevClassroom"}
            </h1>
            <p className="text-body leading-relaxed text-fg/75">
              {formationsAffichees.length === 1 && edition?.description
                ? edition.description
                : formationsAffichees.length > 0
                  ? `Consultez le détail, les modules pratiques, les dates et les tarifs des sessions actuellement ouvertes à ${villePrincipale}.`
                  : "Aucune session n'est ouverte pour le moment. Consultez nos prochaines dates ou rejoignez le blog technique."}
            </p>
          </div>

          <div className="space-y-6">
            {formationsAffichees.map((sp) => (
              <article
                key={sp.id}
                className="space-y-5 rounded-card border border-fg/15 bg-surface p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-fg/10 pb-4">
                  <div className="space-y-1.5">
                    <div className="font-mono text-[0.74rem] uppercase tracking-[0.12em] text-accent">
                      {sp.statut === "ACTIVE"
                        ? "Session ouverte"
                        : "Prochainement"}
                      {sp.format && sp.format !== A_DETERMINER
                        ? ` · ${sp.format}`
                        : ""}
                      {sp.niveau && sp.niveau !== A_DETERMINER
                        ? ` · ${sp.niveau}`
                        : ""}
                    </div>
                    <h2 className="text-2xl font-semibold text-fg">
                      {sp.nom}
                    </h2>
                    {sp.description ? (
                      <p className="max-w-3xl text-small leading-relaxed text-fg/75">
                        {sp.description}
                      </p>
                    ) : null}
                  </div>
                  <BoutonReserver />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <div className="font-mono text-[0.75rem] uppercase tracking-[0.12em] text-fg/55">
                      Période
                    </div>
                    <div className="mt-1 text-small font-medium text-fg">
                      {sp.dateDebut
                        ? new Date(sp.dateDebut).toLocaleDateString("fr-FR", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })
                        : "Date à confirmer"}
                    </div>
                    {sp.dateFin ? (
                      <div className="mt-0.5 text-[0.78rem] text-fg/60">
                        Fin :{" "}
                        {new Date(sp.dateFin).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </div>
                    ) : null}
                  </div>

                  <div>
                    <div className="font-mono text-[0.75rem] uppercase tracking-[0.12em] text-fg/55">
                      Lieu
                    </div>
                    <div className="mt-1 text-small font-medium text-fg">
                      {sp.ville !== A_DETERMINER ? sp.ville : "Yamoussoukro"}
                    </div>
                    <div className="mt-0.5 text-[0.78rem] text-fg/60">
                      {sp.lieu !== A_DETERMINER
                        ? sp.lieu
                        : "Lieu à confirmer"}
                    </div>
                  </div>

                  <div>
                    <div className="font-mono text-[0.75rem] uppercase tracking-[0.12em] text-fg/55">
                      Tarifs ({devise})
                    </div>
                    <div className="mt-1 space-y-1 text-small text-fg/85">
                      {sp.offres.map((o) => (
                        <div key={o.code} className="font-mono">
                          {o.label} : {o.prixFCFA.toLocaleString("fr-FR")}{" "}
                          {devise}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {sp.modules.length > 0 ? (
                  <div className="border-t border-fg/10 pt-4">
                    <h3 className="font-mono text-[0.78rem] uppercase tracking-[0.12em] text-fg/60">
                      Modules de cette formation
                    </h3>
                    <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                      {sp.modules.map((mod, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-3 rounded-field border border-fg/10 bg-bg/60 p-3 text-small text-fg/85"
                        >
                          <span className="font-mono text-accent">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span>{mod}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </article>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/blog"
              className="rounded-pill border border-fg/20 px-6 py-3 font-mono text-small text-fg/80 transition-colors hover:border-fg/40 hover:text-fg"
            >
              Lire nos guides techniques
            </Link>
          </div>
        </section>

        <div className="mt-12">
          <Parcours sprints={sprints} devise={devise} />
        </div>
      </main>
    </EnveloppeVitrine>
  );
}
