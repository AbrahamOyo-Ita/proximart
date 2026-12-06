"use client";

import { create } from "zustand";
import type { AdminCity, StaffRole } from "@proximart/shared";

/**
 * Which staff role the console is previewing.
 *
 * This stands in for the role claim the real session will carry. The dev toggle
 * writes it, and every screen asks it before rendering an action — the UI never
 * shows a control the role cannot use.
 */
type AdminState = {
  staffRole: StaffRole;
  city: AdminCity | null;
  setStaffRole: (role: StaffRole) => void;
  setCity: (city: AdminCity | null) => void;
};

export const useAdminStore = create<AdminState>()((set) => ({
  staffRole: "admin",
  city: null,
  setStaffRole: (staffRole) => set({ staffRole }),
  setCity: (city) => set({ city }),
}));
