"use client";

import {
  Badge,
  Button,
  Card,
  Chip,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorState,
  Input,
  Select,
  Skeleton,
  Textarea,
  cn,
  toast,
} from "@proximart/ui";
import { printElementById } from "@/lib/print";
import { QRCodeSVG } from "qrcode.react";
import { Check, Download, Flag, Plus, Printer, ShieldAlert, Trash2 } from "lucide-react";
import { useState } from "react";
import type {
  Invoice,
  InvoiceLine,
  SellerReview,
  WorkspaceRole,
} from "@proximart/shared";
import {
  useChangePayoutAccount,
  useCreateInvoice,
  useEarnings,
  useReplyToReview,
  useReportReview,
  useSellerCustomers,
  useSellerInvoices,
  useSellerReviews,
} from "@/features/workspace/queries";
import { formatKobo } from "@/components/detail/price-lines";
import { formatRelative } from "@/lib/dates";
import { InfoNote, PanelHeader } from "./overview";

/* ----------------------------------------------------------------- reviews */

export function ReviewsPanel({ role }: { role: WorkspaceRole }) {
  const query = useSellerReviews(role);
  const reply = useReplyToReview(role);
  const report = useReportReview(role);
  const [filter, setFilter] = useState<"all" | "unanswered" | "low">("all");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [reporting, setReporting] = useState<SellerReview | null>(null);
  const [reportReason, setReportReason] = useState("");

  if (query.isPending) return <Skeleton className="h-72 w-full rounded-lg" />;
  if (query.isError) return <ErrorState title="Reviews did not load" onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;

  const rows = (query.data ?? []).filter((review) =>
    filter === "all" ? true : filter === "unanswered" ? !review.replied : review.rating <= 2,
  );

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader
        title="Reviews"
        description="One reply per review. Replying is public; reporting is private."
        action={
          <div className="flex gap-1.5">
            {(["all", "unanswered", "low"] as const).map((value) => (
              <Chip key={value} selected={filter === value} onClick={() => setFilter(value)}>
                {value === "all" ? "All" : value === "unanswered" ? "Unanswered" : "1–2 stars"}
              </Chip>
            ))}
          </div>
        }
      />

      {rows.length === 0 ? (
        <p className="rounded-md bg-surface-muted p-4 text-body-sm text-ink-muted">Nothing matches that filter.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((review) => {
            const value = drafts[review.id] ?? "";
            return (
              <li key={review.id}>
                <Card className="flex flex-col gap-2 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-body font-semibold text-ink">{review.customer_name}</p>
                      <p className="text-caption text-ink-muted">
                        {review.subject_label} · {review.job_ref} · {formatRelative(review.created_at)}
                      </p>
                    </div>
                    <Badge tone={review.rating >= 4 ? "success" : review.rating === 3 ? "warning" : "danger"} size="sm">
                      {review.rating} ★
                    </Badge>
                  </div>

                  <p className="text-body-sm text-ink">{review.body}</p>
                  {review.photos.length > 0 ? (
                    <ul className="flex gap-2">
                      {review.photos.map((photo) => (
                        <li key={photo}>
                          <img src={photo} alt="" className="size-16 rounded-md border border-line object-cover" />
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  {review.replied ? (
                    <p className="rounded-md bg-surface-muted p-2 text-body-sm text-ink-muted">
                      <span className="font-semibold text-ink">Your reply: </span>
                      {review.reply}
                    </p>
                  ) : (
                    <>
                      <Textarea
                        label="Your reply"
                        rows={2}
                        maxLength={400}
                        value={value}
                        onChange={(event) => setDrafts((current) => ({ ...current, [review.id]: event.target.value }))}
                        hint={`${value.length} / 400 · one reply, and it is public`}
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          disabled={value.trim().length < 3}
                          isLoading={reply.isPending}
                          onClick={() =>
                            reply.mutate(
                              { id: review.id, reply: value.trim() },
                              { onSuccess: () => toast.success("Reply posted"), onError: () => toast.error("That did not post") },
                            )
                          }
                        >
                          Post reply
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => { setReporting(review); setReportReason(""); }}>
                          <Flag aria-hidden="true" className="size-4" />
                          Report
                        </Button>
                      </div>
                    </>
                  )}

                  {review.replied ? (
                    <Button size="sm" variant="ghost" className="self-start" onClick={() => { setReporting(review); setReportReason(""); }}>
                      <Flag aria-hidden="true" className="size-4" />
                      Report this review
                    </Button>
                  ) : null}

                  {review.reported ? (
                    <p className="flex items-center gap-1 text-caption text-ink-muted">
                      <Check aria-hidden="true" className="size-3.5 text-success" />
                      Reported to Proximart. It stays visible while the team looks at it.
                    </p>
                  ) : null}
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={Boolean(reporting)} onOpenChange={(open) => (open ? null : setReporting(null))}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Report this review</DialogTitle>
            <DialogDescription>
              Reports are for reviews that break the rules — abuse, a review for a job you never did, or someone
              else&apos;s job. A bad rating is not a rule break.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-2">
            {["It is not my customer", "Abusive or hateful", "Contains personal information", "Looks like a competitor"].map((reason) => (
              <Chip key={reason} selected={reportReason === reason} onClick={() => setReportReason(reason)}>
                {reason}
              </Chip>
            ))}
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setReporting(null)}>
              Cancel
            </Button>
            <Button
              disabled={!reportReason}
              isLoading={report.isPending}
              onClick={() => {
                if (!reporting) return;
                report.mutate(reporting.id, {
                  onSuccess: () => {
                    setReporting(null);
                    toast.success("Report sent", { description: "A person reviews it within two working days." });
                  },
                });
              }}
            >
              Send report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ---------------------------------------------------------------- earnings */

export function EarningsPanel({ role }: { role: WorkspaceRole }) {
  const query = useEarnings(role);
  const change = useChangePayoutAccount(role);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ bank: "Guaranty Trust Bank", number: "", name: "", password: "" });

  if (query.isPending) return <Skeleton className="h-72 w-full rounded-lg" />;
  if (query.isError) return <ErrorState title="Earnings did not load" onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;

  const data = query.data;
  if (!data) return null;

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader title="Earnings" description="What is held, what is on its way, and what has already landed." />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Pending confirmation", value: data.pending_kobo, hint: "Released when the customer confirms" },
          { label: "Available", value: data.available_kobo, hint: "Cleared to pay out" },
          { label: "On its way", value: data.processing_kobo, hint: "In transit to your bank" },
          { label: "Paid out so far", value: data.paid_out_kobo, hint: "Since you joined" },
        ].map((tile) => (
          <Card key={tile.label} className="p-4">
            <p className="text-body-sm text-ink-muted">{tile.label}</p>
            <p className="text-h3 font-semibold tabular-nums text-ink">{formatKobo(tile.value)}</p>
            <p className="text-caption text-ink-muted">{tile.hint}</p>
          </Card>
        ))}
      </div>

      <Card className="flex flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-body font-semibold text-ink">Next payout</h2>
          <Badge tone="brand" size="sm">
            {data.payout_frequency}
          </Badge>
        </div>
        <p className="text-body-sm text-ink">
          {new Date(data.next_payout_at).toLocaleString("en-NG", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
        </p>
        <p className="text-caption text-ink-muted">Payouts run automatically. You do not have to request one.</p>
      </Card>

      <Card className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-body font-semibold text-ink">Payout account</h2>
            <p className="text-body-sm text-ink">
              {data.account.bank_name} · ••••{data.account.account_last4} · {data.account.account_name}
            </p>
            <p className="text-caption text-ink-muted">
              {data.account.verified ? "Verified — a test transfer reached this account." : "Not verified yet."}
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            Change account
          </Button>
        </div>
        {data.account.hold_until ? (
          <p className="flex items-start gap-2 rounded-md bg-warning-soft p-2 text-body-sm text-warning-ink">
            <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            A new account was added. Payouts to it start after{" "}
            {new Date(data.account.hold_until).toLocaleString("en-NG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} —
            a 24-hour hold that protects you if someone else changed it.
          </p>
        ) : null}
      </Card>

      <Card className="flex flex-col gap-2 p-4">
        <h2 className="text-body font-semibold text-ink">Payout history</h2>
        <ul className="flex flex-col gap-1.5">
          {data.payouts.map((payout) => (
            <li key={payout.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line px-3 py-2">
              <div>
                <p className="text-body-sm font-semibold tabular-nums text-ink">{formatKobo(payout.amount_kobo)}</p>
                <p className="text-caption text-ink-muted">
                  {payout.reference} · {new Date(payout.arrive_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}
                </p>
                {payout.failure_reason ? <p className="text-caption text-danger">{payout.failure_reason}</p> : null}
              </div>
              <Badge tone={payout.status === "paid" ? "success" : payout.status === "failed" ? "danger" : "warning"} size="sm">
                {payout.status}
              </Badge>
            </li>
          ))}
        </ul>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Change payout account</DialogTitle>
            <DialogDescription>
              Confirm your password first. After a change, payouts pause for 24 hours — that is what protects you
              if someone else gets into this account.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-3">
            <Select
              label="Bank"
              value={form.bank}
              onValueChange={(value) => setForm({ ...form, bank: value })}
              options={[
                { value: "Guaranty Trust Bank", label: "Guaranty Trust Bank" },
                { value: "Access Bank", label: "Access Bank" },
                { value: "Zenith Bank", label: "Zenith Bank" },
                { value: "UBA", label: "UBA" },
                { value: "First Bank", label: "First Bank" },
              ]}
            />
            <Input label="Account number" inputMode="numeric" maxLength={10} value={form.number} onChange={(event) => setForm({ ...form, number: event.target.value })} />
            <Input label="Account name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} hint="Must match the name on your ID." />
            <Input label="Your password" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} hint="Demo password: Proximart123" />
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={form.number.length < 10 || form.name.length < 3 || form.password.length === 0}
              isLoading={change.isPending}
              onClick={() =>
                change.mutate(
                  { bank_name: form.bank, account_number: form.number, account_name: form.name, password: form.password },
                  {
                    onSuccess: () => {
                      setOpen(false);
                      toast.success("Account updated", { description: "Payouts to it resume after the 24-hour hold." });
                    },
                    onError: (error) => toast.error("That did not work", { description: error instanceof Error ? error.message : undefined }),
                  },
                )
              }
            >
              Confirm change
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------- tools */

export function ToolsPanel({ role }: { role: WorkspaceRole }) {
  const customers = useSellerCustomers(role);
  const invoices = useSellerInvoices(role);
  const create = useCreateInvoice(role);
  const [kind, setKind] = useState<Invoice["kind"]>("invoice");
  const [customerId, setCustomerId] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<InvoiceLine[]>([{ id: "l1", description: "Labour", quantity: 1, unit_price_kobo: 0 }]);
  const [preview, setPreview] = useState<Invoice | null>(null);

  const customer = (customers.data ?? []).find((row) => row.id === customerId);
  const subtotal = lines.reduce((sum, line) => sum + line.quantity * line.unit_price_kobo, 0);

  const publicPath = role === "vendor" ? "/s/zainab-fabrics" : "/p/emeka-nwosu";

  return (
    <div className="flex flex-col gap-4">
      <PanelHeader title="Tools" description="Invoices, receipts, customers and a poster for the shop door." />

      <Card className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-body font-semibold text-ink">Invoice and receipt</h2>
          <div className="flex gap-1.5">
            <Chip selected={kind === "invoice"} onClick={() => setKind("invoice")}>
              Invoice
            </Chip>
            <Chip selected={kind === "receipt"} onClick={() => setKind("receipt")}>
              Receipt
            </Chip>
          </div>
        </div>

        <Select
          label="Customer"
          value={customerId}
          onValueChange={(value) => setCustomerId(value)}
          options={(customers.data ?? []).map((row) => ({ value: row.id, label: `${row.name} · ${row.phone}` }))}
        />

        {lines.map((line, index) => (
          <div key={line.id} className="flex items-end gap-2">
            <Input
              aria-label="Description"
              value={line.description}
              className="flex-1"
              onChange={(event) => setLines((rows) => rows.map((row, i) => (i === index ? { ...row, description: event.target.value } : row)))}
            />
            <Input
              aria-label="Quantity"
              type="number"
              min={1}
              value={String(line.quantity)}
              className="w-16"
              onChange={(event) => setLines((rows) => rows.map((row, i) => (i === index ? { ...row, quantity: Math.max(1, Number(event.target.value)) } : row)))}
            />
            <Input
              aria-label="Unit price in naira"
              type="number"
              min={0}
              value={String(line.unit_price_kobo / 100)}
              className="w-28"
              onChange={(event) => setLines((rows) => rows.map((row, i) => (i === index ? { ...row, unit_price_kobo: Math.round(Number(event.target.value) * 100) } : row)))}
            />
            <button
              type="button"
              aria-label="Remove line"
              onClick={() => setLines((rows) => rows.filter((_, i) => i !== index))}
              className="flex size-11 items-center justify-center rounded-sm text-danger hover:bg-danger/10"
            >
              <Trash2 aria-hidden="true" className="size-4" />
            </button>
          </div>
        ))}
        <Button size="sm" variant="ghost" onClick={() => setLines((rows) => [...rows, { id: `l${rows.length + 1}`, description: "", quantity: 1, unit_price_kobo: 0 }])}>
          <Plus aria-hidden="true" className="size-4" />
          Add line
        </Button>
        <Textarea label="Notes" rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} />
        <p className="text-body-sm font-semibold tabular-nums text-ink">Total {formatKobo(subtotal)}</p>
        <Button
          size="sm"
          disabled={!customer || subtotal <= 0}
          isLoading={create.isPending}
          onClick={() =>
            create.mutate(
              {
                kind,
                status: kind === "receipt" ? "paid" : "sent",
                customer_id: customer?.id ?? null,
                customer_name: customer?.name ?? "",
                customer_phone: customer?.phone ?? "",
                job_ref: "Manual",
                due_at: kind === "invoice" ? new Date(Date.now() + 7 * 86_400_000).toISOString() : null,
                lines,
                tax_percent: 0,
                notes,
                paid_via: kind === "receipt" ? "cash" : null,
              },
              {
                onSuccess: (invoice) => {
                  setPreview(invoice);
                  toast.success(`${kind === "invoice" ? "Invoice" : "Receipt"} created`);
                },
              },
            )
          }
        >
          Create and preview
        </Button>
      </Card>

      <Card className="flex flex-col gap-2 p-4">
        <h2 className="text-body font-semibold text-ink">Recent documents</h2>
        <ul className="flex flex-col gap-1.5">
          {(invoices.data ?? []).map((invoice) => (
            <li key={invoice.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line px-3 py-2">
              <div>
                <p className="text-body-sm font-semibold text-ink">
                  {invoice.number} · {invoice.customer_name}
                </p>
                <p className="text-caption text-ink-muted">
                  {formatKobo(invoice.lines.reduce((sum, line) => sum + line.quantity * line.unit_price_kobo, 0))} ·{" "}
                  {invoice.status}
                </p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setPreview(invoice)}>
                Open
              </Button>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="flex flex-col gap-2 p-4">
        <h2 className="text-body font-semibold text-ink">Customers</h2>
        <ul className="flex flex-col gap-2">
          {(customers.data ?? []).map((record) => (
            <li key={record.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line px-3 py-2">
              <div>
                <p className="text-body-sm font-semibold text-ink">{record.name}</p>
                <p className="text-caption text-ink-muted">
                  {record.jobs} jobs · {formatKobo(record.spent_kobo)} · {record.area}
                  {record.repeat ? " · repeat" : ""}
                </p>
                {record.note ? <p className="text-caption text-ink-muted">{record.note}</p> : null}
              </div>
              <a href={`tel:${record.phone.replace(/\s/g, "")}`} className="rounded-sm border border-line-strong px-3 py-2 text-body-sm hover:bg-surface-muted">
                Call
              </a>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="flex flex-col items-start gap-3 p-4">
        <h2 className="text-body font-semibold text-ink">Shop poster</h2>
        <p className="text-body-sm text-ink-muted">
          Print it, tape it to the door. Customers scan and land on your public page.
        </p>
        <div id="qr-poster" className="flex w-full max-w-xs flex-col items-center gap-2 rounded-lg border border-line p-4">
          <QRCodeSVG value={`https://proximart.ng${publicPath}`} size={140} bgColor="#ffffff" fgColor="#0e4937" />
          <p className="text-body font-semibold text-ink">Proximart</p>
          <p className="text-caption text-ink-muted">Scan to see our page, prices and reviews</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => printElementById("qr-poster")}>
          <Printer aria-hidden="true" className="size-4" />
          Print poster
        </Button>
        <InfoNote>The QR points at the public profile. It keeps working when you change your prices.</InfoNote>
      </Card>

      <Dialog open={Boolean(preview)} onOpenChange={(open) => (open ? null : setPreview(null))}>
        <DialogContent size="md">
          {preview ? (
            <>
              <DialogHeader>
                <DialogTitle>{preview.kind === "receipt" ? "Receipt" : "Invoice"} {preview.number}</DialogTitle>
                <DialogDescription>
                  Print or save as PDF from the browser. The layout is the one customers keep.
                </DialogDescription>
              </DialogHeader>
              <DialogBody>
                <div id="pm-invoice" className="flex flex-col gap-3 rounded-md border border-line p-4 text-body-sm">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-body font-semibold text-ink">Proximart</p>
                      <p className="text-caption text-ink-muted">{preview.number}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-body-sm text-ink">{preview.customer_name}</p>
                      <p className="text-caption text-ink-muted">{preview.customer_phone}</p>
                    </div>
                  </div>
                  <ul className="flex flex-col gap-1 border-t border-line pt-2">
                    {preview.lines.map((line) => (
                      <li key={line.id} className="flex justify-between">
                        <span className="text-ink">
                          {line.quantity} × {line.description}
                        </span>
                        <span className="tabular-nums">{formatKobo(line.quantity * line.unit_price_kobo)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex justify-between border-t border-line pt-2 text-body font-semibold">
                    <span>Total</span>
                    <span className="tabular-nums">{formatKobo(preview.lines.reduce((sum, line) => sum + line.quantity * line.unit_price_kobo, 0))}</span>
                  </div>
                  {preview.notes ? <p className="text-caption text-ink-muted">{preview.notes}</p> : null}
                  <p className="text-caption text-ink-muted">
                    {preview.paid_via === "proximart" ? "Paid through Proximart." : `Issued ${new Date(preview.issued_at).toLocaleDateString("en-NG")}`}
                  </p>
                </div>
              </DialogBody>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setPreview(null)}>
                  Close
                </Button>
                <Button onClick={() => printElementById("pm-invoice")}>
                  <Download aria-hidden="true" className="size-4" />
                  Print / save PDF
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export { cn };
