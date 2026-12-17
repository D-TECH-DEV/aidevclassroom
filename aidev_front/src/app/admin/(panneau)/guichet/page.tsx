import { redirect } from "next/navigation";
import {
  encaissementsGuichet,
  exigeSession,
  moiSession,
  sessionPerdue,
  sprintsGuichet,
  traduitAdmin,
} from "@/lib/admin/api";
import { Alerte, EnTetePage } from "@/components/admin/Briques";
import { GuichetAgentClient } from "@/components/admin/GuichetAgentClient";
import { api } from "@/lib/api";

export default async function PageGuichetAgent() {
  await exigeSession();

  let moi;
  let sprints;
  let encaissements;
  let deviseInfo;
  try {
    [moi, sprints, encaissements, deviseInfo] = await Promise.all([
      moiSession(),
      sprintsGuichet(),
      encaissementsGuichet({ limit: 30 }),
      api<{ currencyLabel?: string }>("/site-content", { cache: "no-store" }),
    ]);
  } catch (cause) {
    if (sessionPerdue(cause)) redirect("/admin/connexion?expiree=1");
    return (
      <div className="mt-6">
        <Alerte>{traduitAdmin(cause)}</Alerte>
      </div>
    );
  }

  return (
    <>
      <EnTetePage
        surtitre="Guichet d'encaissement"
        titre={`Bonjour, ${moi.name}`}
        description="Enregistrez les adhérents et leurs encaissements pour les formations autorisées."
      />

      <div className="mt-[clamp(1.25rem,3svh,2rem)]">
        <GuichetAgentClient
          moi={moi}
          sprints={sprints}
          encaissementsInitiaux={encaissements.items}
          resumeInitial={encaissements.summary}
          devise={deviseInfo.currencyLabel ?? "FCFA"}
        />
      </div>
    </>
  );
}
