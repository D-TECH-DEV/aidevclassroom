import { ModaleInscription } from "@/components/inscription/ModaleInscription";
import { ModaleReprendrePaiement } from "@/components/paiement/ModaleReprendrePaiement";
import { BoutonRetourHaut } from "./BoutonRetourHaut";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";
import type { ContenuSite } from "@/lib/contenu";
import type { Edition } from "@/lib/edition";

export function EnveloppeVitrine({
  sprints,
  edition,
  contenu,
  children,
}: {
  sprints: Edition[];
  edition: Edition | null;
  contenu: ContenuSite;
  children: React.ReactNode;
}) {
  return (
    <ModaleInscription
      editions={sprints.filter((sprint) => sprint.statut === "ACTIVE")}
      whatsappAffiche={contenu.whatsappDisplay}
      whatsappLien={contenu.whatsappHref}
      devise={contenu.currencyLabel}
    >
      <ModaleReprendrePaiement>
        <Navbar
          sprintId={edition?.id ?? null}
          inscrits={edition?.inscrits ?? null}
          quota={edition?.quota ?? null}
        />
        <div id="top" className="flex-1">
          {children}
        </div>
        <Footer contactEmail={contenu.contactEmail} />
        <BoutonRetourHaut />
      </ModaleReprendrePaiement>
    </ModaleInscription>
  );
}
