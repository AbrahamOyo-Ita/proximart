"use client";

import { useState } from "react";
import { Badge, Button, Input, Select, Switch, toast } from "@proximart/ui";
import { GripVertical } from "lucide-react";
import type { AdminCategory, AdminCityRecord, AdminPlace } from "@proximart/shared";
import {
  useAdminCategories,
  useAdminCities,
  useAdminPlaces,
  useReorderCategories,
  useSaveCategory,
  useSaveCity,
  useSavePlace,
} from "@/features/admin/queries";
import { AdminDataTable, useAdminTableParams, type AdminColumn } from "@/components/admin/data-table";
import { AdminCard, AdminSection } from "@/components/admin/section";
import { DetailBlock, DetailSheet } from "@/components/admin/detail-sheet";
import { StatusBadge } from "@/components/admin/status";

function PlaceEditor({ place, onClose }: { place: AdminPlace | null; onClose: () => void }) {
  const save = useSavePlace();
  const [draft, setDraft] = useState<AdminPlace | null>(place);

  return (
    <DetailSheet
      open={place !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
          setDraft(null);
        }
      }}
      title={draft?.name ?? "Place"}
      subtitle={draft ? `/${draft.slug} · ${draft.city}` : undefined}
      footer={
        draft ? (
          <Button
            size="sm"
            isLoading={save.isPending}
            onClick={() =>
              save.mutate(
                { place: draft },
                {
                  onSuccess: () => {
                    toast.success("Place saved", { description: `${draft.name} · ${draft.status}` });
                    onClose();
                  },
                  onError: (error) => toast.error("Place did not save", { description: error.message }),
                },
              )
            }
          >
            Save place
          </Button>
        ) : null
      }
    >
      {draft ? (
        <div className="flex flex-col gap-3">
          <Input
            label="Name"
            value={draft.name}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
          />
          <Input
            label="Area"
            value={draft.area}
            onChange={(event) => setDraft({ ...draft, area: event.target.value })}
            hint="Area matters: pins are area centroids, never a home address."
          />
          <Select
            label="City"
            options={[
              { value: "calabar", label: "Calabar" },
              { value: "uyo", label: "Uyo" },
            ]}
            value={draft.city}
            onValueChange={(value) => setDraft({ ...draft, city: value as AdminPlace["city"] })}
          />
          <Select
            label="Status"
            options={[
              { value: "live", label: "Live" },
              { value: "hidden", label: "Hidden" },
            ]}
            value={draft.status}
            onValueChange={(value) => setDraft({ ...draft, status: value as AdminPlace["status"] })}
          />
          <div className="rounded-md border border-line px-3 py-1">
            <Switch
              checked={draft.verified}
              onCheckedChange={(checked) => setDraft({ ...draft, verified: checked })}
              label="Verified place"
              description="Verified places carry the badge in search and on the place page."
            />
          </div>
          <div className="rounded-md border border-line px-3 py-1">
            <Switch
              checked={draft.claimed}
              onCheckedChange={(checked) => setDraft({ ...draft, claimed: checked })}
              label="Claimed by its owner"
              description="Only set this through the claims queue; this switch is for corrections."
            />
          </div>
        </div>
      ) : null}
    </DetailSheet>
  );
}

