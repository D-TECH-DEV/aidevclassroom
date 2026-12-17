import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

export function checkSprintAmounts(
  priceXof: number,
  minimumPaymentXof: number,
  duoPriceXof?: number | null,
  duoMinimumPaymentXof?: number | null,
): void {
  if (minimumPaymentXof > priceXof) {
    throw new BadRequestException({
      code: 'MINIMUM_EXCEEDS_PRICE',
      message: 'Le minimum de versement ne peut pas depasser le prix.',
    });
  }
  if (duoMinimumPaymentXof != null && duoPriceXof == null) {
    throw new BadRequestException({
      code: 'DUO_MINIMUM_WITHOUT_PRICE',
      message: 'Le minimum duo exige un prix duo.',
    });
  }
  if (
    duoPriceXof != null &&
    duoMinimumPaymentXof != null &&
    duoMinimumPaymentXof > duoPriceXof
  ) {
    throw new BadRequestException({
      code: 'DUO_MINIMUM_EXCEEDS_PRICE',
      message: 'Le minimum duo ne peut pas depasser le prix duo.',
    });
  }
}

export function normalizeOptionalText(value?: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function normalizeModules(
  modules?: string[] | null,
): string[] | null {
  if (!modules) return null;
  const cleaned = modules
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .slice(0, 8);
  return cleaned.length > 0 ? cleaned : null;
}

export interface NormalizedSprintOffer {
  id?: number;
  code: string;
  label: string;
  description: string | null;
  seatsCount: number;
  priceXof: number;
  minimumPaymentXof: number;
  isActive: boolean;
  sortOrder: number;
}

function slugifyOfferCode(raw: string): string {
  const slug = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
  return slug || 'offre';
}

export function normalizeSprintOffers(
  offers: Array<{
    id?: number;
    code?: string;
    label: string;
    description?: string | null;
    seatsCount: number;
    priceXof: number;
    minimumPaymentXof: number;
    isActive?: boolean;
    sortOrder?: number;
  }>,
): NormalizedSprintOffer[] {
  if (!Array.isArray(offers) || offers.length === 0) {
    throw new BadRequestException({
      code: 'OFFERS_REQUIRED',
      message: 'Au moins une offre de formation est requise.',
    });
  }

  const usedCodes = new Set<string>();
  const normalized: NormalizedSprintOffer[] = offers.map((o, idx) => {
    const label = o.label?.trim();
    if (!label) {
      throw new BadRequestException({
        code: 'INVALID_OFFER_LABEL',
        message: "Le nom de chaque offre est requis.",
      });
    }
    if (!Number.isInteger(o.seatsCount) || o.seatsCount < 1) {
      throw new BadRequestException({
        code: 'INVALID_OFFER_SEATS',
        message: `Le nombre de places pour "${label}" doit etre au moins 1.`,
      });
    }
    if (!Number.isInteger(o.priceXof) || o.priceXof < 1) {
      throw new BadRequestException({
        code: 'INVALID_OFFER_PRICE',
        message: `Le prix de "${label}" doit etre positif.`,
      });
    }
    if (
      !Number.isInteger(o.minimumPaymentXof) ||
      o.minimumPaymentXof < 1 ||
      o.minimumPaymentXof > o.priceXof
    ) {
      throw new BadRequestException({
        code: 'MINIMUM_EXCEEDS_PRICE',
        message: `Le versement minimum de "${label}" ne peut pas depasser son prix.`,
      });
    }

    const baseCode = slugifyOfferCode(o.code?.trim() || label);
    let code = baseCode;
    let suffix = 2;
    while (usedCodes.has(code)) {
      code = `${baseCode.slice(0, 45)}-${suffix++}`;
    }
    usedCodes.add(code);

    return {
      ...(o.id ? { id: o.id } : {}),
      code,
      label,
      description: normalizeOptionalText(o.description),
      seatsCount: o.seatsCount,
      priceXof: o.priceXof,
      minimumPaymentXof: o.minimumPaymentXof,
      isActive: o.isActive !== false,
      sortOrder: typeof o.sortOrder === 'number' ? o.sortOrder : idx,
    };
  });

  if (!normalized.some((o) => o.isActive)) {
    throw new BadRequestException({
      code: 'ACTIVE_OFFER_REQUIRED',
      message: 'Au moins une offre active est requise.',
    });
  }

  return normalized.sort((a, b) => a.sortOrder - b.sortOrder);
}

export function buildLegacySprintOffers(params: {
  priceXof: number;
  minimumPaymentXof: number;
  duoPriceXof?: number | null;
  duoMinimumPaymentXof?: number | null;
}): NormalizedSprintOffer[] {
  const list: NormalizedSprintOffer[] = [
    {
      code: 'solo',
      label: 'Solo',
      description: null,
      seatsCount: 1,
      priceXof: params.priceXof,
      minimumPaymentXof: params.minimumPaymentXof,
      isActive: true,
      sortOrder: 0,
    },
  ];
  if (params.duoPriceXof != null) {
    list.push({
      code: 'duo',
      label: 'Duo',
      description: null,
      seatsCount: 2,
      priceXof: params.duoPriceXof,
      minimumPaymentXof: params.duoMinimumPaymentXof ?? params.minimumPaymentXof,
      isActive: true,
      sortOrder: 1,
    });
  }
  return list;
}

export function deriveLegacyAmountsFromOffers(offers: NormalizedSprintOffer[]): {
  priceXof: number;
  minimumPaymentXof: number;
  duoPriceXof: number | null;
  duoMinimumPaymentXof: number | null;
} {
  const active = offers.filter((o) => o.isActive);
  const pool = active.length > 0 ? active : offers;
  const primary =
    pool.find((o) => o.seatsCount === 1) ?? pool[0];
  const duo = pool.find((o) => o.seatsCount === 2 && o !== primary) ?? null;

  return {
    priceXof: primary.priceXof,
    minimumPaymentXof: primary.minimumPaymentXof,
    duoPriceXof: duo ? duo.priceXof : null,
    duoMinimumPaymentXof: duo ? duo.minimumPaymentXof : null,
  };
}

export function buildSprintUpdateData(
  data: Partial<{
    name: string;
    description: string;
    priceXof: number;
    minimumPaymentXof: number;
    duoPriceXof: number | null;
    duoMinimumPaymentXof: number | null;
    startAt: string;
    endAt: string;
    capacity: number | null;
    city: string | null;
    location: string | null;
    format: string | null;
    level: string | null;
    modules: string[] | null;
  }>,
  startAt: Date,
  endAt: Date,
): Prisma.SprintUpdateInput {
  return {
    ...(data.name !== undefined ? { name: data.name.trim() } : {}),
    ...(data.description !== undefined ? { description: data.description } : {}),
    ...(data.priceXof !== undefined ? { priceXof: data.priceXof } : {}),
    ...(data.minimumPaymentXof !== undefined
      ? { minimumPaymentXof: data.minimumPaymentXof }
      : {}),
    ...(data.duoPriceXof !== undefined ? { duoPriceXof: data.duoPriceXof } : {}),
    ...(data.duoMinimumPaymentXof !== undefined
      ? { duoMinimumPaymentXof: data.duoMinimumPaymentXof }
      : {}),
    ...(data.startAt !== undefined ? { startAt } : {}),
    ...(data.endAt !== undefined ? { endAt } : {}),
    ...(data.capacity !== undefined ? { capacity: data.capacity } : {}),
    ...(data.city !== undefined ? { city: normalizeOptionalText(data.city) } : {}),
    ...(data.location !== undefined
      ? { location: normalizeOptionalText(data.location) }
      : {}),
    ...(data.format !== undefined
      ? { format: normalizeOptionalText(data.format) }
      : {}),
    ...(data.level !== undefined
      ? { level: normalizeOptionalText(data.level) }
      : {}),
    ...(data.modules !== undefined
      ? { modules: normalizeModules(data.modules) ?? Prisma.JsonNull }
      : {}),
  };
}
