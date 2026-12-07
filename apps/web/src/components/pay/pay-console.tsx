"use client";

import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  Input,
  SegmentedControl,
  Select,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  cn,
  toast,
} from "@proximart/ui";
import {
  Check,
  Copy,
  Loader2,
  Share2,
  Smartphone,
  Tv,
  Wifi,
  XCircle,
  Zap,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  BILL_NETWORK_LABELS,
  NETWORK_PREFIXES,
  detectNetwork,
  type BillNetwork,
  type PayReceipt,
} from "@proximart/shared";
import {
  useBeneficiaries,
  useDataPlans,
  usePayReceipts,
  usePurchase,
  useVerifyCable,
  useVerifyMeter,
} from "@/features/pay/queries";
import { formatKobo } from "@/components/detail/price-lines";
import { useShare } from "@/lib/use-share";
import { useOnlineStatus } from "@proximart/ui";

type Category = "airtime" | "data" | "electricity" | "tv";

const CATEGORIES: { value: Category; label: string; icon: React.ReactNode; hint: string }[] = [
  { value: "airtime", label: "Airtime", icon: <Smartphone aria-hidden="true" className="size-4" />, hint: "Any network" },
  { value: "data", label: "Data", icon: <Wifi aria-hidden="true" className="size-4" />, hint: "Daily to monthly" },
  { value: "electricity", label: "Electricity", icon: <Zap aria-hidden="true" className="size-4" />, hint: "Prepaid tokens" },
  { value: "tv", label: "Cable TV", icon: <Tv aria-hidden="true" className="size-4" />, hint: "DStv, GOtv, StarTimes" },
];

const QUICK_AMOUNTS = [100, 200, 500, 1_000, 2_000];
const DISCO = "phcn";
const CONVENIENCE_FEE_KOBO = 10_000;

const NETWORKS: BillNetwork[] = ["mtn", "airtel", "glo", "9mobile"];

/**
 * Proximart Pay.
 *
 * The flow is the one people already know: pick what to buy, who for, how much,
 * check the total, pay. Three honesty rules run through it: the network is
 * detected but always overridable, the fee is a separate line, and an unconfirmed
 * provider response says "confirming" rather than claiming success.
 */
