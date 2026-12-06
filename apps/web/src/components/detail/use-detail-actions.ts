"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@proximart/ui";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { useShare } from "@/lib/use-share";
import { useUiStore } from "@/stores/ui-store";

type Kind = "professional" | "item" | "rental" | "space" | "place" | "store";

/**
 * Everything a detail page can do, in one place.
 *
 * The rules are the same for all six verticals: browsing is open, saving,
 * messaging, quoting, renting and reporting need an account, and the sign-in
 * sheet carries the sentence that explains why.
 */
export function useDetailActions({
  kind,
  id,
  name,
  href,
}: {
  kind: Kind;
  id: string;
  name: string;
  href: string;
}) {
  const router = useRouter();
  const requireAuth = useRequireAuth();
  const share = useShare();
  const savedIds = useUiStore((state) => state.savedIds);
  const toggleSave = useUiStore((state) => state.toggleSaved);
  const [announcement, setAnnouncement] = useState("");

  const saved = savedIds.includes(id);

  const onShare = useCallback(() => {
    void share({
      title: name,
      text:
        kind === "professional"
          ? `${name} on Proximart — verified, reviewed and priced in naira.`
          : `${name} on Proximart`,
      url: href,
    });
  }, [href, kind, name, share]);

  const onToggleSave = useCallback(() => {
    requireAuth({ type: "save", target: name, targetId: id }, () => {
      toggleSave(id);
      setAnnouncement(saved ? `${name} removed from saved` : `${name} saved`);
      toast.success(saved ? "Removed from saved" : "Saved", {
        description: saved ? "You can save it again any time." : "It is in your account, under Saved.",
      });
    });
  }, [id, name, requireAuth, saved, toggleSave]);

  const onChat = useCallback(() => {
    requireAuth({ type: "chat", target: name, targetId: id }, () => {
      router.push(`/chat/new?kind=${kind}&id=${encodeURIComponent(id)}&name=${encodeURIComponent(name)}`);
    });
  }, [id, kind, name, requireAuth, router]);

  const onRequestQuote = useCallback(
    (what?: string) => {
      requireAuth({ type: "request_quote", target: name, targetId: id }, () => {
        const params = new URLSearchParams({ provider: id, name });
        if (what) params.set("service", what);
        router.push(`/activity/requests/new?${params.toString()}`);
      });
    },
    [id, name, requireAuth, router],
  );

  const onRent = useCallback(() => {
    requireAuth({ type: "rent", target: name, targetId: id }, () => {
      toast.success("Request sent to the owner", {
        description: "In this build the request is mocked; the real one creates a booking request.",
      });
    });
  }, [id, name, requireAuth]);

  const onReserve = useCallback(() => {
    requireAuth({ type: "reserve", target: name, targetId: id }, () => {
      toast.success("Booking request sent", {
        description: "The host has 24 hours to accept. You pay only after acceptance.",
      });
    });
  }, [id, name, requireAuth]);

  const onMakeOffer = useCallback(() => {
    requireAuth({ type: "make_offer", target: name, targetId: id }, () => {
      toast.info("Write your offer in the chat", {
        description: "Offers go through Proximart so both sides have the same record.",
      });
      router.push(`/chat/new?kind=${kind}&id=${encodeURIComponent(id)}&name=${encodeURIComponent(name)}`);
    });
  }, [id, kind, name, requireAuth, router]);

  const onBuyNow = useCallback(() => {
    requireAuth({ type: "checkout", target: name, targetId: id }, () => {
      router.push("/cart");
    });
  }, [id, name, requireAuth, router]);

  const onFollow = useCallback(() => {
    requireAuth({ type: "follow", target: name, targetId: id }, () => {
      toast.success("Following", { description: "New products from this store appear in your home feed." });
    });
  }, [id, name, requireAuth]);

  const onClaim = useCallback(() => {
    toast.success("Claim request sent", {
      description: "We check ownership by phone. You will hear back within two working days.",
    });
  }, []);

  const onSuggestEdit = useCallback(() => {
    toast.success("Suggestion received", {
      description: "A person checks every edit before it appears.",
    });
  }, []);

  const onReport = useCallback(() => {
    requireAuth({ type: "report", target: name, targetId: id }, () => {
      toast.success("Report received", {
        description: "Our trust team reads every report. Nothing is removed automatically.",
      });
    });
  }, [id, name, requireAuth]);

  return {
    saved,
    announcement,
    share: onShare,
    toggleSave: onToggleSave,
    chat: onChat,
    requestQuote: onRequestQuote,
    rent: onRent,
    reserve: onReserve,
    makeOffer: onMakeOffer,
    buyNow: onBuyNow,
    follow: onFollow,
    claim: onClaim,
    suggestEdit: onSuggestEdit,
    report: onReport,
  };
}
