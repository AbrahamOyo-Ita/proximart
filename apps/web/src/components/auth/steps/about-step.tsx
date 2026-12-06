"use client";

import { Button, Combobox, Input } from "@proximart/ui";
import { useState } from "react";
import type { CitySlug } from "@proximart/shared";
import { useAreas } from "@/features/geo/queries";
import { useAuthFlowStore } from "@/stores/auth-flow-store";
import { CityCards } from "../city-cards";
import { StepFrame } from "../step-frame";

const CITIES: { slug: CitySlug; name: string }[] = [
  { slug: "calabar", name: "Calabar" },
  { slug: "uyo", name: "Uyo" },
];

/**
 * Step 4: who you are and where "near you" means.
 *
 * Two taps for the city (it is one of two), a searchable area, and a first name.
 * Surname, photo and bio can wait — none of them change what we show you next.
 */
export function AboutStep() {
  const firstName = useAuthFlowStore((state) => state.firstName);
  const citySlug = useAuthFlowStore((state) => state.citySlug);
  const areaSlug = useAuthFlowStore((state) => state.areaSlug);
  const setState = useAuthFlowStore((state) => state.set);
  const go = useAuthFlowStore((state) => state.go);

  const areas = useAreas(citySlug ?? "calabar");
  const [errors, setErrors] = useState<{ firstName?: string; city?: string; area?: string }>({});

  const submit = () => {
    const nextErrors = {
      firstName:
        firstName.trim().length < 2 ? "We need something to call you — two letters is enough." : undefined,
      city: citySlug ? undefined : "Choose Calabar or Uyo.",
      area: areaSlug ? undefined : "Pick the area you want work and deliveries in.",
    };
    setErrors(nextErrors);
    if (nextErrors.firstName || nextErrors.city || nextErrors.area) return;
    go({ signUp: "uses" });
  };

  return (
    <StepFrame
      title="About you"
      description="So people nearby know who they are talking to, and so we show the right listings."
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="flex flex-col gap-4"
      >
        <Input
          label="First name"
          autoComplete="given-name"
          placeholder="Ada"
          value={firstName}
          onChange={(event) => {
            setState({ firstName: event.target.value });
            if (errors.firstName) setErrors({ ...errors, firstName: undefined });
          }}
          error={errors.firstName ?? null}
          autoFocus
          required
        />

        <div className="flex flex-col gap-1">
          <CityCards
            cities={CITIES}
            value={citySlug}
            onChange={(city) => {
              setState({ citySlug: city, areaSlug: null });
              if (errors.city) setErrors({ ...errors, city: undefined, area: undefined });
            }}
          />
          {errors.city ? (
            <p role="alert" className="text-caption text-danger-ink">
              {errors.city}
            </p>
          ) : null}
        </div>

        <Combobox
          label="Area"
          placeholder={citySlug ? "Choose your area" : "Choose a city first"}
          searchPlaceholder="Search areas…"
          emptyMessage="No area matches that. Try a shorter word."
          options={(areas.data ?? []).map((area) => ({ value: area.slug, label: area.name }))}
          value={areaSlug ?? ""}
          onValueChange={(value) => {
            setState({ areaSlug: value });
            if (errors.area) setErrors({ ...errors, area: undefined });
          }}
          disabled={!citySlug || areas.isPending}
          isLoading={areas.isPending}
          error={errors.area ?? null}
          hint={citySlug ? "You can change this later; it only affects what you see first." : undefined}
        />

        <Button type="submit" size="lg" fullWidth>
          Finish
        </Button>
      </form>
    </StepFrame>
  );
}