export function PayConsole() {
  const online = useOnlineStatus();
  const [tab, setTab] = useState<"buy" | "history" | "people">("buy");
  // The home hero links here with ?category= and ?network=; anything else is ignored.
  const search = useSearchParams();
  const [category, setCategory] = useState<Category>(
    () => CATEGORIES.find((entry) => entry.value === search.get("category"))?.value ?? "airtime",
  );
  const [network, setNetwork] = useState<BillNetwork>(
    () => NETWORKS.find((entry) => entry === search.get("network")) ?? "mtn",
  );
  const [phone, setPhone] = useState("");
  const [amountNaira, setAmountNaira] = useState("500");
  const [planId, setPlanId] = useState<string | null>(null);
  const [meter, setMeter] = useState("");
  const [meterType, setMeterType] = useState<"prepaid" | "postpaid">("prepaid");
  const [smartcard, setSmartcard] = useState("");
  const [provider, setProvider] = useState("dstv");
  const [verified, setVerified] = useState<{ name: string; extra: string } | null>(null);
  const [outcome, setOutcome] = useState<"success" | "failure" | "pending">("success");
  const [receipt, setReceipt] = useState<PayReceipt | null>(null);

  const plans = useDataPlans(category === "data" ? network : "");
  const receipts = usePayReceipts();
  const beneficiaries = useBeneficiaries();
  const verifyMeter = useVerifyMeter();
  const verifyCable = useVerifyCable();
  const purchase = usePurchase();
  const share = useShare();

  const plan = (plans.data ?? []).find((entry) => entry.id === planId) ?? null;
  const amountKobo = plan ? plan.price_kobo : Math.max(0, Math.round(Number(amountNaira) * 100));
  const feeKobo = category === "airtime" || category === "data" ? 0 : CONVENIENCE_FEE_KOBO;
  const totalKobo = amountKobo + feeKobo;

  const detected = useMemo(() => {
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 4) return null;
    return detectNetwork(digits) ?? null;
  }, [phone]);

  const target = category === "electricity" ? meter : category === "tv" ? smartcard : phone;
  const targetReady = target.replace(/\D/g, "").length >= (category === "airtime" || category === "data" ? 10 : 8);
  const canPay = targetReady && amountKobo > 0 && (category !== "electricity" && category !== "tv" ? true : Boolean(verified));

  const verify = async () => {
    try {
      if (category === "electricity") {
        const result = await verifyMeter.mutateAsync({ disco: DISCO, meter, type: meterType });
        setVerified({ name: result.customer_name, extra: result.address });
      } else {
        const result = await verifyCable.mutateAsync({ provider, smartcard });
        setVerified({
          name: result.customer_name,
          extra: `${result.provider_name} · ${result.current_bouquet ?? "no bouquet"} `,
        });
      }
    } catch {
      setVerified(null);
      toast.error("We could not verify that number", {
        description: "Check the digits on the meter or smartcard. Nothing was charged.",
      });
    }
  };

  const pay = async () => {
    setReceipt(null);
    try {
      const result = await purchase.mutateAsync({
        category,
        provider: category === "electricity" ? DISCO : category === "tv" ? provider : network,
        productName: plan ? plan.name : `${BILL_NETWORK_LABELS[network]} ${category}`,
        target,
        targetLabel: category === "electricity" ? "Meter" : category === "tv" ? "Smartcard" : "Phone",
        amountKobo,
        feeKobo,
        customerName: verified?.name ?? null,
        simulate: outcome,
      });
      setReceipt(result);
      if (result.status === "successful") toast.success("Done", { description: "Receipt saved to History." });
      if (result.status === "pending_confirmation")
        toast.info("We are confirming your purchase", { description: "Do not pay again. This usually takes a minute." });
      if (result.status === "failed") toast.error("Payment failed", { description: "Nothing left your account." });
    } catch {
      toast.error("We could not start the payment", { description: "Nothing was charged. Try again." });
    }
  };

  if (!online) {
    return (
      <Card className="flex flex-col gap-2 border-warning/40 bg-warning-soft p-4">
        <p className="text-body font-semibold text-ink">You are offline</p>
        <p className="text-body-sm text-ink">
          Top-ups need a connection, and we will not queue money movements to send later. Reconnect and
          try again — nothing has been charged.
        </p>
      </Card>
    );
  }

  return (
    <Tabs value={tab} onValueChange={(value) => setTab(value as typeof tab)}>
      <TabsList aria-label="Pay sections">
        <TabsTrigger value="buy">Buy</TabsTrigger>
        <TabsTrigger value="history" count={receipts.data?.length ?? 0}>
          History
        </TabsTrigger>
        <TabsTrigger value="people" count={beneficiaries.data?.length ?? 0}>
          Beneficiaries
        </TabsTrigger>
      </TabsList>

      <TabsContent value="buy" className="flex flex-col gap-4 pt-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CATEGORIES.map((entry) => (
            <button
              key={entry.value}
              type="button"
              onClick={() => {
                setCategory(entry.value);
                setVerified(null);
                setReceipt(null);
                setPlanId(null);
              }}
              aria-pressed={category === entry.value}
              className={cn(
                "flex flex-col items-start gap-1 rounded-lg border p-3 text-left",
                category === entry.value
                  ? "border-brand bg-teal-50 text-brand"
                  : "border-line bg-surface text-ink hover:bg-surface-muted",
              )}
            >
              <span className="flex size-8 items-center justify-center rounded-full bg-surface-muted">
                {entry.icon}
              </span>
              <span className="text-body font-semibold">{entry.label}</span>
              <span className="text-caption text-ink-muted">{entry.hint}</span>
            </button>
          ))}
        </div>

        {category === "airtime" || category === "data" ? (
          <Card className="flex flex-col gap-3 p-4">
            <Select
              label="Network"
              options={NETWORKS.map((entry) => ({ value: entry, label: BILL_NETWORK_LABELS[entry] }))}
              value={network}
              onValueChange={(value) => setNetwork(value as BillNetwork)}
            />
            <Input
              label="Phone number"
              inputMode="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              hint={
                detected && detected !== network
                  ? `That looks like ${BILL_NETWORK_LABELS[detected]}. You can switch above.`
                  : `Prefixes ${NETWORK_PREFIXES.filter((entry) => entry.network === network)
                      .slice(0, 3)
                      .map((entry) => entry.prefix)
                      .join(", ")}…`
              }
              placeholder="0803 123 4567"
            />
            {category === "airtime" ? (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_AMOUNTS.map((amount) => (
                    <Chip
                      key={amount}
                      selected={Number(amountNaira) === amount}
                      onClick={() => setAmountNaira(String(amount))}
                    >
                      ₦{amount.toLocaleString("en-NG")}
                    </Chip>
                  ))}
                </div>
                <Input
                  label="Amount"
                  type="number"
                  inputMode="numeric"
                  min={50}
                  value={amountNaira}
                  onChange={(event) => setAmountNaira(event.target.value)}
                  leadingIcon={<span className="text-body-sm">₦</span>}
                />
              </>
            ) : plans.isPending ? (
              <Skeleton className="h-32 w-full rounded-md" />
            ) : plans.isError ? (
              <ErrorState
                size="sm"
                title="Plans did not load"
                onRetry={() => void plans.refetch()}
                isRetrying={plans.isFetching}
              />
            ) : (
              <div className="flex flex-col gap-2">
                {(["daily", "weekly", "monthly"] as const).map((group) => {
                  const rows = (plans.data ?? []).filter((entry) => entry.group === group);
                  if (rows.length === 0) return null;
                  return (
                    <div key={group} className="flex flex-col gap-1.5">
                      <p className="text-caption font-medium tracking-wide text-ink-muted uppercase">
                        {group}
                      </p>
                      <div className="grid gap-1.5 sm:grid-cols-2">
                        {rows.map((entry) => (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => setPlanId(entry.id)}
                            aria-pressed={planId === entry.id}
                            className={cn(
                              "flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-left",
                              planId === entry.id
                                ? "border-brand bg-teal-50"
                                : "border-line bg-surface hover:bg-surface-muted",
                            )}
                          >
                            <span>
                              <span className="block text-body-sm font-semibold text-ink">
                                {entry.data_size} · {entry.validity_days}d
                              </span>
                              <span className="block text-caption text-ink-muted">{entry.name}</span>
                            </span>
                            <span className="flex items-center gap-1">
                              {entry.best_value ? (
                                <Badge tone="lime" size="sm">
                                  Best value
                                </Badge>
                              ) : null}
                              <span className="text-body-sm font-semibold tabular-nums text-ink">
                                {formatKobo(entry.price_kobo)}
                              </span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        ) : null}

        {category === "electricity" ? (
          <Card className="flex flex-col gap-3 p-4">
            <div className="flex flex-wrap gap-1.5">
              {[
                { value: "prepaid", label: "Prepaid" },
                { value: "postpaid", label: "Postpaid" },
              ].map((option) => (
                <Chip
                  key={option.value}
                  selected={meterType === option.value}
                  onClick={() => setMeterType(option.value as "prepaid" | "postpaid")}
                >
                  {option.label}
                </Chip>
              ))}
            </div>
            <Input
              label="Meter number"
              inputMode="numeric"
              value={meter}
              onChange={(event) => {
                setMeter(event.target.value);
                setVerified(null);
              }}
              hint="PHED serves Calabar and Uyo. Other discos arrive with the live backend."
              placeholder="45012345678"
            />
            <Button variant="outline" size="sm" onClick={() => void verify()} isLoading={verifyMeter.isPending} disabled={meter.length < 10}>
              Verify meter
            </Button>
            {verified ? (
              <div className="rounded-md bg-surface-muted p-3">
                <p className="text-caption text-ink-muted">Meter belongs to</p>
                <p className="text-body font-semibold text-ink">{verified.name}</p>
                <p className="text-caption text-ink-muted">{verified.extra}</p>
              </div>
            ) : null}
            <Input
              label="Amount"
              type="number"
              inputMode="numeric"
              min={500}
              value={amountNaira}
              onChange={(event) => setAmountNaira(event.target.value)}
              leadingIcon={<span className="text-body-sm">₦</span>}
            />
          </Card>
        ) : null}

        {category === "tv" ? (
          <Card className="flex flex-col gap-3 p-4">
            <Select
              label="Provider"
              options={[
                { value: "dstv", label: "DStv" },
                { value: "gotv", label: "GOtv" },
                { value: "startimes", label: "StarTimes" },
              ]}
              value={provider}
              onValueChange={setProvider}
            />
            <Input
              label="Smartcard number"
              inputMode="numeric"
              value={smartcard}
              onChange={(event) => {
                setSmartcard(event.target.value);
                setVerified(null);
              }}
              placeholder="7012345678"
            />
            <Button variant="outline" size="sm" onClick={() => void verify()} isLoading={verifyCable.isPending} disabled={smartcard.length < 8}>
              Verify smartcard
            </Button>
            {verified ? (
              <div className="rounded-md bg-surface-muted p-3">
                <p className="text-caption text-ink-muted">Smartcard belongs to</p>
                <p className="text-body font-semibold text-ink">{verified.name}</p>
                <p className="text-caption text-ink-muted">{verified.extra}</p>
              </div>
            ) : null}
            <Input
              label="Amount"
              type="number"
              inputMode="numeric"
              value={amountNaira}
              onChange={(event) => setAmountNaira(event.target.value)}
              leadingIcon={<span className="text-body-sm">₦</span>}
            />
          </Card>
        ) : null}

        <Card className="flex flex-col gap-2 p-4">
          <h2 className="text-body font-semibold text-ink">Review</h2>
          <dl className="flex flex-col gap-1 text-body-sm">
            <div className="flex justify-between">
              <dt className="text-ink-muted">Amount</dt>
              <dd className="tabular-nums text-ink">{formatKobo(amountKobo)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Convenience fee</dt>
              <dd className="tabular-nums text-ink">{formatKobo(feeKobo)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-1 font-semibold">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatKobo(totalKobo)}</dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-2 rounded-md border border-line bg-surface-muted px-3 py-2">
            <span className="text-caption text-ink-muted">Test outcome</span>
            <SegmentedControl
              label="Test outcome"
              size="sm"
              value={outcome}
              options={[
                { value: "success", label: "Success" },
                { value: "failure", label: "Failure" },
                { value: "pending", label: "Confirming" },
              ]}
              onValueChange={(value) => setOutcome(value as typeof outcome)}
            />
          </div>

          <Button onClick={() => void pay()} disabled={!canPay} isLoading={purchase.isPending}>
            Pay {formatKobo(totalKobo)}
          </Button>
          <p className="text-caption text-ink-muted">
            Test payment. No real money moves; the success, failure and confirming states are the real
            ones the backend will produce.
          </p>
        </Card>

        {receipt ? <ReceiptCard receipt={receipt} onShare={() => void share({
          title: `Proximart receipt ${receipt.reference}`,
          text: `${receipt.product_name} · ${formatKobo(receipt.total_kobo)}`,
          url: `/pay`,
        })} /> : null}
      </TabsContent>

      <TabsContent value="history" className="pt-4">
        {receipts.isPending ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : receipts.isError ? (
          <ErrorState
            title="Receipts did not load"
            description="Your purchases are recorded. Retry to see them."
            onRetry={() => void receipts.refetch()}
            isRetrying={receipts.isFetching}
          />
        ) : (receipts.data ?? []).length === 0 ? (
          <EmptyState
            illustration="no-orders"
            title="No purchases yet"
            body="Every top-up gets a receipt you can share, with the token if there is one."
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {(receipts.data ?? []).map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => setReceipt(entry)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg border border-line bg-surface p-3 text-left hover:bg-surface-muted"
                >
                  <span className="min-w-0">
                    <span className="block text-body-sm font-semibold text-ink">
                      {entry.product_name} · {entry.target}
                    </span>
                    <span className="block text-caption text-ink-muted">
                      {new Date(entry.created_at).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      · {entry.reference}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <span className="text-body-sm font-semibold tabular-nums text-ink">
                      {formatKobo(entry.total_kobo)}
                    </span>
                    <Badge
                      tone={
                        entry.status === "successful"
                          ? "success"
                          : entry.status === "failed"
                            ? "danger"
                            : "warning"
                      }
                      size="sm"
                    >
                      {entry.status.replace(/_/g, " ")}
                    </Badge>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </TabsContent>

      <TabsContent value="people" className="pt-4">
        {beneficiaries.isPending ? <Skeleton className="h-24 w-full rounded-lg" /> : null}
        {beneficiaries.data && beneficiaries.data.length === 0 ? (
          <EmptyState
            illustration="no-messages"
            title="No saved people"
            body="Save a number once and top it up in two taps next time."
          />
        ) : null}
        <ul className="flex flex-col gap-2">
          {(beneficiaries.data ?? []).map((person) => (
            <li key={person.id} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface p-3">
              <span className="min-w-0">
                <span className="block text-body-sm font-semibold text-ink">{person.label}</span>
                <span className="block text-caption text-ink-muted">
                  {person.target} · {BILL_NETWORK_LABELS[person.provider] ?? person.provider}
                </span>
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setPhone(person.target);
                  setCategory(person.category === "electricity" ? "electricity" : "airtime");
                  setTab("buy");
                }}
              >
                Use
              </Button>
            </li>
          ))}
        </ul>
      </TabsContent>
    </Tabs>
  );
}

function ReceiptCard({ receipt, onShare }: { receipt: PayReceipt; onShare: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <Card className="flex flex-col gap-3 border-brand/30 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-caption text-ink-muted">{receipt.reference}</p>
          <p className="text-h3 font-semibold text-ink">{receipt.product_name}</p>
        </div>
        <Badge
          tone={
            receipt.status === "successful"
              ? "success"
              : receipt.status === "failed"
                ? "danger"
                : receipt.status === "refunded"
                  ? "neutral"
                  : "warning"
          }
        >
          {receipt.status.replace(/_/g, " ")}
        </Badge>
      </div>

      {receipt.status === "processing" || receipt.status === "pending_confirmation" ? (
        <p className="flex items-center gap-2 rounded-md bg-warning-soft px-3 py-2 text-body-sm text-warning-ink">
          <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          We are confirming your purchase with the provider.
        </p>
      ) : null}

      {receipt.status === "failed" ? (
        <p className="flex items-center gap-2 rounded-md bg-danger-soft px-3 py-2 text-body-sm text-danger">
          <XCircle aria-hidden="true" className="size-4" />
          {receipt.message ?? "Payment failed. Nothing left your account."}
        </p>
      ) : null}

      {receipt.token ? (
        <div className="rounded-md border border-dashed border-line-strong p-3">
          <p className="text-caption text-ink-muted">Prepaid token</p>
          <p className="font-mono text-h3 tracking-wider text-ink">{receipt.token}</p>
          <p className="text-caption text-ink-muted">{receipt.units}</p>
          <Button
            size="sm"
            variant="ghost"
            className="mt-1"
            onClick={async () => {
              await navigator.clipboard.writeText(receipt.token ?? "");
              setCopied(true);
              toast.success("Token copied");
            }}
          >
            {copied ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
            {copied ? "Copied" : "Copy token"}
          </Button>
        </div>
      ) : null}

      <dl className="flex flex-col gap-1 text-body-sm">
        <div className="flex justify-between">
          <dt className="text-ink-muted">Amount</dt>
          <dd className="tabular-nums">{formatKobo(receipt.amount_kobo)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-ink-muted">Fee</dt>
          <dd className="tabular-nums">{formatKobo(receipt.fee_kobo)}</dd>
        </div>
        <div className="flex justify-between font-semibold">
          <dt>Total</dt>
          <dd className="tabular-nums">{formatKobo(receipt.total_kobo)}</dd>
        </div>
      </dl>

      <Button variant="outline" size="sm" onClick={onShare}>
        <Share2 aria-hidden="true" className="size-4" />
        Share receipt
      </Button>
      <p className="text-caption text-ink-muted">
        {receipt.target_label} {receipt.target}
        {receipt.customer_name ? ` · ${receipt.customer_name}` : ""}
      </p>
    </Card>
  );
}
