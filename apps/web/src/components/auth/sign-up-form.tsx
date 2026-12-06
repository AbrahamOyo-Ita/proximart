"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Card, Checkbox, PasswordInput, PhoneInput, Input } from "@proximart/ui";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { signUpSchema, type SignUpInput } from "@proximart/shared";
import { useSessionStore } from "@/stores/session-store";

/**
 * Create account. Validation is the shared Zod schema, not a local copy, so the
 * backend will reject exactly what this form rejects.
 */
export function SignUpForm() {
  const router = useRouter();
  const signUp = useSessionStore((state) => state.signUp);

  const form = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      full_name: "",
      phone: "",
      email: "",
      password: "",
      password_confirm: "",
      accepted_terms: undefined as unknown as true,
    },
    mode: "onBlur",
  });

  const password = useWatch({ control: form.control, name: "password" });
  const accepted = useWatch({ control: form.control, name: "accepted_terms" });
  const phoneValue = useWatch({ control: form.control, name: "phone" });

  const onSubmit = form.handleSubmit((values) => {
    // Simulated account creation against the fake session store.
    signUp({ fullName: values.full_name, phone: values.phone });
    router.push("/home");
  });

  return (
    <Card className="p-6" padded={false}>
      <form onSubmit={onSubmit} className="flex flex-col gap-5 p-6" noValidate>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-h3 font-semibold text-ink">Create your account</h1>
          <p className="text-body-sm text-ink-muted">
            One account for services, shopping, rentals, spaces and bills in Calabar and Uyo.
          </p>
        </div>

        <Input
          label="Full name"
          placeholder="Ada Bassey"
          autoComplete="name"
          error={form.formState.errors.full_name?.message ?? null}
          {...form.register("full_name")}
        />

        <PhoneInput
          label="Phone number"
          hint="This is your login. We send a code here."
          value={phoneValue}
          onChange={(value) =>
            form.setValue("phone", value, { shouldValidate: form.formState.isSubmitted })
          }
          error={form.formState.errors.phone?.message ?? null}
        />

        <Input
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          optional
          hint="For receipts. You can add it later."
          error={form.formState.errors.email?.message ?? null}
          {...form.register("email")}
        />

        <PasswordInput
          label="Password"
          autoComplete="new-password"
          showStrength
          value={password}
          onChange={(event) =>
            form.setValue("password", event.target.value, {
              shouldValidate: form.formState.isSubmitted,
            })
          }
          error={form.formState.errors.password?.message ?? null}
        />

        <PasswordInput
          label="Confirm password"
          autoComplete="new-password"
          error={form.formState.errors.password_confirm?.message ?? null}
          {...form.register("password_confirm")}
        />

        <Checkbox
          label="I accept the Proximart terms and the privacy notice"
          description="Reviews are public. Your phone number is not."
          checked={accepted === true}
          onCheckedChange={(checked) =>
            form.setValue("accepted_terms", (checked === true) as true, {
              shouldValidate: form.formState.isSubmitted,
            })
          }
          error={form.formState.errors.accepted_terms?.message ?? null}
        />

        <Button type="submit" size="lg" fullWidth isLoading={form.formState.isSubmitting}>
          Create account
        </Button>

        <p className="text-center text-caption text-ink-muted">
          Preview build: accounts are simulated in this browser. No data leaves your device.
        </p>
      </form>
    </Card>
  );
}
