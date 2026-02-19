"use client";

import { useEffect, useState, useCallback } from "react";
import {
  collection,
  query,
  onSnapshot,
  orderBy,
  QueryConstraint,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  DocumentData,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/contexts/AuthContext";

// Generic realtime collection hook (tenant-scoped)
export function useTenantCollection<T extends DocumentData>(
  collectionName: string,
  extraConstraints: QueryConstraint[] = []
) {
  const { appUser } = useAuth();
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!appUser?.tenantId) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, "tenants", appUser.tenantId, collectionName),
      orderBy("createdAt", "desc"),
      ...extraConstraints
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as unknown as T[];
        setData(items);
        setLoading(false);
      },
      (err) => {
        console.error(`Error fetching ${collectionName}:`, err);
        setError(err.message);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [appUser?.tenantId, collectionName]);

  const add = useCallback(
    async (item: Omit<T, "id" | "createdAt" | "updatedAt" | "tenantId">) => {
      if (!appUser?.tenantId) throw new Error("No tenant");
      return addDoc(collection(db, "tenants", appUser.tenantId, collectionName), {
        ...item,
        tenantId: appUser.tenantId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    },
    [appUser?.tenantId, collectionName]
  );

  const update = useCallback(
    async (id: string, item: Partial<T>) => {
      if (!appUser?.tenantId) throw new Error("No tenant");
      return updateDoc(doc(db, "tenants", appUser.tenantId, collectionName, id), {
        ...item,
        updatedAt: serverTimestamp(),
      });
    },
    [appUser?.tenantId, collectionName]
  );

  const remove = useCallback(
    async (id: string) => {
      if (!appUser?.tenantId) throw new Error("No tenant");
      return deleteDoc(doc(db, "tenants", appUser.tenantId, collectionName, id));
    },
    [appUser?.tenantId, collectionName]
  );

  return { data, loading, error, add, update, remove };
}
