import { RepoError, type BillFilters, type DataPlan, type PayReceipt } from "@proximart/shared";
import type { BillsRepo } from "../types";
import { DEMO_NOW, createRng, daysFrom } from "./random";
import { BILL_PURCHASES, buildBillProducts } from "./seed";
import { simulate } from "./utils";

/**
 * Bills and top-ups. `simulate` is a first-class parameter: the UI has to show
 * processing, success, failure-and-refund and "confirming" honestly, so the
 * caller picks which one this purchase is.
 */

const BILL_PRODUCTS = buildBillProducts();

const RECEiptS_KEY = "proximart.pay.receipts.v1";

function readStored(): PayReceipt[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECEiptS_KEY);
    return raw ? (JSON.parse(raw) as PayReceipt[]) : [];
  } catch {
    return [];
  }
}

function writeStored(receipt: PayReceipt): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(RECEiptS_KEY, JSON.stringify([receipt, ...readStored()].slice(0, 40)));
  } catch {
    // ignore
  }
}

const SEED_RECEIPTS: PayReceipt[] = BILL_PURCHASES.slice(0, 4).map((purchase) => ({
  id: purchase.id,
  reference: purchase.reference,
  category: purchase.category === "tv" ? "tv" : purchase.category,
  provider_name: purchase.provider_name,
  product_name: purchase.product_name,
  target: purchase.target,
  target_label:
    purchase.category === "electricity" ? "Meter" : purchase.category === "tv" ? "Smartcard" : "Phone",
  amount_kobo: purchase.amount_kobo,
  fee_kobo: 10_000,
  total_kobo: purchase.amount_kobo + 10_000,
  status: purchase.status === "successful" ? "successful" : "successful",
  token: purchase.category === "electricity" ? "1234 5678 9012 3456 7890" : null,
  units: purchase.category === "electricity" ? "42.6 kWh" : null,
  customer_name: null,
  message: null,
  created_at: purchase.created_at,
  completed_at: purchase.created_at,
  is_demo: true,
}));

function networkPlans(network: string): DataPlan[] {
  const rng = createRng(network.length * 97).next;
  const sizes = ["500MB", "1GB", "2GB", "3GB", "5GB", "10GB"];
  const prices = [15_000, 30_000, 60_000, 90_000, 140_000, 270_000];
  const plans: DataPlan[] = [];
  (["daily", "weekly", "monthly"] as const).forEach((group, groupIndex) => {
    sizes.forEach((size, index) => {
      const factor = group === "daily" ? 0.25 : group === "weekly" ? 0.55 : 1;
      const price = Math.round(((prices[index] ?? 30_000) * factor) / 500) * 500;
      plans.push({
        id: `${network}-${group}-${index}`,
        network: network as DataPlan["network"],
        name: `${size} ${group === "daily" ? "daily" : group === "weekly" ? "weekly" : "30 days"}`,
        data_size: size,
        validity_days: group === "daily" ? 1 : group === "weekly" ? 7 : 30,
        group,
        price_kobo: price,
        best_value: groupIndex === 2 && index === 4,
        is_demo: true,
      });
    });
  });
  // Deterministic ordering, cheapest first inside each group.
  return plans.sort((a, b) => Number(rng() > 0.5) - 0.5 || a.price_kobo - b.price_kobo);
}

