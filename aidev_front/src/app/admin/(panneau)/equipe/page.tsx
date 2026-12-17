import { redirect } from "next/navigation";
import {
  deviseSite,
  exigeSession,
  listeUtilisateurs,
  moiSession,
  sessionPerdue,
  sprints,
  traduitAdmin,
} from "@/lib/admin/api";
import { Alerte, EnTetePage } from "@/components/admin/Briques";
import { GestionEquipeClient } from "@/components/admin/GestionEquipeClient";

export default async function PageEquipe({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await exigeSession();
  const moi = await moiSession().catch(() => null);
  if (moi?.role === "AGENT") redirect("/admin/guichet");

  const params = await searchParams;
  const brutConfig = Array.isArray(params.config)
    ? params.config[0]
    : params.config;
  const initialConfigId =
    brutConfig && Number.isInteger(Number(brutConfig))
      ? Number(brutConfig)
      : undefined;

  let utilisateurs;
  let listeSprints;
  let deviseInfo;
  try {
    [utilisateurs, listeSprints, deviseInfo] = await Promise.all([
      listeUtilisateurs(),
      sprints({ limit: 100 }),
      deviseSite(),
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
        surtitre="Accès & Permissions"
        titre="Équipe & Agents"
        description="Créez des agents d'encaissement avec accès restreint par formation et suivi de caisse."
      />

      <div className="mt-[clamp(1.25rem,3svh,2rem)]">
        <GestionEquipeClient
          utilisateurs={utilisateurs}
          sprints={listeSprints.items}
          devise={deviseInfo.currencyLabel ?? "FCFA"}
          monId={moi?.id ?? 0}
          initialConfigId={initialConfigId}
        />
      </div>
    </>
  );
}