function PlacesTab() {
  const [params, setParams] = useAdminTableParams({ sort: "name", direction: "asc", limit: 25 });
  const query = useAdminPlaces(params);
  const [selected, setSelected] = useState<AdminPlace | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({ name: "", area: "", category: "Food & drink", city: "calabar" as AdminPlace["city"] });
  const save = useSavePlace();

  const create = () => {
    const slug = draft.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    save.mutate(
      {
        place: {
          id: `plc-${Date.now()}`,
          name: draft.name.trim(),
          slug,
          city: draft.city,
          category: draft.category,
          area: draft.area.trim(),
          verified: false,
          claimed: false,
          status: "live",
        },
      },
      {
        onSuccess: () => {
          toast.success("Place added", { description: `${draft.name} · ${draft.area}, ${draft.city}` });
          setCreating(false);
          setDraft({ name: "", area: "", category: "Food & drink", city: "calabar" });
        },
        onError: (error) => toast.error("Place did not save", { description: error.message }),
      },
    );
  };

  const columns: AdminColumn<AdminPlace>[] = [
    { key: "name", header: "Place", sortable: true, csv: (row) => row.name, render: (row) => <span className="font-medium">{row.name}</span> },
    { key: "area", header: "Area", render: (row) => row.area },
    { key: "category", header: "Category", render: (row) => row.category },
    { key: "city", header: "City", render: (row) => <span className="capitalize">{row.city}</span> },
    {
      key: "verified",
      header: "Verified",
      csv: (row) => (row.verified ? "yes" : "no"),
      render: (row) => (
        <Badge tone={row.verified ? "success" : "neutral"} size="sm">
          {row.verified ? "Verified" : "Unverified"}
        </Badge>
      ),
    },
    {
      key: "claimed",
      header: "Claimed",
      csv: (row) => (row.claimed ? "yes" : "no"),
      render: (row) => <span className="text-ink-muted">{row.claimed ? "Yes" : "No"}</span>,
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <>
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setCreating(true)}>
          Add place
        </Button>
      </div>
      <AdminDataTable
        viewKey="places"
        columns={columns}
        params={params}
        onParamsChange={setParams}
        query={query}
        onRowClick={setSelected}
        searchPlaceholder="Search places"
        emptyTitle="No places match"
        emptyBody="Search by name or area, or add a place from the customer app's submission flow."
        exportFilename="proximart-places"
        filters={[
          {
            key: "city",
            label: "City",
            options: [
              { value: "calabar", label: "Calabar" },
              { value: "uyo", label: "Uyo" },
            ],
          },
          {
            key: "status",
            label: "Status",
            options: [
              { value: "live", label: "Live" },
              { value: "hidden", label: "Hidden" },
            ],
          },
        ]}
      />
      <PlaceEditor place={selected} onClose={() => setSelected(null)} />

      <DetailSheet
        open={creating}
        onOpenChange={setCreating}
        title="Add a place"
        subtitle="Places are added by staff when a business exists but is not on the map yet."
        width="narrow"
        footer={
          <Button
            size="sm"
            disabled={draft.name.trim().length < 2 || draft.area.trim().length < 2}
            isLoading={save.isPending}
            onClick={create}
          >
            Add place
          </Button>
        }
      >
        <div className="flex flex-col gap-3">
          <Input
            label="Name"
            value={draft.name}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            placeholder="Mama Eka's Kitchen"
          />
          <Input
            label="Area"
            value={draft.area}
            onChange={(event) => setDraft({ ...draft, area: event.target.value })}
            placeholder="Bogobiri"
            hint="An area, never a street address."
          />
          <Input
            label="Category"
            value={draft.category}
            onChange={(event) => setDraft({ ...draft, category: event.target.value })}
          />
          <Select
            label="City"
            options={[
              { value: "calabar", label: "Calabar" },
              { value: "uyo", label: "Uyo" },
            ]}
            value={draft.city}
            onValueChange={(value) => setDraft({ ...draft, city: value as AdminPlace["city"] })}
          />
          <p className="text-[11px] text-ink-muted">
            Places are hidden, never deleted: listings and reviews point at them. A hidden place keeps its history and
            disappears from search.
          </p>
        </div>
      </DetailSheet>
    </>
  );
}

function CategoriesPanel() {
  const categories = useAdminCategories();
  const reorder = useReorderCategories();
  const saveCategory = useSaveCategory();
  const [dragging, setDragging] = useState<string | null>(null);
  const rows = categories.data ?? [];

  const move = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    const ids = rows.map((row) => row.id);
    const from = ids.indexOf(fromId);
    const to = ids.indexOf(toId);
    if (from < 0 || to < 0) return;
    const next = [...ids];
    next.splice(from, 1);
    next.splice(to, 0, fromId);
    reorder.mutate(next, {
      onSuccess: () => toast.success("Home quick categories reordered"),
      onError: (error) => toast.error("The order did not save", { description: error.message }),
    });
  };

  return (
    <AdminCard
      title="Home quick categories"
      description="Drag to reorder. The first six are the ones on the Home screen."
      bodyClassName="p-0"
    >
      <ul className="divide-y divide-line">
        {rows.map((category: AdminCategory) => (
          <li
            key={category.id}
            draggable
            onDragStart={() => setDragging(category.id)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => {
              if (dragging) move(dragging, category.id);
              setDragging(null);
            }}
            className={`flex items-center gap-2 px-3 py-1.5 ${dragging === category.id ? "bg-teal-50" : ""}`}
          >
            <GripVertical aria-hidden="true" className="size-4 shrink-0 cursor-grab text-ink-muted" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-ink">{category.name}</span>
              <span className="block text-[11px] text-ink-muted">
                {category.section} · {category.listings} listings · position {category.order}
              </span>
            </span>
            <Switch
              checked={category.active}
              label={`Show ${category.name}`}
              onCheckedChange={(checked) =>
                saveCategory.mutate(
                  { category: { ...category, active: checked } },
                  {
                    onSuccess: () => toast.success(`${category.name} ${checked ? "shown" : "hidden"} on Home`),
                    onError: (error) => toast.error("Could not update", { description: error.message }),
                  },
                )
              }
            />
          </li>
        ))}
      </ul>
      <p className="border-t border-line px-3 py-2 text-[11px] text-ink-muted">
        Dragging is a real reorder, saved through the same endpoint the app reads. Hidden categories stay in the list but
        leave the Home rail. Categories are hidden rather than deleted because listings reference them.
      </p>
    </AdminCard>
  );
}

