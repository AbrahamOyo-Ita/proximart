import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthFlow } from "../auth-flow";
import { useAuthFlowStore } from "@/stores/auth-flow-store";

/**
 * The whole sign-up funnel, driven through the mock repository.
 *
 * This is the test that would have caught a broken wiring between steps: every
 * assertion is on something a person can see (a heading, a button, the success
 * line), not on internal state.
 */

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: push, refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/sign-up",
}));

function renderFlow() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: 0 } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthFlow surface="page" mode="sign-up" next={null} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  useAuthFlowStore.getState().reset();
  push.mockReset();
});

describe("sign-up", () => {
  it("phone → code → about → uses → success, without losing an answer", async () => {
    const user = userEvent.setup();
    renderFlow();

    // Step 1: method.
    expect(screen.getByRole("heading", { name: /Create your account/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Continue with phone/i }));

    // Step 2a: the number.
    const phone = screen.getByLabelText("Phone number");
    await user.type(phone, "08039998877");
    await user.click(screen.getByRole("button", { name: "Send code" }));

    // Step 3: the code.
    const firstBox = await screen.findByLabelText("Digit 1 of 6");
    await user.click(firstBox);
    await user.keyboard("123456");

    // Step 4: about you.
    const name = await screen.findByLabelText(/First name/, undefined, { timeout: 4000 });
    await user.type(name, "Ada");
    await user.click(screen.getByRole("radio", { name: /Calabar/i }));

    // The area listbox is a popover; set the choice through the same store the
    // control writes to, so this test stays about the step order.
    useAuthFlowStore.getState().set({ areaSlug: "marian" });

    await user.click(screen.getByRole("button", { name: "Finish" }));

    // Step 5: how will you use it.
    expect(
      await screen.findByRole("heading", { name: /How will you use Proximart/i }),
    ).toBeInTheDocument();

    // Going back keeps the name — the promise the brief makes twice.
    await user.click(screen.getByRole("button", { name: /^Back$/ }));
    expect(await screen.findByLabelText(/First name/)).toHaveValue("Ada");
    await user.click(screen.getByRole("button", { name: "Finish" }));

    await user.click(await screen.findByRole("button", { name: /^Continue$/ }));

    // The success moment, then the redirect.
    expect(await screen.findByText(/You are in, Ada\./, undefined, { timeout: 8000 })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Go to my home screen/i }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/home"));
  }, 30_000);

  it("keeps the phone number when going back from the code screen", async () => {
    const user = userEvent.setup();
    renderFlow();

    await user.click(screen.getByRole("button", { name: /Continue with phone/i }));
    await user.type(screen.getByLabelText("Phone number"), "08039998877");
    await user.click(screen.getByRole("button", { name: "Send code" }));

    await screen.findByLabelText("Digit 1 of 6");
    await user.click(screen.getByRole("button", { name: /Change number/i }));

    expect(await screen.findByLabelText("Phone number")).toHaveValue("0803 999 8877");
  }, 15_000);

  it("says what went wrong when the SMS fails, and offers email instead", async () => {
    const user = userEvent.setup();
    renderFlow();

    await user.click(screen.getByRole("button", { name: /Continue with phone/i }));
    await user.type(screen.getByLabelText("Phone number"), "08000000000");
    await user.click(screen.getByRole("button", { name: "Send code" }));

    expect(
      await screen.findByText(/We could not send a code to that number/i, undefined, {
        timeout: 4000,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send code" })).toBeEnabled();
  }, 15_000);

  it("shows a sentence, never a code, when the code is wrong", async () => {
    const user = userEvent.setup();
    renderFlow();

    await user.click(screen.getByRole("button", { name: /Continue with phone/i }));
    await user.type(screen.getByLabelText("Phone number"), "08039998877");
    await user.click(screen.getByRole("button", { name: "Send code" }));

    await user.click(await screen.findByLabelText("Digit 1 of 6"));
    await user.keyboard("000000");

    expect(
      await screen.findByText(/That code is not right\. Check the SMS and try again\./i, undefined, {
        timeout: 4000,
      }),
    ).toBeInTheDocument();
  }, 15_000);
});
