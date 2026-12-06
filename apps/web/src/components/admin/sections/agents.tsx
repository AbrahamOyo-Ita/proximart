"use client";

import { Badge, Switch, toast } from "@proximart/ui";
import { useAgents, usePermissions, useSaveAgent } from "@/features/admin/queries";
import { AdminSection } from "@/components/admin/section";
import { formatKobo } from "@/components/detail/price-lines";
import { formatDate } from "@/lib/dates";

export function AgentsSection() {
  const { allows, scopeCity } = usePermissions();
  const agents = useAgents();
  const save = useSaveAgent();
  const canManage = allows("agents.manage");

  return (
    <AdminSection
      title="Agents and ambassadors"
      description="The people who onboard providers and stores on commission. Only a Super Admin can change who is active."
    >
      {!canManage ? (
        <p className="rounded-md border border-line bg-surface-muted px-3 py-2 text-[12px] text-ink-muted">
          You can read this roster; only a Super Admin can pause or reactivate an agent.
        </p>
      ) : null}

      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-surface-muted text-[10px] tracking-wide text-ink-muted uppercase">
            <tr>
              <th className="px-3 py-2 font-semibold">Agent</th>
              <th className="px-3 py-2 font-semibold">Kind</th>
              <th className="px-3 py-2 font-semibold">City / area</th>
              <th className="px-3 py-2 text-right font-semibold">Referrals</th>
              <th className="px-3 py-2 text-right font-semibold">Earned</th>
              <th className="px-3 py-2 font-semibold">Onboarded</th>
              <th className="px-3 py-2 font-semibold">Active</th>
            </tr>
          </thead>
          <tbody>
            {(agents.data ?? [])
              .filter((agent) => !scopeCity || agent.city === scopeCity)
              .map((agent) => (
              <tr key={agent.id} className="border-t border-line">
                <td className="px-3 py-1.5 font-medium text-ink">{agent.name}</td>
                <td className="px-3 py-1.5">
                  <Badge tone={agent.kind === "ambassador" ? "brand" : "outline"} size="sm">
                    {agent.kind}
                  </Badge>
                </td>
                <td className="px-3 py-1.5 capitalize text-ink-muted">
                  {agent.city} · {agent.area}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">{agent.referrals}</td>
                <td className="px-3 py-1.5 text-right tabular-nums">{formatKobo(agent.earnings_kobo)}</td>
                <td className="px-3 py-1.5 text-ink-muted">{formatDate(agent.onboarded_at)}</td>
                <td className="px-3 py-1.5">
                  {canManage ? (
                    <Switch
                      checked={agent.active}
                      label={`${agent.name} active`}
                      onCheckedChange={(checked) =>
                        save.mutate(
                          { agent: { ...agent, active: checked } },
                          {
                            onSuccess: () => toast.success(`${agent.name} ${checked ? "reactivated" : "paused"}`),
                            onError: (error) => toast.error("Could not update", { description: error.message }),
                          },
                        )
                      }
                    />
                  ) : (
                    <Badge tone={agent.active ? "success" : "neutral"} size="sm">
                      {agent.active ? "Active" : "Paused"}
                    </Badge>
                  )}
                </td>
              </tr>
              ))}
          </tbody>
        </table>
      </div>

      <p className="text-[11px] text-ink-muted">
        Commission is 2% of the first three completed jobs a referred provider takes. Paused agents keep their unpaid
        balance but stop accruing.
      </p>
    </AdminSection>
  );
}