function CityCard({ city }: { city: AdminCityRecord }) {
  const save = useSaveCity();
  const [areas, setAreas] = useState(city.areas);
  const [draftName, setDraftName] = useState("");
  const dirty = JSON.stringify(areas) !== JSON.stringify(city.areas);
  const commit = (next: AdminCityRecord["areas"], message: string) =>
    save.mutate(
      { city: { ...city, areas: next } },
      {
        onSuccess: () => toast.success(message),
        onError: (error) => toast.error("Areas did not save", { description: error.message }),
      },
    );

  return (
    <AdminCard title={`${city.name}, ${city.state}`} description={`${city.areas.length} areas · ${city.slug}`}>
      <Switch
        checked={city.active}
        label={`${city.name} live`}
        description="Pausing a city hides it from search and blocks new bookings there."
        onCheckedChange={(checked) =>
          save.mutate(
            { city: { ...city, active: checked } },
            {
              onSuccess: () => toast.success(`${city.name} ${checked ? "is live" : "is paused"}`),
              onError: (error) => toast.error("Could not update", { description: error.message }),
            },
          )
        }
      />

      <div className="mt-3 flex flex-col gap-1.5">
        <p className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">Areas</p>
        {areas.map((area) => (
          <div key={area.id} className="flex items-center gap-1.5">
            <Input
              aria-label={`Area name for ${area.name}`}
              value={area.name}
              onChange={(event) =>
                setAreas((current) =>
                  current.map((entry) => (entry.id === area.id ? { ...entry, name: event.target.value } : entry)),
                )
              }
              containerClassName="flex-1"
            />
            <span className="w-16 shrink-0 text-right text-[11px] text-ink-muted">{area.listings} listed</span>
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Remove area ${area.name}`}
              onClick={() => setAreas((current) => current.filter((entry) => entry.id !== area.id))}
            >
              Remove
            </Button>
          </div>
        ))}
        <div className="flex items-end gap-1.5">
          <Input
            label="New area"
            value={draftName}
            onChange={(event) => setDraftName(event.target.value)}
            placeholder="e.g. Bogobiri"
            containerClassName="flex-1"
          />
          <Button
            variant="outline"
            size="sm"
            disabled={draftName.trim().length < 2}
            onClick={() => {
              const name = draftName.trim();
              setAreas((current) => [
                ...current,
                { id: `area-${Date.now()}`, name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), listings: 0 },
              ]);
              setDraftName("");
            }}
          >
            Add
          </Button>
        </div>
      </div>

      <div className="mt-2 flex items-center gap-2">
        <Button
          size="sm"
          disabled={!dirty || areas.length === 0}
          isLoading={save.isPending}
          onClick={() => commit(areas, `${city.name} areas saved`)}
        >
          Save areas
        </Button>
        {dirty ? (
          <Button size="sm" variant="ghost" onClick={() => setAreas(city.areas)}>
            Discard
          </Button>
        ) : null}
      </div>
      <p className="mt-1 text-[11px] text-ink-muted">
        Areas are the only location a listing carries. Never add a street or house number here.
      </p>
    </AdminCard>
  );
}

function CitiesPanel() {
  const cities = useAdminCities();
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {(cities.data ?? []).map((city: AdminCityRecord) => (
        <CityCard key={city.id} city={city} />
      ))}
    </div>
  );
}

export function CatalogSection() {
  const [tab, setTab] = useState<"places" | "categories" | "cities">("places");
  return (
    <AdminSection
      title="Places, categories and cities"
      description="The catalogue behind search and Home. Areas matter more than pins: every listing points at an area, never an address."
      actions={
        <div className="flex gap-1">
          {(["places", "categories", "cities"] as const).map((entry) => (
            <Button
              key={entry}
              size="sm"
              variant={tab === entry ? "secondary" : "ghost"}
              onClick={() => setTab(entry)}
              className="capitalize"
            >
              {entry}
            </Button>
          ))}
        </div>
      }
    >
      {tab === "places" ? <PlacesTab /> : null}
      {tab === "categories" ? <CategoriesPanel /> : null}
      {tab === "cities" ? <CitiesPanel /> : null}
      <DetailBlock title="Note">
        <p className="text-[11px] text-ink-muted">
          Places, categories and cities are edited by Admin and Super Admin only. Changes are audited with a before and
          after diff.
        </p>
      </DetailBlock>
    </AdminSection>
  );
}
