import { beforeEach, describe, expect, it } from "vitest";
import { SIGN_IN_BACK, SIGN_UP_BACK, signUpProgress, useAuthFlowStore } from "../auth-flow-store";

/**
 * The flow store is what makes "Back" safe: answers are never cleared on the way
 * back, and the free-text someone typed is still there when they return.
 */
const get = () => useAuthFlowStore.getState();

beforeEach(() => {
  get().reset();
  window.sessionStorage.clear();
});

describe("sign-up funnel", () => {
  it("starts at the method step with shopping preselected", () => {
    expect(get().signUpStep).toBe("method");
    expect(get().uses).toEqual(["find"]);
  });

  it("keeps the number when going back to change it", () => {
    get().go({ signUp: "phone" });
    get().set({ phone: "08031234567" });
    get().go({ signUp: "verify" });
    get().back();

    expect(get().signUpStep).toBe("method");
    expect(get().phone).toBe("08031234567");
  });

  it("treats verification as one-way — the code is already spent", () => {
    expect(SIGN_UP_BACK.verify).toBe("method");
    expect(SIGN_UP_BACK.success).toBeNull();
  });

  it("keeps the name and area when stepping back from the last question", () => {
    get().set({ firstName: "Ada", citySlug: "uyo", areaSlug: "gra" });
    get().go({ signUp: "uses" });
    get().back();

    expect(get().signUpStep).toBe("about");
    expect(get().firstName).toBe("Ada");
    expect(get().citySlug).toBe("uyo");
    expect(get().areaSlug).toBe("gra");
  });

  it("never lets 'find services and products' be removed", () => {
    get().toggleUse("find");
    expect(get().uses).toEqual(["find"]);
  });

  it("adds and removes the other answers", () => {
    get().toggleUse("sell_products");
    get().toggleUse("offer_services");
    expect(get().uses).toEqual(["find", "sell_products", "offer_services"]);
    get().toggleUse("sell_products");
    expect(get().uses).toEqual(["find", "offer_services"]);
  });

  it("switches to sign-in without losing the sign-up draft", () => {
    get().set({ firstName: "Ada" });
    get().go({ mode: "sign-in", signIn: "method", signUp: "method" });
    expect(get().mode).toBe("sign-in");
    expect(get().firstName).toBe("Ada");
  });
});

describe("sign-in funnel", () => {
  it("sends 'Forgot password' back to the email step, not the phone step", () => {
    expect(SIGN_IN_BACK["reset-email"]).toBe("email");
    expect(SIGN_IN_BACK["reset-password"]).toBe("reset-code");
  });

  it("remembers which method was used so 'Change number' says number", () => {
    get().go({ signIn: "phone", method: "phone" });
    expect(get().method).toBe("phone");
    get().go({ signIn: "email", method: "email" });
    expect(get().method).toBe("email");
  });
});

describe("signUpProgress", () => {
  it("starts empty and ends full", () => {
    expect(signUpProgress("method")).toBe(0);
    expect(signUpProgress("success")).toBe(1);
  });

  it("only ever moves forward through the steps", () => {
    const order = ["method", "phone", "verify", "about", "uses", "success"] as const;
    const values = order.map((step) => signUpProgress(step));
    for (let index = 1; index < values.length; index += 1) {
      expect(values[index]!).toBeGreaterThanOrEqual(values[index - 1]!);
    }
  });
});
