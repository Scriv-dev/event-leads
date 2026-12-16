// All-in pricing. The price a parent sees already includes delivery for their postcode and any VAT,
// so nothing is added at checkout (UK DMCC Act 2024 rules on headline prices). No card surcharges.

import type { Product, Settings, Zone } from "./store";

export type Quote =
  | {
      ok: true;
      itemsPence: number; // inflatable plus extras, before any package saving
      extrasPence: number;
      discountPence: number;
      deliveryPence: number;
      totalPence: number;
      vatPence: number;
      depositPence: number;
      balancePence: number;
    }
  | { ok: false; reason: "no_zone" | "below_minimum"; minOrderPence?: number };

/** VAT contained in a VAT-inclusive amount. Product prices and delivery charges are entered as the customer pays them. */
export function vatIncluded(totalPence: number, settings: Pick<Settings, "vat_registered" | "vat_rate_percent">): number {
  if (!settings.vat_registered) return 0;
  const r = settings.vat_rate_percent;
  return Math.round((totalPence * r) / (100 + r));
}

export function depositFor(
  totalPence: number,
  settings: Pick<Settings, "deposit_percent" | "deposit_min_pence">,
): number {
  const pct = Math.round((totalPence * settings.deposit_percent) / 100);
  return Math.min(totalPence, Math.max(pct, settings.deposit_min_pence));
}

/** Extras the customer picked and any package saving. */
export type AddOns = { extras?: { unitPence: number; qty: number }[]; discountPence?: number };

export function quote(
  product: Pick<Product, "price_pence">,
  zone: Pick<Zone, "charge_pence" | "min_order_pence"> | undefined,
  settings: Pick<Settings, "vat_registered" | "vat_rate_percent" | "deposit_percent" | "deposit_min_pence">,
  addOns: AddOns = {},
): Quote {
  if (!zone) return { ok: false, reason: "no_zone" };
  const extrasPence = (addOns.extras ?? []).reduce((sum, e) => sum + e.unitPence * e.qty, 0);
  const itemsPence = product.price_pence + extrasPence;
  const discountPence = Math.min(addOns.discountPence ?? 0, itemsPence);
  if (itemsPence - discountPence < zone.min_order_pence) {
    return { ok: false, reason: "below_minimum", minOrderPence: zone.min_order_pence };
  }
  const deliveryPence = zone.charge_pence;
  const totalPence = itemsPence - discountPence + deliveryPence;
  const depositPence = depositFor(totalPence, settings);
  return {
    ok: true,
    itemsPence,
    extrasPence,
    discountPence,
    deliveryPence,
    totalPence,
    vatPence: vatIncluded(totalPence, settings),
    depositPence,
    balancePence: totalPence - depositPence,
  };
}
