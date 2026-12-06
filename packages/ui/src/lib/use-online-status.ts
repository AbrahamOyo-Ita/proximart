"use client";

import { useEffect, useState } from "react";

/**
 * navigator.onLine is only a hint (it reports true on a captive portal), so we
 * treat it as "definitely offline" when false and "probably online" when true.
 */
export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const update = () => setIsOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return isOnline;
}
