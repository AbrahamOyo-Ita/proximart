"use client";

import { Badge, Card, Skeleton } from "@proximart/ui";
import { ShieldAlert, Users, Store, MapPin } from "lucide-react";
import { useProfessionals } from "@/features/professionals/queries";
import { useStores } from "@/features/catalog/queries";
import { usePlaces } from "@/features/listings/queries";
import { useSessionStore } from "@/stores/session-store";

/**
 * Admin landing. It shows the one thing that is genuinely available today —
 * live counts from the data layer — and states plainly that moderation tools
 * are not built yet. No fake moderation queues.
 */
export default function AdminPage() {
  const role = useSessionStore((state) => state.role);
  const professionals = useProfessionals({ limit: 1, cursor: null, sort: "recommended" });
  const stores = useStores({ limit: 1, cursor: null, sort: "recommended" });
  const places = usePlaces({ limit: 1, cursor: null, sort: "recommended" });

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-h2 font-semibold text-ink">Admin</h1>
        <p className="text-body-sm text-ink-muted">
          Moderation, verification review and Resolution Centre cases.
        </p>
      </header>

      {role !== "admin" ? (
        <Card tone="beige" className="flex items-start gap-3">
          <ShieldAlert aria-hidden="true" className="mt-0.5 size-5 text-brand" strokeWidth={1.75} />
          <div className="flex flex-col gap-1">
            <h2 className="text-body font-semibold text-ink">You are previewing as {role}</h2>
            <p className="text-body-sm text-ink-muted">
              Use the dev role switcher (bottom left) to preview Admin. In production this route is
              guarded server-side by role claims.
            </p>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Professionals" icon={<Users />} query={professionals} />
        <StatCard label="Stores" icon={<Store />} query={stores} />
        <StatCard label="Places" icon={<MapPin />} query={places} />
        <Card className="flex flex-col gap-1">
          <span className="text-caption text-ink-muted">Pending disputes</span>
          <span className="text-h2 font-semibold text-ink">—</span>
          <Badge tone="neutral" size="sm">
            Needs backend
          </Badge>
        </Card>
      </div>

      <Card className="flex flex-col gap-2">
        <h2 className="text-body font-semibold text-ink">What is not here yet</h2>
        <p className="text-body-sm text-ink-muted">
          Verification review queues, dispute arbitration, listing takedowns, payout approval and
          audit logs all need the Supabase backend. This screen intentionally shows no placeholder
          buttons: when those tools exist, they will be wired to real repositories.
        </p>
      </Card>
    </div>
  );
}

function StatCard({
  label,
  icon,
  query,
}: {
  label: string;
  icon: React.ReactNode;
  query: { data?: { total: number }; isPending: boolean; isError: boolean };
}) {
  return (
    <Card className="flex flex-col gap-1">
      <span className="flex items-center gap-1.5 text-caption text-ink-muted">
        <span aria-hidden="true" className="text-brand [&_svg]:size-4">
          {icon}
        </span>
        {label}
      </span>
      {query.isPending ? (
        <Skeleton className="h-8 w-16" />
      ) : query.isError ? (
        <span className="text-body-sm text-danger">Unavailable</span>
      ) : (
        <span className="text-h2 font-semibold text-ink tabular">{query.data?.total ?? 0}</span>
      )}
    </Card>
  );
}
