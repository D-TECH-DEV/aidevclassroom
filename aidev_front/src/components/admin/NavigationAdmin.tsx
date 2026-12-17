"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  Cancel01Icon,
  CreditCardIcon,
  DashboardSquare01Icon,
  Menu01Icon,
  PaintBoardIcon,
  Rocket01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";

type LienNav = {
  href: string;
  libelle: string;
  exact?: boolean;
  icone: IconSvgElement;
  roles: ("ADMIN" | "AGENT")[];
};

const LIENS: readonly LienNav[] = [
  {
    href: "/admin",
    libelle: "Tableau de bord",
    exact: true,
    icone: DashboardSquare01Icon,
    roles: ["ADMIN"],
  },
  {
    href: "/admin/sprints",
    libelle: "Sprints",
    icone: Rocket01Icon,
    roles: ["ADMIN"],
  },
  {
    href: "/admin/inscriptions",
    libelle: "Inscriptions",
    icone: UserGroupIcon,
    roles: ["ADMIN"],
  },
  {
    href: "/admin/paiements",
    libelle: "Paiements",
    icone: CreditCardIcon,
    roles: ["ADMIN"],
  },
  {
    href: "/admin/contenu",
    libelle: "Contenu",
    icone: PaintBoardIcon,
    roles: ["ADMIN"],
  },
  {
    href: "/admin/equipe",
    libelle: "Équipe",
    icone: UserGroupIcon,
    roles: ["ADMIN"],
  },
  {
    href: "/admin/guichet",
    libelle: "Guichet",
    icone: CreditCardIcon,
    roles: ["AGENT"],
  },
];

function estActif(pathname: string, lien: LienNav): boolean {
  if (lien.exact) return pathname === lien.href;
  return pathname === lien.href || pathname.startsWith(`${lien.href}/`);
}

export function NavigationAdmin({ role = "ADMIN" }: { role?: string }) {
  const pathname = usePathname() || "/admin";
  const [ouvertMobile, setOuvertMobile] = useState(false);
  const roleNormalise = role === "AGENT" ? "AGENT" : "ADMIN";
  const liensVisibles = LIENS.filter((l) => l.roles.includes(roleNormalise));

  return (
    <>
      <nav
        aria-label="Navigation administration"
        className="hidden shrink-0 items-center gap-0.5 rounded-pill
                   border border-fg/10 bg-bg/60 p-1 min-[1360px]:flex"
      >
        {liensVisibles.map((lien) => {
          const actif = estActif(pathname, lien);
          return (
            <Link
              key={lien.href}
              href={lien.href}
              aria-current={actif ? "page" : undefined}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap
                          rounded-pill border px-2.5 py-1.5 font-mono text-[0.76rem]
                          transition-colors outline-none focus-visible:border-fg
                          2xl:px-3 2xl:text-small ${
                            actif
                              ? "border-accent/50 bg-accent/15 font-semibold text-fg"
                              : "border-transparent text-fg/60 hover:bg-fg/5 hover:text-fg/90"
                          }`}
            >
              <HugeiconsIcon
                icon={lien.icone}
                size={14}
                className={actif ? "text-accent" : "text-fg/45"}
              />
              <span>{lien.libelle}</span>
            </Link>
          );
        })}
      </nav>

      <div className="min-[1360px]:hidden">
        <button
          type="button"
          onClick={() => setOuvertMobile((v) => !v)}
          aria-expanded={ouvertMobile}
          aria-label="Menu d'administration"
          className="flex items-center gap-2 rounded-field border border-fg/20
                     bg-bg/60 px-3 py-1.5 font-mono text-small text-fg/80
                     outline-none focus-visible:border-fg"
        >
          <HugeiconsIcon
            icon={ouvertMobile ? Cancel01Icon : Menu01Icon}
            size={16}
          />
          <span>Menu</span>
        </button>

        {ouvertMobile ? (
          <nav
            aria-label="Navigation administration mobile"
            className="absolute inset-x-0 top-full z-40 border-b border-fg/15
                       bg-surface px-4 py-3 shadow-none"
          >
            <div className="mx-auto flex max-w-[90rem] flex-col gap-1.5">
              {liensVisibles.map((lien) => {
                const actif = estActif(pathname, lien);
                return (
                  <Link
                    key={lien.href}
                    href={lien.href}
                    onClick={() => setOuvertMobile(false)}
                    aria-current={actif ? "page" : undefined}
                    className={`flex items-center gap-2.5 rounded-field border
                                px-3.5 py-2.5 font-mono text-small transition-colors ${
                                  actif
                                    ? "border-accent/50 bg-accent/15 font-semibold text-fg"
                                    : "border-transparent text-fg/70 hover:bg-fg/5 hover:text-fg"
                                }`}
                  >
                    <HugeiconsIcon
                      icon={lien.icone}
                      size={16}
                      className={actif ? "text-accent" : "text-fg/45"}
                    />
                    <span>{lien.libelle}</span>
                  </Link>
                );
              })}
            </div>
          </nav>
        ) : null}
      </div>
    </>
  );
}