export const mockBillsRepo: BillsRepo = {
  list: (filters: BillFilters) =>
    simulate(() =>
      BILL_PRODUCTS.filter((product) => {
        if (filters.category && product.category !== filters.category) return false;
        if (filters.provider && product.provider !== filters.provider) return false;
        return true;
      }),
    ),

  get: (id) => simulate(() => BILL_PRODUCTS.find((product) => product.id === id) ?? null),

  listPlans: (network) => simulate(() => networkPlans(network)),

  receipts: () =>
    simulate(() =>
      [...readStored(), ...SEED_RECEIPTS].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    ),

  receipt: (id) =>
    simulate(() => [...readStored(), ...SEED_RECEIPTS].find((receipt) => receipt.id === id) ?? null),

  verifyMeter: ({ disco, meter }) =>
    simulate(() => {
      if (meter.replace(/\D/g, "").length < 10) {
        throw new RepoError(
          "not_found",
          "That meter number is too short. Check the digits on the meter itself.",
          false,
        );
      }
      const rng = createRng(Number(meter.replace(/\D/g, "").slice(-4)) || 17).next;
      const names = ["ADAEZE OKON", "BASSEY EFFIONG", "MFON UDO", "GRACE ITA", "EMMANUEL ETIM"];
      return {
        customer_name: names[Math.floor(rng() * names.length)] ?? names[0]!,
        address: `${Math.floor(10 + rng() * 80)} ${disco === "phcn" ? "Marian Road" : "Oron Road"}, Calabar`,
        meter_type: "prepaid" as const,
        tariff: "Residential R2",
        last_reading: `${Math.floor(1_000 + rng() * 9_000)} units`,
      };
    }),

  verifyCable: ({ provider, smartcard }) =>
    simulate(() => {
      if (smartcard.replace(/\D/g, "").length < 8) {
        throw new RepoError("not_found", "That smartcard number is not eight digits yet.", false);
      }
      const names = ["OKON BASSEY", "ADA BASSEY", "ITAM EFA", "NKEM UDO"];
      const index = Number(smartcard.replace(/\D/g, "").slice(-2)) % names.length;
      return {
        customer_name: names[index] ?? names[0]!,
        provider_name:
          provider === "dstv" ? "DStv" : provider === "gotv" ? "GOtv" : "StarTimes",
        current_bouquet: provider === "dstv" ? "Compact" : provider === "gotv" ? "Jinja" : "Nova",
        due_date: daysFrom(DEMO_NOW, 12),
      };
    }),

  beneficiaries: () =>
    simulate(() => [
      {
        id: "ben-1",
        label: "My MTN",
        target: "08031234567",
        provider: "mtn" as const,
        category: "airtime" as const,
        last_used_at: daysFrom(DEMO_NOW, -2),
        is_demo: true as const,
      },
      {
        id: "ben-2",
        label: "Mum — airtime",
        target: "08087654321",
        provider: "glo" as const,
        category: "airtime" as const,
        last_used_at: daysFrom(DEMO_NOW, -9),
        is_demo: true as const,
      },
      {
        id: "ben-3",
        label: "House meter",
        target: "45012345678",
        provider: "phcn" as const,
        category: "electricity" as const,
        last_used_at: daysFrom(DEMO_NOW, -21),
        is_demo: true as const,
      },
    ]),

  schedules: () =>
    simulate(() => [
      {
        id: "sched-1",
        kind: "top_up" as const,
        label: "My data every month",
        target: "08031234567",
        amount_kobo: 2_000_00,
        cadence: "monthly" as const,
        next_run_at: daysFrom(DEMO_NOW, 6),
        active: true,
        is_demo: true as const,
      },
      {
        id: "sched-2",
        kind: "electricity_reminder" as const,
        label: "Check house meter",
        target: "45012345678",
        amount_kobo: null,
        cadence: "monthly" as const,
        next_run_at: daysFrom(DEMO_NOW, 14),
        active: true,
        is_demo: true as const,
      },
    ]),

  purchase: (input) =>
    simulate(
      () => {
        const outcome = input.simulate ?? "success";
        const status =
          outcome === "pending" ? "pending_confirmation" : outcome === "failure" ? "failed" : "successful";
        const rng = createRng(input.target.length + input.amountKobo).next;
        const receipt: PayReceipt = {
          id: `receipt-${Date.now().toString(36)}`,
          reference: `PM${Math.floor(100000000 + rng() * 899999999)}`,
          category: input.category,
          provider_name: input.provider,
          product_name: input.productName,
          target: input.target,
          target_label: input.targetLabel,
          amount_kobo: input.amountKobo,
          fee_kobo: input.feeKobo,
          total_kobo: input.amountKobo + input.feeKobo,
          status,
          token:
            input.category === "electricity" && status === "successful"
              ? Array.from({ length: 5 }, () => Math.floor(1000 + rng() * 8999)).join(" ")
              : null,
          units:
            input.category === "electricity" && status === "successful"
              ? `${(input.amountKobo / 100_000).toFixed(1)} kWh`
              : null,
          customer_name: input.customerName ?? null,
          message:
            status === "failed"
              ? "Your bank declined the test payment. Nothing left your account."
              : status === "pending_confirmation"
                ? "We are confirming your purchase with the provider."
                : null,
          created_at: new Date().toISOString(),
          completed_at: status === "successful" ? new Date().toISOString() : null,
          is_demo: true,
        };
        writeStored(receipt);
        return receipt;
      },
      { latency: 900 },
    ),
};
