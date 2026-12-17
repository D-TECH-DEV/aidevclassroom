/**
 * Pied de page.
 *
 * Transcription du design `Landing — ai-dev-sprint.com@2x.png` :
 * la marque à gauche, le domaine et la ville au centre, le copyright à
 * droite. Trois blocs sur une ligne au-dessus de `lg`, empilés et centrés
 * en dessous — c'est le seul endroit de la page où empiler est juste,
 * trois libellés courts n'ont pas de hiérarchie à préserver.
 *
 * L'année est calculée plutôt qu'écrite en dur : un copyright figé se
 * périme tout seul. Le pré-rendu statique fige cette valeur au build,
 * ce qui est exactement ce qu'on veut pour un site redéployé à chaque
 * édition.
 */
import Link from "next/link";
import { LogoMarque } from "./LogoMarque";

export function Footer({ contactEmail }: { contactEmail?: string | null }) {
  return (
    <footer className="relative border-t border-fg/10 py-[clamp(1.5rem,4svh,2.5rem)]">
      <div
        className="shell flex flex-col items-center gap-[clamp(0.75rem,2svh,1rem)]
                   text-center text-small text-fg/50
                   lg:flex-row lg:justify-between lg:text-left"
      >
        <LogoMarque theme="dark" className="h-5 w-auto" />

        <div className="flex flex-col items-center gap-2 text-center lg:items-start lg:text-left">
          <p className="flex flex-wrap items-center justify-center gap-x-2">
            <span>Formation développement web &amp; IA · Yamoussoukro (Yakro), Côte d&apos;Ivoire</span>
            {contactEmail ? (
              <>
                <span aria-hidden="true">·</span>
                <a
                  href={`mailto:${contactEmail}`}
                  className="font-mono text-fg/75 transition-colors hover:text-accent"
                >
                  {contactEmail}
                </a>
              </>
            ) : null}
          </p>
          <nav
            aria-label="Liens de navigation du pied de page"
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono text-[0.76rem] text-fg/65"
          >
            <Link href="/" className="transition-colors hover:text-accent">
              Accueil
            </Link>
            <Link href="/programme" className="transition-colors hover:text-accent">
              Programme
            </Link>
            <Link href="/formateurs" className="transition-colors hover:text-accent">
              Formateurs
            </Link>
            <Link href="/a-propos" className="transition-colors hover:text-accent">
              À propos
            </Link>
            <Link href="/blog" className="transition-colors hover:text-accent">
              Blog
            </Link>
          </nav>
        </div>

        <p>© {new Date().getFullYear()} AIDevClassroom (AI Dev Classroom)</p>
      </div>
    </footer>
  );
}
