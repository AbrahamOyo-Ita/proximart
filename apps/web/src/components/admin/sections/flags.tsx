"use client";

import { useState } from "react";
import { Badge, Button, Chip, Input, Switch, toast } from "@proximart/ui";
import type { FeatureFlag } from "@proximart/shared";
import { useFeatureFlags, usePermissions, useSaveFlag } from "@/features/admin/queries";
import { AdminCard, AdminSection } from "@/components/admin/section";
import { ActionDialog } from "@/components/admin/action-dialog";
import { formatDateTime } from "@/lib/dates";

function FlagCard({ flag, onSave }: { flag: FeatureFlag; onSave: (flag: FeatureFlag) => void }) {
  const [value, setValue] = useState<FeatureFlag>(flag);
  const changed =
    value.enabled !== flag.enabled ||
    value.rollout_percent !== flag.rollout_percent ||
    value.cities.join(",") !== flag.cities.join(",");

  return (
    <AdminCard
      title={flag.key}
      description={flag.description}
      actions={
        <Badge tone={flag.enabled ? "success" : "neutral"} size="sm">
          {flag.enabled ? `${flag.rollout_percent}% on` : "Off"}
        </Badge>
      }
    >
      <div className="flex flex-col gap-2">
        <Switch
          checked={value.enabled}
          label="Enabled"
          description={value.enabled ? "Live for the rollout below." : "Nobody sees this feature."}
          onCheckedChange={(checked) =>
            setValue({
              ...value,
              enabled: checked,
              rollout_percent: checked ? Math.max(value.rollout_percent, 1) : 0,
            })
          }
        />
        <div className="flex flex-wrap items-end gap-2">
          <Input
            label="Rollout %"
            inputMode="numeric"
            value={String(value.rollout_percent)}
            disabled={!value.enabled}
            onChange={(event) => {
              const next = Math.max(0, Math.min(100, Number(event.target.value) || 0));
              setValue({ ...value, rollout_percent: next });
            }}
            containerClassName="w-24"
          />
          <div className="flex items-center gap-1.5 pb-2.5">
            {(["calabar", "uyo"] as const).map((city) => {
              const selected = value.cities.includes(city);
              return (
                <Chip
                  key={city}
                  selected={selected}
                  onClick={() =>
                    setValue({
                      ...value,
                      cities: selected ? value.cities.filter((entry) => entry !== city) : [...value.cities, city],
                    })
                  }
                  className="capitalize"
                >
                  {city}
                </Chip>
              );
            })}
          </div>
        </div>
        <p className="text-[11px] text-ink-muted">
          {value.enabled
            ? value.cities.length === 0
              ? "No city selected — the flag evaluates off until you pick one."
              : `On for ${value.rollout_percent}% of ${value.cities.join(" and ")}.`
            : "Off everywhere."}{" "}
          Last changed {formatDateTime(flag.updated_at)} by {flag.updated_by}.
        </p>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" disabled={!changed} onClick={() => onSave(value)}>
            Save changes
          </Button>
          {changed ? (
            <Button size="sm" variant="ghost" onClick={() => setValue(flag)}>
              Discard
            </Button>
          ) : null}
        </div>
      </div>
    </AdminCard>
  );
}

export function FlagsSection() {
  const { allows } = usePermissions();
  const flags = useFeatureFlags();
  const save = useSaveFlag();
  const canEdit = allows("flags.edit");
  const [draft, setDraft] = useState<FeatureFlag | null>(null);

  if (!canEdit) {
    return (
      <AdminSection
        title="Feature flags"
        description="Rollout switches with a percentage and a city scope. Changing one is a Super Admin decision and is always confirmed."
      >
        <p className="rounded-md border border-line bg-surface-muted px-3 py-2 text-body-sm text-ink-muted">
          Feature flags are read and changed by Super Admin only. Nothing on this screen can be edited by your role.
        </p>
      </AdminSection>
    );
  }

  return (
    <AdminSection
      title="Feature flags"
      description="Turn a feature on for a percentage of one city, or off everywhere. Every save asks for a reason and is confirmed."
    >
      <div className="grid gap-3 lg:grid-cols-2">
        {(flags.data ?? []).map((flag) => (
          <FlagCard key={flag.id} flag={flag} onSave={setDraft} />
        ))}
      </div>

      <ActionDialog
        open={draft !== null}
        onOpenChange={(open) => {
          if (!open) setDraft(null);
        }}
        title="Apply this flag change"
        record={
          draft
            ? `${draft.key} · ${draft.enabled ? `${draft.rollout_percent}%` : "off"} · ${draft.cities.join(", ") || "no cities"}`
            : ""
        }
        consequence="The flag is evaluated on the next request. A 10% rollout can change checkout for one in ten people — say what you expect to see."
        confirmLabel="Save flag"
        tone="primary"
        isPending={save.isPending}
        error={save.error?.message ?? null}
        onConfirm={({ reason }) => {
          if (!draft) return;
          save.mutate(
            { flag: { ...draft, updated_at: new Date().toISOString(), updated_by: "You" }, reason },
            {
              onSuccess: () => {
                toast.success("Flag saved", { description: `${draft.key} · reason recorded.` });
                setDraft(null);
              },
              onError: (error) => toast.error("Flag did not save", { description: error.message }),
            },
          );
        }}
      />
    </AdminSection>
  );
}
