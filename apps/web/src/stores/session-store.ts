"use client";

import { create } from "zustand";
import {
  sessionUserPreview,
  type Profile,
  type Role,
  type User,
  type WorkspaceRole,
} from "@proximart/shared";
import type { AuthAccount } from "@proximart/shared";

/**
 * Fake session, signed out by default.
 *
 * This is the seam the real Supabase auth will replace: signIn() will call
 * supabase.auth.signInWithOtp(), the shapes below are already the Profile and
 * User contract from packages/shared, and nothing else in the app reads a
 * token directly.
 */
type SessionState = {
  role: Role;
  /** Workspaces this identity may open — drives the role switcher. */
  workspaces: WorkspaceRole[];
  user: User | null;
  profile: Profile | null;
  isAuthenticated: boolean;
  /** True once the persisted session has been read on the client. */
  hydrated: boolean;
  /**
   * Mirrors a session that the auth repo already authenticated. The repo owns
   * the token; this store only answers "who is looking at the screen".
   */
  signInWithAccount: (account: AuthAccount) => void;
  markHydrated: () => void;
  /** Dev-only preview switch. Also used by the sign-in form. */
  setPreviewRole: (role: Role) => void;
  signInAs: (role: Role) => void;
  signUp: (input: { fullName: string; phone: string }) => void;
  signOut: () => void;
};

const DEMO_IDS: Record<Exclude<Role, "visitor">, string> = {
  customer: "99999999-9999-4999-8999-999999999901",
  professional: "99999999-9999-4999-8999-999999999902",
  vendor: "99999999-9999-4999-8999-999999999903",
  rental_owner: "99999999-9999-4999-8999-999999999905",
  space_owner: "99999999-9999-4999-8999-999999999906",
  business_owner: "99999999-9999-4999-8999-999999999907",
  admin: "99999999-9999-4999-8999-999999999904",
};

/**
 * Which workspaces each demo identity can open.
 *
 * The brief is explicit that the switcher shows only the roles the user has, so
 * this is real state, not a UI toggle dressed up as one. The customer account
 * carries a couple of seller hats because that is the common shape in Calabar:
 * a tailor who also sells fabric. Admin has no seller tools.
 */
const DEMO_WORKSPACES: Record<Exclude<Role, "visitor">, WorkspaceRole[]> = {
  customer: ["customer"],
  professional: ["customer", "professional"],
  vendor: ["customer", "vendor", "business_owner"],
  rental_owner: ["customer", "rental_owner"],
  space_owner: ["customer", "space_owner"],
  business_owner: ["customer", "business_owner"],
  admin: ["customer"],
};

const AREAS = {
  calabar: "0a000001-0000-4000-8000-000000000001",
  uyo: "0b000001-0000-4000-8000-000000000001",
};

const CITIES = {
  calabar: "11111111-1111-4111-8111-111111111111",
  uyo: "22222222-2222-4222-8222-222222222222",
};

function buildIdentity(role: Exclude<Role, "visitor">): { user: User; profile: Profile } {
  const preview = sessionUserPreview[role];
  const id = DEMO_IDS[role];
  const phone =
    role === "vendor" ? "08037654321" : role === "admin" ? "08099887766" : "08031234567";

  return {
    user: {
      id,
      phone,
      email: `${preview.full_name.split(" ")[0]!.toLowerCase()}@proximart.demo`,
      full_name: preview.full_name,
      avatar_url: null,
      role,
      created_at: "2025-03-04T10:00:00.000Z",
    },
    profile: {
      id,
      user_id: id,
      display_name: preview.full_name,
      bio: preview.blurb,
      city_id: CITIES.calabar,
      area_id: AREAS.calabar,
      avatar_url: null,
      verification:
        role === "customer" ? ["phone", "identity"] : ["phone", "identity", "business", "payout"],
      integrity_score: role === "customer" ? 74 : 88,
      rating: role === "customer" ? 4.8 : 4.9,
      review_count: role === "customer" ? 6 : 42,
      joined_at: "2025-03-04T10:00:00.000Z",
    },
  };
}

export const useSessionStore = create<SessionState>()((set) => ({
  role: "visitor",
  workspaces: [],
  user: null,
  profile: null,
  isAuthenticated: false,
  hydrated: false,

  signInWithAccount: (account) => {
    const city = account.city_slug ?? "calabar";
    const cityId = CITIES[city];
    const areaId = AREAS[city];
    set({
      role: account.role,
      workspaces: DEMO_WORKSPACES[account.role],
      isAuthenticated: true,
      hydrated: true,
      user: {
        id: account.id,
        // The shared User contract predates email-first accounts; a phone-only
        // signup still has to satisfy it.
        phone: account.phone ?? "",
        email: account.email,
        full_name: account.full_name,
        avatar_url: null,
        role: account.role,
        created_at: account.created_at,
      },
      profile: {
        id: account.id,
        user_id: account.id,
        display_name: account.full_name || "Proximart member",
        bio: "",
        city_id: cityId,
        area_id: areaId,
        avatar_url: null,
        // A new account has proved its phone and nothing more. The Integrity
        // Score reflects that: nobody is "Excellent" on day one.
        verification: ["phone"],
        integrity_score: 42,
        rating: 0,
        review_count: 0,
        joined_at: account.created_at,
      },
    });
  },

  markHydrated: () => set({ hydrated: true }),

  setPreviewRole: (role) => {
    if (role === "visitor") {
      set({ role: "visitor", workspaces: [], user: null, profile: null, isAuthenticated: false });
      return;
    }
    const { user, profile } = buildIdentity(role);
    set({
      role,
      workspaces: DEMO_WORKSPACES[role],
      user,
      profile,
      isAuthenticated: true,
    });
  },

  signInAs: (role) => {
    if (role === "visitor") {
      set({ role: "visitor", workspaces: [], user: null, profile: null, isAuthenticated: false });
      return;
    }
    const { user, profile } = buildIdentity(role);
    set({
      role,
      workspaces: DEMO_WORKSPACES[role],
      user,
      profile,
      isAuthenticated: true,
    });
  },

  signUp: ({ fullName, phone }) => {
    const { user, profile } = buildIdentity("customer");
    set({
      role: "customer",
      workspaces: DEMO_WORKSPACES.customer,
      isAuthenticated: true,
      user: {
        ...user,
        full_name: fullName,
        phone,
        email: null,
        created_at: new Date().toISOString(),
      },
      profile: {
        ...profile,
        display_name: fullName,
        // A brand-new account starts with a phone check only, and the score
        // reflects that: new accounts are not "Excellent" on day one.
        verification: ["phone"],
        integrity_score: 42,
        rating: 0,
        review_count: 0,
        joined_at: new Date().toISOString(),
      },
    });
  },

  signOut: () =>
    set({ role: "visitor", workspaces: [], user: null, profile: null, isAuthenticated: false }),
}));
