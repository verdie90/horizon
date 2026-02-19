"use client";

import { useCallback } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/contexts/AuthContext";

export function useAnalytics() {
  const { user, appUser } = useAuth();

  const track = useCallback(
    async (event: string, properties: Record<string, unknown> = {}) => {
      if (!user?.uid || !appUser?.tenantId) return;
      try {
        await addDoc(collection(db, "analytics"), {
          tenantId: appUser.tenantId,
          userId: user.uid,
          event,
          properties,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.error("Analytics tracking error:", err);
      }
    },
    [user?.uid, appUser?.tenantId]
  );

  return { track };
}
