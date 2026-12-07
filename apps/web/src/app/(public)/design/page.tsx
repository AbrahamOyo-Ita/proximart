"use client";

import {
  Avatar,
  AvatarGroup,
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  CardTitle,
  Carousel,
  CarouselItem,
  Checkbox,
  Chip,
  Combobox,
  DemoBadge,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Divider,
  Drawer,
  DrawerContent,
  DrawerTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  EmptyState,
  ErrorState,
  FilterChip,
  IconButton,
  InfiniteList,
  Input,
  IntegrityScore,
  Kbd,
  ListingGridSkeleton,
  OfflineBanner,
  OTPInput,
  Pagination,
  PasswordInput,
  PhoneInput,
  PlaceCard,
  Popover,
  PopoverContent,
  PopoverTrigger,
  PriceTag,
  ProductCard,
  ProfessionalCard,
  ProgressBar,
  Radio,
  RadioGroup,
  RatingInput,
  RatingStars,
  RentalCard,
  SearchInput,
  SegmentedControl,
  Select,
  DatePicker,
  Sheet,
  SheetContent,
  SheetTrigger,
  Skeleton,
  SpaceCard,
  Stepper,
  StoreCard,
  Switch,
  Tabs,
  TimePicker,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  toast,
  Tooltip,
  VerificationBadge,
  VerificationSummary,
  cn,
  illustrate,
  type IllustrationName,
} from "@proximart/ui";
import { Heart, MoreHorizontal, Plus, Share2, Sparkles, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { VerificationLevel } from "@proximart/shared";
import { designFixtures } from "@/features/design/fixtures";
import { contrastRatio, formatRatio, gradeContrast } from "@/lib/contrast";
import { formatNaira } from "@/lib/money";

/* ---------------------------------------------------------------------------
   Token inventory, written once and rendered as tables so this page cannot
   drift from the values documented in docs/design-system.md.
   --------------------------------------------------------------------------- */

const COLOUR_GROUPS: { title: string; note?: string; tokens: { name: string; value: string }[] }[] =
  [
    {
      title: "Brand",
      note: "Teal carries structure and trust. Lime is energy — never text on white. Orange is a signal, used sparingly.",
      tokens: [
        { name: "brand / teal-600", value: "#0E4937" },
        { name: "teal-500", value: "#2A7A62" },
        { name: "teal-100", value: "#D6E9DF" },
        { name: "teal-50", value: "#EEF6F2" },
        { name: "lime-500", value: "#72BF00" },
        { name: "lime-200", value: "#C6ED92" },
        { name: "lime-50", value: "#F2FBE4" },
        { name: "orange-500 / accent", value: "#FF5D00" },
        { name: "orange-700", value: "#B03D00" },
        { name: "orange-50", value: "#FFF3EC" },
        { name: "beige-200", value: "#FBE9D1" },
        { name: "beige-300", value: "#F5D5AB" },
      ],
    },
    {
      title: "Surface & text",
      tokens: [
        { name: "canvas", value: "#F7F8F6" },
        { name: "surface", value: "#FFFFFF" },
        { name: "surface-muted", value: "#F1F3EF" },
        { name: "line (decorative)", value: "#E3E7E2" },
        { name: "line-strong (interactive)", value: "#6E7A73" },
        { name: "ink", value: "#101A14" },
        { name: "ink-muted", value: "#5E6862" },
      ],
    },
    {
      title: "Status",
      note: "Each status has a solid, a soft surface and an -ink foreground that clears 4.5:1 on its own soft background.",
      tokens: [
        { name: "success", value: "#0F7B4F" },
        { name: "success-soft", value: "#E6F5EC" },
        { name: "warning", value: "#A45B00" },
        { name: "warning-soft", value: "#FDF3E2" },
        { name: "danger", value: "#B42318" },
        { name: "danger-soft", value: "#FDECEB" },
        { name: "info", value: "#1A4FB4" },
        { name: "info-soft", value: "#EAF0FD" },
      ],
    },
  ];

const CONTRAST_PAIRS: {
  fg: { name: string; value: string };
  bg: { name: string; value: string };
  large?: boolean;
}[] = [
  { fg: { name: "ink", value: "#101A14" }, bg: { name: "canvas", value: "#F7F8F6" } },
  { fg: { name: "ink", value: "#101A14" }, bg: { name: "surface", value: "#FFFFFF" } },
  { fg: { name: "ink-muted", value: "#5E6862" }, bg: { name: "surface", value: "#FFFFFF" } },
  { fg: { name: "ink-muted", value: "#5E6862" }, bg: { name: "canvas", value: "#F7F8F6" } },
  { fg: { name: "white", value: "#FFFFFF" }, bg: { name: "brand", value: "#0E4937" } },
  { fg: { name: "ink", value: "#101A14" }, bg: { name: "beige", value: "#FBE9D1" } },
  { fg: { name: "ink", value: "#101A14" }, bg: { name: "lime-500", value: "#72BF00" } },
  { fg: { name: "white", value: "#FFFFFF" }, bg: { name: "orange-500", value: "#FF5D00" } },
  { fg: { name: "orange-700", value: "#B03D00" }, bg: { name: "surface", value: "#FFFFFF" } },
  { fg: { name: "success", value: "#0F7B4F" }, bg: { name: "surface", value: "#FFFFFF" } },
  { fg: { name: "warning", value: "#A45B00" }, bg: { name: "surface", value: "#FFFFFF" } },
  { fg: { name: "danger", value: "#B42318" }, bg: { name: "surface", value: "#FFFFFF" } },
  { fg: { name: "info", value: "#1A4FB4" }, bg: { name: "surface", value: "#FFFFFF" } },
  {
    fg: { name: "line-strong", value: "#6E7A73" },
    bg: { name: "surface", value: "#FFFFFF" },
    large: true,
  },
];

const TYPE_SCALE = [
  {
    class: "text-display",
    name: "display",
    size: "36 → 56px",
    line: "1.05",
    tracking: "-0.02em",
    use: "Hero only, Bricolage 700",
  },
  {
    class: "text-h1",
    name: "h1",
    size: "28 → 40px",
    line: "1.1",
    tracking: "-0.02em",
    use: "Page title",
  },
  {
    class: "text-h2",
    name: "h2",
    size: "24 → 32px",
    line: "1.19",
    tracking: "-0.01em",
    use: "Section title",
  },
  {
    class: "text-h3",
    name: "h3",
    size: "24px",
    line: "1.25",
    tracking: "-0.01em",
    use: "Card group title",
  },
  {
    class: "text-title",
    name: "title",
    size: "20px",
    line: "1.4",
    tracking: "-0.005em",
    use: "Card title",
  },
  {
    class: "text-body-lg",
    name: "body-lg",
    size: "18px",
    line: "1.56",
    tracking: "0",
    use: "Lead paragraph",
  },
  {
    class: "text-body",
    name: "body",
    size: "16px",
    line: "1.5",
    tracking: "0",
    use: "Default body",
  },
  {
    class: "text-body-sm",
    name: "body-sm",
    size: "14px",
    line: "1.43",
    tracking: "0",
    use: "Secondary body",
  },
  {
    class: "text-caption",
    name: "caption",
    size: "12px",
    line: "1.33",
    tracking: "0",
    use: "Metadata, labels",
  },
];

const SPACING = [4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96];

const RADII = [
  { name: "sm", value: "8px", className: "rounded-sm" },
  { name: "md", value: "12px", className: "rounded-md" },
  { name: "lg", value: "16px", className: "rounded-lg" },
  { name: "xl", value: "24px", className: "rounded-xl" },
  { name: "2xl", value: "32px", className: "rounded-2xl" },
  { name: "full", value: "9999px", className: "rounded-full" },
];

const ILLUSTRATIONS: IllustrationName[] = [
  "no-results",
  "no-messages",
  "no-orders",
  "empty-cart",
  "offline",
  "error",
  "no-bookings",
  "success",
];

const VERIFICATION_LEVELS: VerificationLevel[] = [
  "phone",
  "identity",
  "business",
  "category",
  "field",
  "payout",
];

const NAV_SECTIONS = [
  { id: "foundations", label: "Foundations" },
  { id: "actions", label: "Actions" },
  { id: "forms", label: "Forms" },
  { id: "signals", label: "Trust signals" },
  { id: "cards", label: "Cards" },
  { id: "states", label: "States" },
  { id: "overlays", label: "Overlays" },
  { id: "illustrations", label: "Illustrations" },
];

/* ---------------------------------------------------------------------------
   Page
   --------------------------------------------------------------------------- */

export default function DesignPage() {
  return (
    <div className="pm-container grid gap-8 py-8 lg:grid-cols-[200px_minmax(0,1fr)]">
      <nav aria-label="Design system sections" className="hidden lg:block">
        <div className="sticky top-24 flex flex-col gap-1">
          <p className="mb-1 text-caption font-semibold tracking-wide text-ink-muted uppercase">
            Proximart DS
          </p>
          {NAV_SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="inline-flex min-h-9 items-center rounded-sm px-2 text-body-sm text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
            >
              {section.label}
            </a>
          ))}
          <Divider className="my-2" />
          <Link
            href="/"
            className="inline-flex min-h-9 items-center rounded-sm px-2 text-body-sm font-medium text-brand hover:bg-teal-50 focus-visible:focus-ring focus-visible:outline-none"
          >
            Back to the app
          </Link>
        </div>
      </nav>

      <div className="flex min-w-0 flex-col gap-10">
        <header className="flex flex-col gap-2">
          <DemoBadge className="w-fit" />
          <h1 className="text-h1 font-semibold text-ink">Living style guide</h1>
          <p className="max-w-2xl text-body text-pretty text-ink-muted">
            Every token and every component state that ships in Proximart, rendered from the real
            packages. If a component is missing a state here, it is missing from the product.
          </p>
        </header>

        <FoundationsSection />
        <ActionsSection />
        <FormsSection />
        <SignalsSection />
        <CardsSection />
        <StatesSection />
        <OverlaysSection />
        <IllustrationsSection />

        <footer className="border-t border-line pt-4 text-caption text-ink-muted">
          Tokens live in{" "}
          <code className="rounded-sm bg-surface-muted px-1">
            packages/ui/src/styles/tokens.css
          </code>
          . Measurements are repeated in{" "}
          <code className="rounded-sm bg-surface-muted px-1">docs/design-system.md</code>.
        </footer>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Layout helpers
   --------------------------------------------------------------------------- */

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="flex scroll-mt-24 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id={`${id}-heading`} className="text-h2 font-semibold text-ink">
          {title}
        </h2>
        {description ? (
          <p className="max-w-2xl text-body-sm text-ink-muted">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function Panel({
  title,
  hint,
  children,
  className,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="rounded-lg border border-line bg-surface p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-baseline gap-x-2">
        <h3 className="text-body font-semibold text-ink">{title}</h3>
        {hint ? <span className="text-caption text-ink-muted">{hint}</span> : null}
      </div>
      <div className={cn("flex flex-wrap items-start gap-3", className)}>{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-[180px] flex-col gap-1.5">
      <span className="text-caption font-medium tracking-wide text-ink-muted uppercase">
        {label}
      </span>
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   1. Foundations
   --------------------------------------------------------------------------- */

function FoundationsSection() {
  return (
    <Section
      id="foundations"
      title="Foundations"
      description="Colour, type, spacing, radius, elevation and motion. Nothing below is decorative-only: every value is filed against a WCAG 2.2 AA decision."
    >
      {COLOUR_GROUPS.map((group) => (
        <Panel key={group.title} title={group.title} hint={group.note}>
          <ul className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {group.tokens.map((token) => (
              <li
                key={token.name}
                className="flex items-center gap-2 rounded-md border border-line p-1.5"
              >
                <span
                  aria-hidden="true"
                  className="size-9 shrink-0 rounded-sm border border-line"
                  style={{ backgroundColor: token.value }}
                />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-caption font-medium text-ink">{token.name}</span>
                  <span className="text-[11px] text-ink-muted tabular">{token.value}</span>
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      ))}

      <Panel
        title="Contrast"
        hint="Measured live from the token hex values — not copied from a spreadsheet."
      >
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-body-sm">
            <caption className="sr-only">Measured contrast ratios for token pairs</caption>
            <thead>
              <tr className="border-b border-line text-left text-caption tracking-wide text-ink-muted uppercase">
                <th scope="col" className="py-2 pr-3 font-semibold">
                  Pair
                </th>
                <th scope="col" className="py-2 pr-3 font-semibold">
                  Ratio
                </th>
                <th scope="col" className="py-2 font-semibold">
                  WCAG 2.2
                </th>
              </tr>
            </thead>
            <tbody>
              {CONTRAST_PAIRS.map((pair) => {
                const ratio = contrastRatio(pair.fg.value, pair.bg.value);
                const grade = gradeContrast(ratio, pair.large);
                const fails = grade === "fail";
                return (
                  <tr
                    key={`${pair.fg.name}-${pair.bg.name}`}
                    className="border-b border-line last:border-0"
                  >
                    <th scope="row" className="py-2 pr-3 text-left font-normal text-ink">
                      <span style={{ color: pair.fg.value }}>{pair.fg.name}</span>
                      <span className="text-ink-muted"> on </span>
                      <span>{pair.bg.name}</span>
                    </th>
                    <td className="py-2 pr-3 text-ink tabular">{formatRatio(ratio)}</td>
                    <td className="py-2">
                      <Badge
                        tone={fails ? "danger" : grade === "AAA" ? "success" : "brand"}
                        size="sm"
                      >
                        {fails ? "Fails — decorative only" : grade}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel
        title="Type scale"
        hint="Inter for UI, Bricolage Grotesque 700 for display only. Fluid sizes are clamp() based."
      >
        <ul className="flex w-full flex-col divide-y divide-line">
          {TYPE_SCALE.map((step) => (
            <li key={step.name} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-2.5">
              <span className={cn(step.class, "min-w-0 flex-1 font-semibold text-ink")}>
                {step.name === "display" ? "Calabar, delivered." : "The quick brown fox"}
              </span>
              <span className="text-caption text-ink-muted tabular">
                {step.name} · {step.size} · {step.line} · {step.tracking}
              </span>
            </li>
          ))}
        </ul>
      </Panel>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Spacing" hint="4px base grid">
          <ul className="flex w-full flex-col gap-1.5">
            {SPACING.map((value) => (
              <li key={value} className="flex items-center gap-2">
                <span className="w-10 text-caption text-ink-muted tabular">{value}</span>
                <span className="h-2 rounded-full bg-teal-200" style={{ width: value }} />
              </li>
            ))}
          </ul>
        </Panel>

        <div className="flex flex-col gap-4">
          <Panel title="Radius">
            {RADII.map((radius) => (
              <div key={radius.name} className="flex flex-col items-center gap-1">
                <span
                  className={cn(
                    "size-14 border border-line-strong bg-surface-muted",
                    radius.className,
                  )}
                />
                <span className="text-caption text-ink">{radius.name}</span>
                <span className="text-[11px] text-ink-muted tabular">{radius.value}</span>
              </div>
            ))}
          </Panel>

          <Panel title="Elevation" hint="Exactly two shadows, plus none">
            <div className="flex gap-3">
              {[
                { name: "shadow-none", className: "shadow-none" },
                { name: "shadow-sm", className: "shadow-sm" },
                { name: "shadow-md", className: "shadow-md" },
                { name: "shadow-lg", className: "shadow-lg" },
              ].map((shadow) => (
                <div key={shadow.name} className="flex flex-col items-center gap-1">
                  <span
                    className={cn(
                      "size-16 rounded-md border border-line bg-surface",
                      shadow.className,
                    )}
                  />
                  <span className="text-caption text-ink-muted">{shadow.name}</span>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Motion" hint="Two easings, three durations, one reduced-motion helper">
          <ul className="flex w-full flex-col gap-2 text-body-sm">
            <li className="flex items-center justify-between gap-2">
              <span className="text-ink">--duration-fast</span>
              <span className="text-ink-muted tabular">150ms · press, hover</span>
            </li>
            <li className="flex items-center justify-between gap-2">
              <span className="text-ink">--duration-base</span>
              <span className="text-ink-muted tabular">240ms · enter, expand</span>
            </li>
            <li className="flex items-center justify-between gap-2">
              <span className="text-ink">--duration-slow</span>
              <span className="text-ink-muted tabular">450ms · sheet, page</span>
            </li>
            <li className="flex items-center justify-between gap-2">
              <span className="text-ink">--ease-out</span>
              <span className="text-ink-muted">cubic-bezier(0.22, 1, 0.36, 1)</span>
            </li>
            <li className="flex items-center justify-between gap-2">
              <span className="text-ink">--ease-in-out</span>
              <span className="text-ink-muted">cubic-bezier(0.65, 0, 0.35, 1)</span>
            </li>
          </ul>
          <p className="w-full text-caption text-ink-muted">
            All components read motion from <code>useReducedMotion()</code>; the global CSS layer
            also neutralises durations under <code>prefers-reduced-motion</code>.
          </p>
        </Panel>

        <Panel title="Iconography" hint="lucide-react · 1.75 stroke · 20px default">
          <div className="flex flex-wrap items-end gap-4">
            {[16, 20, 24, 32].map((size) => (
              <div key={size} className="flex flex-col items-center gap-1">
                <Sparkles
                  aria-hidden="true"
                  size={size}
                  strokeWidth={1.75}
                  className="text-brand"
                />
                <span className="text-[11px] text-ink-muted tabular">{size}px</span>
              </div>
            ))}
            <div className="flex flex-col items-center gap-1">
              <Star
                aria-hidden="true"
                size={20}
                strokeWidth={1.75}
                className="fill-lime-500 text-lime-600"
              />
              <span className="text-[11px] text-ink-muted">filled</span>
            </div>
          </div>
          <p className="w-full text-caption text-ink-muted">
            Icons are always <code>aria-hidden</code> next to a text label. An icon on its own must
            be inside an <code>IconButton</code> with a required <code>aria-label</code>.
          </p>
        </Panel>
      </div>

      <Panel title="Focus" hint="2px teal outline, 2px offset — no halo">
        <div className="flex flex-wrap gap-3">
          <Button>Tab to me</Button>
          <Button variant="outline">Or me</Button>
          <a
            href="#foundations"
            className="inline-flex h-12 items-center rounded-md px-3 text-body text-brand underline underline-offset-4 focus-visible:focus-ring"
          >
            Focusable link
          </a>
          <span className="inline-flex items-center gap-1 text-body-sm text-ink-muted">
            Shortcut <Kbd>⌘</Kbd> <Kbd>K</Kbd>
          </span>
        </div>
      </Panel>
    </Section>
  );
}

/* ---------------------------------------------------------------------------
   2. Actions
   --------------------------------------------------------------------------- */

const BUTTON_VARIANTS = [
  "primary",
  "secondary",
  "outline",
  "ghost",
  "destructive",
  "link",
] as const;

function ActionsSection() {
  const [busy, setBusy] = useState(false);

  return (
    <Section
      id="actions"
      title="Actions"
      description="Six variants, three sizes, every state. Every target clears 44×44 even at size sm."
    >
      <Panel title="Button — variants × sizes">
        <div className="flex w-full flex-col gap-3">
          {BUTTON_VARIANTS.map((variant) => (
            <div key={variant} className="flex flex-wrap items-center gap-2">
              <span className="w-24 shrink-0 text-caption tracking-wide text-ink-muted uppercase">
                {variant}
              </span>
              {(["sm", "md", "lg"] as const).map((size) => (
                <Button key={size} variant={variant} size={size}>
                  {size === "sm" ? "Small" : size === "md" ? "Medium" : "Large"}
                </Button>
              ))}
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Button — states">
        <Field label="default">
          <Button>Continue</Button>
        </Field>
        <Field label="hover">
          <Button className="bg-teal-500">Continue</Button>
        </Field>
        <Field label="pressed">
          <Button className="bg-brand-pressed">Continue</Button>
        </Field>
        <Field label="loading">
          <Button
            isLoading={busy}
            loadingText="Saving…"
            onClick={() => {
              setBusy(true);
              window.setTimeout(() => setBusy(false), 1600);
            }}
          >
            Tap to load
          </Button>
        </Field>
        <Field label="disabled">
          <Button disabled>Unavailable</Button>
        </Field>
        <Field label="full width">
          <div className="w-[240px]">
            <Button fullWidth>Pay ₦4,500</Button>
          </div>
        </Field>
        <Field label="with icons">
          <Button leftIcon={<Plus strokeWidth={1.75} />} rightIcon={<Share2 strokeWidth={1.75} />}>
            Add item
          </Button>
        </Field>
      </Panel>

      <Panel title="IconButton" hint="aria-label is a required prop, not a convention">
        <div className="flex flex-wrap items-center gap-2">
          <IconButton aria-label="Save to favourites" icon={Heart} variant="secondary" />
          <IconButton aria-label="Share listing" icon={Share2} variant="outline" />
          <IconButton aria-label="More options" icon={MoreHorizontal} variant="ghost" />
          <IconButton aria-label="Remove item" icon={Trash2} variant="destructive" />
          <IconButton aria-label="Syncing favourites" icon={Heart} isLoading variant="secondary" />
          <IconButton aria-label="Unavailable action" icon={Heart} disabled variant="outline" />
        </div>
      </Panel>
    </Section>
  );
}

/* ---------------------------------------------------------------------------
   3. Forms
   --------------------------------------------------------------------------- */

function FormsSection() {
  const [term, setTerm] = useState("");
  const [area, setArea] = useState("marian");
  const [otp, setOtp] = useState("482913");
  const [otpError, setOtpError] = useState("482913");
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("080312");
  const [password, setPassword] = useState("calabar");
  const [strongPassword, setStrongPassword] = useState("Calabar#2026");
  const [sort, setSort] = useState("recommended");
  const [radios, setRadios] = useState("pickup");
  const [checks, setChecks] = useState<boolean | "indeterminate">(true);
  const [bookings, setBookings] = useState(true);
  const [date, setDate] = useState("2026-12-12");
  const [time, setTime] = useState("14:00");

  return (
    <Section
      id="forms"
      title="Forms"
      description="Labels above fields, hints below, errors in place and never only in colour. Inputs are 48px tall on purpose: thumbs, not cursors."
    >
      <Panel title="Input">
        <Field label="default">
          <Input label="Full name" placeholder="Ada Bassey" />
        </Field>
        <Field label="with hint">
          <Input label="Email" placeholder="you@example.com" hint="Receipts only. No marketing." />
        </Field>
        <Field label="error">
          <Input label="Phone" defaultValue="0803" error="Enter an 11-digit Nigerian number" />
        </Field>
        <Field label="loading">
          <Input label="Checking address" defaultValue="12 Marian Road" isLoading />
        </Field>
        <Field label="disabled">
          <Input label="Referral code" defaultValue="PROXI-2026" disabled />
        </Field>
        <Field label="optional">
          <Input label="Landmark" optional placeholder="Near the roundabout" />
        </Field>
      </Panel>

      <Panel title="Textarea">
        <div className="grid w-full gap-3 md:grid-cols-3">
          <Textarea
            label="Describe the job"
            rows={3}
            placeholder="The kitchen sink has leaked since Tuesday…"
            showCount
            maxLength={280}
          />
          <Textarea
            label="With error"
            rows={3}
            defaultValue="Short"
            error="Tell us at least 20 characters so professionals can quote"
          />
          <Textarea
            label="Disabled"
            rows={3}
            defaultValue="Locked while a dispute is open"
            disabled
          />
        </div>
      </Panel>

      <Panel title="Select & Combobox">
        <Field label="Select">
          <Select
            label="Sort by"
            value={sort}
            onValueChange={setSort}
            options={[
              { value: "recommended", label: "Recommended" },
              { value: "rating", label: "Best rated" },
              { value: "price_asc", label: "Price: low to high" },
            ]}
          />
        </Field>
        <Field label="Select — error">
          <Select
            label="City"
            value=""
            onValueChange={() => undefined}
            placeholder="Choose a city"
            options={[{ value: "calabar", label: "Calabar" }]}
            error="Choose a city to continue"
          />
        </Field>
        <Field label="Date picker">
          <DatePicker label="Which day?" value={date} onChange={setDate} min="2026-12-06" hint="Custom calendar — never input[type=date]." />
        </Field>
        <Field label="Time picker">
          <TimePicker label="Check-in" value={time} onChange={setTime} hint="30-minute steps, 12-hour labels." />
        </Field>
        <Field label="Select — loading">
          <Select label="Area" value="" onValueChange={() => undefined} options={[]} isLoading />
        </Field>
        <Field label="Combobox">
          <Combobox
            label="Area"
            value={area}
            onValueChange={setArea}
            clearable
            options={[
              { value: "marian", label: "Marian", description: "Calabar Municipal" },
              { value: "state-housing", label: "State Housing", description: "Calabar Municipal" },
              { value: "unical", label: "UNICAL", description: "Calabar Municipality" },
            ]}
          />
        </Field>
        <Field label="Combobox — disabled">
          <Combobox
            label="Area"
            value=""
            onValueChange={() => undefined}
            options={[]}
            disabled
            placeholder="Choose a city first"
          />
        </Field>
      </Panel>

      <Panel title="Checkbox, Radio, Switch">
        <Field label="Checkbox">
          <div className="flex flex-col gap-1">
            <Checkbox
              label="Remember this device"
              checked={checks === true}
              onCheckedChange={setChecks}
            />
            <Checkbox
              label="Indeterminate"
              checked="indeterminate"
              onCheckedChange={setChecks}
              description="Some items in this group are selected"
            />
            <Checkbox
              label="With error"
              checked={false}
              onCheckedChange={() => undefined}
              error="You must accept the terms"
            />
          </div>
        </Field>
        <Field label="Checkbox row">
          <Checkbox
            variant="row"
            label="Deliver to my address"
            description="12 Marian Road, Calabar · ₦800"
            checked
            onCheckedChange={() => undefined}
          />
        </Field>
        <Field label="RadioGroup">
          <RadioGroup value={radios} onValueChange={setRadios}>
            <Radio value="pickup" label="Pick up" description="Free · ready in 1 hour" />
            <Radio value="delivery" label="Delivery" description="₦800 · today" />
            <Radio value="later" label="Schedule" description="Not available today" disabled />
          </RadioGroup>
        </Field>
        <Field label="Switch">
          <div className="flex flex-col gap-2">
            <Switch
              label="Booking updates"
              description="Confirmation and reminders"
              checked={bookings}
              onCheckedChange={setBookings}
            />
            <Switch
              label="Deals"
              description="Two a week at most"
              checked={false}
              onCheckedChange={() => undefined}
            />
            <Switch label="Saving…" isLoading checked onCheckedChange={() => undefined} />
          </div>
        </Field>
      </Panel>

      <Panel title="OTPInput" hint="six boxes, paste, auto-advance, backspace walks back">
        <Field label="default">
          <OTPInput label="Verification code" value={otp} onChange={setOtp} />
        </Field>
        <Field label="error">
          <OTPInput
            label="Verification code"
            value={otpError}
            onChange={(value) => {
              setOtpError(value);
            }}
            error="That code has expired. Send a new one."
          />
        </Field>
        <Field label="disabled">
          <OTPInput label="Verification code" value="4829" onChange={() => undefined} disabled />
        </Field>
        <Field label="loading">
          <OTPInput label="Verification code" value="482913" onChange={() => undefined} isLoading />
        </Field>
      </Panel>

      <Panel title="Phone, password, search">
        <Field label="PhoneInput">
          <PhoneInput
            label="Phone number"
            value={phone}
            onChange={setPhone}
            hint="Nigerian numbers only"
          />
        </Field>
        <Field label="PhoneInput — error">
          <PhoneInput
            label="Phone number"
            value={phoneError}
            onChange={setPhoneError}
            error="Enter a complete number"
          />
        </Field>
        <Field label="PasswordInput — weak">
          <PasswordInput
            label="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            showStrength
          />
        </Field>
        <Field label="PasswordInput — strong">
          <PasswordInput
            label="Password"
            value={strongPassword}
            onChange={(event) => setStrongPassword(event.target.value)}
            showStrength
          />
        </Field>
        <Field label="SearchInput">
          <SearchInput value={term} onChange={setTerm} placeholder="Search Calabar…" />
        </Field>
        <Field label="SearchInput — loading">
          <SearchInput value="" onChange={() => undefined} isLoading placeholder="Searching…" />
        </Field>
      </Panel>

      <Panel title="Chips">
        <Chip>All</Chip>
        <Chip selected>Plumbing</Chip>
        <Chip leadingIcon={<Star strokeWidth={1.75} />}>Top rated</Chip>
        <Chip onRemove={() => undefined}>Within 3 km</Chip>
        <Chip disabled>Sold out</Chip>
        <FilterChip selected={false} count={24}>
          Under ₦10,000
        </FilterChip>
        <FilterChip selected count={112}>
          Verified
        </FilterChip>
      </Panel>
    </Section>
  );
}

/* ---------------------------------------------------------------------------
   4. Trust signals
   --------------------------------------------------------------------------- */

function SignalsSection() {
  const [rating, setRating] = useState(4);
  const [segment, setSegment] = useState("customer");

  return (
    <Section
      id="signals"
      title="Trust signals"
      description="The parts of Proximart that make a stranger worth calling. Every badge explains what it proves and what it does not."
    >
      <Panel title="Badges">
        {(
          [
            "neutral",
            "brand",
            "solid",
            "lime",
            "accent",
            "success",
            "warning",
            "danger",
            "info",
            "outline",
            "demo",
          ] as const
        ).map((tone) => (
          <Badge key={tone} tone={tone}>
            {tone}
          </Badge>
        ))}
        <Badge tone="success" dot>
          Live
        </Badge>
        <Badge tone="accent" size="sm">
          −20%
        </Badge>
        <Badge tone="brand" size="lg" icon={<Sparkles />}>
          New
        </Badge>
        <DemoBadge />
      </Panel>

      <Panel
        title="VerificationBadge"
        hint="six levels · hover or focus for the canonical explanation"
      >
        <div className="flex flex-wrap gap-2">
          {VERIFICATION_LEVELS.map((level) => (
            <VerificationBadge key={level} level={level} showLabel size="md" />
          ))}
        </div>
        <div className="w-full">
          <VerificationSummary levels={["identity", "phone", "business"]} />
        </div>
        <p className="w-full text-caption text-ink-muted">
          Wording is imported from <code>verificationCopy</code> in <code>packages/shared</code>. A
          screen cannot reword a badge into a quality promise.
        </p>
      </Panel>

      <Panel
        title="IntegrityScore"
        hint="ring colour follows the band; tap for the breakdown sheet; null means a new provider, never zero"
      >
        <div className="flex flex-wrap items-center gap-6">
          {[18, 46, 71, 92].map((score) => (
            <div key={score} className="flex flex-col items-center gap-2">
              <IntegrityScore score={score} size="lg" />
              <span className="text-caption text-ink-muted">{score}/100</span>
            </div>
          ))}
          <div className="flex flex-col items-center gap-2">
            <IntegrityScore score={71} size="lg" breakdown={designFixtures.breakdown} />
            <span className="text-caption text-ink-muted">with breakdown sheet</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <IntegrityScore score={null} size="lg" />
            <span className="text-caption text-ink-muted">new provider (null)</span>
          </div>
        </div>
      </Panel>

      <Panel title="Rating">
        <div className="flex flex-col gap-2">
          <RatingStars value={4.6} count={128} />
          <RatingStars value={4.6} size="sm" showValue={false} />
          <RatingStars value={3} size="md" />
        </div>
        <Field label="RatingInput">
          <RatingInput value={rating} onChange={setRating} label="Rate this job" />
        </Field>
        <Field label="RatingInput — error">
          <RatingInput
            value={0}
            onChange={() => undefined}
            label="Rate this job"
            error="Choose a star rating"
          />
        </Field>
      </Panel>

      <Panel title="PriceTag" hint="kobo in, naira out">
        <div className="flex flex-wrap items-end gap-4">
          <PriceTag priceKobo={4_500_000} size="xl" />
          <PriceTag priceKobo={1_250_000} from />
          <PriceTag priceKobo={2_000_000} unit="/day" />
          <PriceTag priceKobo={1_800_000} compareAtKobo={2_400_000} showDiscount />
          <PriceTag priceKobo={950_000} size="sm" tone="muted" negotiable />
          <PriceTag priceKobo={4_500_000} tone="accent" size="lg" />
        </div>
        <p className="w-full text-caption text-ink-muted">
          {formatNaira(4_500_000)} formats as{" "}
          <code>
            Intl.NumberFormat(&quot;en-NG&quot;,
            &#123;style:&quot;currency&quot;,currency:&quot;NGN&quot;,maximumFractionDigits:0&#125;)
          </code>
          .
        </p>
      </Panel>

      <Panel title="Avatar & AvatarGroup">
        <Avatar name="Etim Okon" size="sm" />
        <Avatar name="Mfon Bassey" size="md" status="online" />
        <Avatar name="Ada Nwosu" size="lg" ring />
        <Avatar name="Chidi Eze" size="xl" src={designFixtures.professional.avatar_url} />
        <AvatarGroup
          people={designFixtures.professionals.slice(0, 5).map((professional) => ({
            name: professional.display_name,
            src: professional.avatar_url,
          }))}
          max={4}
        />
      </Panel>

      <Panel title="SegmentedControl & Tabs">
        <div className="w-full max-w-md">
          <SegmentedControl
            label="Preview role"
            value={segment}
            onValueChange={setSegment}
            fullWidth
            options={[
              { value: "customer", label: "Customer" },
              { value: "professional", label: "Professional" },
              { value: "vendor", label: "Vendor" },
            ]}
          />
        </div>
        <div className="w-full">
          <Tabs defaultValue="overview">
            <TabsList aria-label="Example tabs">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="reviews">Reviews</TabsTrigger>
              <TabsTrigger value="policies">Policies</TabsTrigger>
              <TabsTrigger value="disabled" disabled>
                Soon
              </TabsTrigger>
            </TabsList>
            <TabsContent value="overview" className="pt-3 text-body-sm text-ink-muted">
              The Motion <code>layoutId</code> indicator slides between triggers.
            </TabsContent>
            <TabsContent value="reviews" className="pt-3 text-body-sm text-ink-muted">
              Content swaps without layout shift.
            </TabsContent>
            <TabsContent value="policies" className="pt-3 text-body-sm text-ink-muted">
              Cancellation, refunds and disputes.
            </TabsContent>
          </Tabs>
        </div>
      </Panel>

      <Panel title="Breadcrumbs, Pagination, Stepper, Progress">
        <div className="w-full">
          <Breadcrumbs
            items={[
              { label: "Explore", href: "/explore" },
              { label: "Plumbing", href: "/explore?tab=professionals" },
              { label: "Etim Okon" },
            ]}
          />
        </div>
        <PaginationDemo />
        <Stepper
          label="Quantity"
          value={2}
          onChange={() => undefined}
          min={1}
          max={10}
          suffix="pcs"
        />
        <Stepper label="Disabled" value={1} onChange={() => undefined} disabled />
        <div className="w-full max-w-sm">
          <ProgressBar label="Job progress" value={64} max={100} />
        </div>
        <div className="w-full max-w-sm">
          <ProgressBar label="Indeterminate" indeterminate />
        </div>
      </Panel>

      <Panel title="Cards">
        <Card className="w-[240px]">
          <CardHeader>
            <CardTitle>Card</CardTitle>
          </CardHeader>
          <CardBody className="text-body-sm text-ink-muted">
            The base surface: 16px radius, 1px line, shadow-sm. Nothing floats without a reason.
          </CardBody>
          <CardFooter>
            <Button size="sm" variant="outline">
              Action
            </Button>
          </CardFooter>
        </Card>
        <Card tone="beige" className="w-[240px]">
          <p className="text-body-sm text-ink">Beige card for editorial and offers.</p>
        </Card>
      </Panel>
    </Section>
  );
}

function PaginationDemo() {
  const [page, setPage] = useState(2);
  return <Pagination page={page} totalPages={9} onPageChange={setPage} />;
}

/* ---------------------------------------------------------------------------
   5. Listing cards
   --------------------------------------------------------------------------- */

function CardsSection() {
  const [favourite, setFavourite] = useState(false);

  return (
    <Section
      id="cards"
      title="Listing cards"
      description="Six card variants and their skeletons. Every card is one link target with its own hover, focus and saved states."
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <ProfessionalCard
          professional={designFixtures.professional}
          href="/explore?tab=professionals"
          areaLabel="Marian"
          onFavorite={() => setFavourite((current) => !current)}
          isFavorite={favourite}
        />
        <ProductCard product={designFixtures.product} href="/explore?tab=products" />
        <RentalCard rental={designFixtures.rental} href="/explore?tab=rentals" areaLabel="UNICAL" />
        <SpaceCard
          space={designFixtures.space}
          href="/explore?tab=spaces"
          areaLabel="State Housing"
        />
        <PlaceCard place={designFixtures.place} />
        <StoreCard
          store={designFixtures.store}
          href="/explore?tab=stores"
          areaLabel="Ewet Housing"
        />
      </div>

      <Panel title="Skeletons" hint="same geometry as the loaded card, so nothing jumps">
        <div className="w-full">
          <ListingGridSkeleton variant="professional" count={3} />
        </div>
      </Panel>
    </Section>
  );
}

/* ---------------------------------------------------------------------------
   6. States
   --------------------------------------------------------------------------- */

function StatesSection() {
  const [offline, setOffline] = useState(true);

  return (
    <Section
      id="states"
      title="States"
      description="Loading, empty, error, offline — designed, not improvised. If a screen can fail, it has a face here."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="EmptyState — small">
          <div className="w-full">
            <EmptyState
              size="sm"
              illustration="no-results"
              title="No results in Marian"
              body="Try a wider area or a different trade."
              action={<Button size="sm">Clear filters</Button>}
            />
          </div>
        </Panel>
        <Panel title="EmptyState — beige, with two actions">
          <div className="w-full">
            <EmptyState
              tone="beige"
              illustration="empty-cart"
              title="Your cart is empty"
              body="Local stores deliver across Calabar and Uyo within the day."
              action={<Button size="sm">Browse stores</Button>}
              secondaryAction={
                <Button size="sm" variant="ghost">
                  View saved items
                </Button>
              }
            />
          </div>
        </Panel>
        <Panel title="ErrorState">
          <div className="w-full">
            <ErrorState
              title="We could not load this"
              description="The network dropped on our side. Nothing was charged and nothing was lost."
              onRetry={() => undefined}
              reference="ERR-7F3Q"
              secondaryAction={
                <Button size="sm" variant="ghost">
                  Contact support
                </Button>
              }
            />
          </div>
        </Panel>
        <Panel title="ErrorState — small">
          <div className="w-full">
            <ErrorState
              size="sm"
              title="Reviews did not load"
              onRetry={() => undefined}
              isRetrying
            />
          </div>
        </Panel>
      </div>

      <Panel title="OfflineBanner" hint="driven by navigator.onLine, dismissible">
        <div className="w-full">
          {offline ? (
            <div className="flex w-full flex-col gap-2">
              <OfflineBanner isOffline onRetry={() => setOffline(false)} />
              <p className="text-caption text-ink-muted">
                The banner retries the connection; in the app it is mounted once by AppProviders
                from
                <code className="mx-1 rounded-sm bg-surface-muted px-1">useOnlineStatus()</code>.
              </p>
            </div>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setOffline(true)}>
              Show the banner again
            </Button>
          )}
        </div>
      </Panel>

      <Panel title="Loading primitives">
        <div className="flex w-full flex-col gap-3">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
          <div className="flex gap-3">
            <Skeleton className="size-14 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </div>
        </div>
      </Panel>

      <Panel title="Carousel" hint="scroll-snap, native momentum, arrows on desktop">
        <div className="w-full">
          <Carousel label="Sample listing carousel">
            {designFixtures.professionals.slice(0, 6).map((professional) => (
              <CarouselItem key={professional.id} width="sm">
                <ProfessionalCard
                  professional={professional}
                  href="/explore?tab=professionals"
                  areaLabel="Calabar"
                />
              </CarouselItem>
            ))}
          </Carousel>
        </div>
      </Panel>

      <Panel title="InfiniteList" hint="window-virtualised with TanStack Virtual">
        <div className="w-full">
          <InfiniteList
            items={designFixtures.professionals}
            getKey={(professional) => professional.id}
            columns={2}
            estimateRowHeight={320}
            hasNextPage={false}
            renderItem={(professional) => (
              <ProfessionalCard
                professional={professional}
                href="/explore?tab=professionals"
                areaLabel="Calabar"
              />
            )}
            emptyState={<EmptyState size="sm" title="Nothing to list" body="Try another filter." />}
          />
        </div>
      </Panel>

      <Panel title="Divider, Kbd, Tooltip, Popover">
        <div className="w-full max-w-sm">
          <Divider label="or" />
        </div>
        <span className="inline-flex items-center gap-1 text-body-sm text-ink-muted">
          Press <Kbd>Esc</Kbd> to close
        </span>
        <Tooltip content="Prices include 7.5% VAT where it applies.">
          <Button variant="ghost" size="sm">
            Hover for detail
          </Button>
        </Tooltip>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm">
              Popover
            </Button>
          </PopoverTrigger>
          <PopoverContent>Delivery windows are 9am–6pm, Monday to Saturday.</PopoverContent>
        </Popover>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              Dropdown
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuLabel>Listing</DropdownMenuLabel>
            <DropdownMenuItem>Share</DropdownMenuItem>
            <DropdownMenuItem>Report</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem destructive>Remove</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </Panel>
    </Section>
  );
}

/* ---------------------------------------------------------------------------
   7. Overlays
   --------------------------------------------------------------------------- */

function OverlaysSection() {
  return (
    <Section
      id="overlays"
      title="Overlays"
      description="Focus is trapped, Escape closes, and the close target is always 44px. Sheets become bottom sheets on phones and side panels on desktop."
    >
      <Panel title="Dialog, Sheet, Drawer, Toast">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline">Open dialog</Button>
          </DialogTrigger>
          <DialogContent size="sm">
            <DialogHeader>
              <DialogTitle>Cancel this booking?</DialogTitle>
              <DialogDescription>
                Etim is already on the way. Cancelling inside two hours affects the Integrity Score
                of both parties.
              </DialogDescription>
            </DialogHeader>
            <DialogBody className="text-body-sm text-ink-muted">
              You will not be charged, and the deposit returns to your Proximart balance within 24
              hours.
            </DialogBody>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="ghost">Keep booking</Button>
              </DialogClose>
              <Button variant="destructive">Cancel booking</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline">Open sheet</Button>
          </SheetTrigger>
          <SheetContent title="Booking summary" description="Swipe down or press Escape to close">
            <div className="flex flex-col gap-3 pb-4">
              <p className="text-body-sm text-ink-muted">
                Bottom sheet on phones, side panel on desktop. Drag the handle to dismiss.
              </p>
              <Divider />
              <div className="flex items-center justify-between text-body-sm">
                <span className="text-ink-muted">Service</span>
                <span className="text-ink">Leak repair</span>
              </div>
              <div className="flex items-center justify-between text-body-sm">
                <span className="text-ink-muted">Total</span>
                <PriceTag priceKobo={1_800_000} size="md" />
              </div>
              <Button fullWidth>Confirm booking</Button>
            </div>
          </SheetContent>
        </Sheet>

        <Drawer>
          <DrawerTrigger asChild>
            <Button variant="outline">Open drawer</Button>
          </DrawerTrigger>
          <DrawerContent title="Menu" footer={<Button fullWidth>Sign out</Button>}>
            <div className="flex flex-col px-2">
              {["Home", "Explore", "Pay", "Activity", "Account"].map((item) => (
                <span key={item} className="rounded-sm px-3 py-3 text-body-sm text-ink">
                  {item}
                </span>
              ))}
            </div>
          </DrawerContent>
        </Drawer>

        <Button
          variant="secondary"
          onClick={() =>
            toast.success("Booking confirmed", {
              description: "Etim Okon arrives tomorrow between 9am and 11am.",
            })
          }
        >
          Show toast
        </Button>
        <Button
          variant="ghost"
          onClick={() =>
            toast.error("That did not go through", {
              description: "Check your connection and try again.",
            })
          }
        >
          Show error toast
        </Button>
      </Panel>
    </Section>
  );
}

/* ---------------------------------------------------------------------------
   8. Illustrations
   --------------------------------------------------------------------------- */

function IllustrationsSection() {
  return (
    <Section
      id="illustrations"
      title="Illustrations"
      description="Flat, two brand colours plus beige, no gradients and no outline over 2px. Built as inline SVG so they inherit the theme."
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ILLUSTRATIONS.map((name) => {
          const Art = illustrate(name);
          return (
            <div
              key={name}
              className="flex flex-col items-center gap-2 rounded-lg border border-line bg-surface p-4"
            >
              <Art className="w-full max-w-[160px]" />
              <span className="text-caption text-ink-muted">{name}</span>
            </div>
          );
        })}
      </div>
    </Section>
  );
}
