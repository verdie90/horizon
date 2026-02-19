"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db, googleProvider } from "@/lib/firebase/client";
import { AppUser, Tenant } from "@/lib/types";

interface AuthContextType {
  user: User | null;
  appUser: AppUser | null;
  tenant: Tenant | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  sendVerificationEmail: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUserData = useCallback(async (firebaseUser: User) => {
    try {
      const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
      if (userDoc.exists()) {
        const userData = { uid: userDoc.id, ...userDoc.data() } as AppUser;
        setAppUser(userData);

        if (userData.tenantId) {
          const tenantDoc = await getDoc(doc(db, "tenants", userData.tenantId));
          if (tenantDoc.exists()) {
            setTenant({ id: tenantDoc.id, ...tenantDoc.data() } as Tenant);
          }
        }
      } else {
        // New user — create a Firestore record + a default tenant
        await createUserRecord(firebaseUser);
      }
    } catch (err) {
      console.error("Error fetching user data:", err);
    }
  }, []);

  const createUserRecord = async (firebaseUser: User) => {
    const tenantId = `tenant_${firebaseUser.uid}`;

    const newTenant: Omit<Tenant, "id"> = {
      name: firebaseUser.displayName || firebaseUser.email!.split("@")[0],
      slug: firebaseUser.uid,
      ownerId: firebaseUser.uid,
      plan: "free",
      subscriptionStatus: "trial",
      subscriptionExpiresAt: null,
      settings: {
        defaultLanguage: "id",
        timezone: "Asia/Jakarta",
        currency: "IDR",
        features: {},
      },
      createdAt: serverTimestamp() as never,
      updatedAt: serverTimestamp() as never,
    };

    await setDoc(doc(db, "tenants", tenantId), newTenant);

    // Create owner role
    const ownerRoleId = `role_owner_${tenantId}`;
    await setDoc(doc(db, "roles", ownerRoleId), {
      tenantId,
      name: "Super Admin",
      description: "Full access to all features",
      permissions: [
        "dashboard:view", "crm:leads:view", "crm:leads:create", "crm:leads:edit", "crm:leads:delete",
        "crm:contacts:view", "crm:contacts:create", "crm:contacts:edit", "crm:contacts:delete",
        "crm:deals:view", "crm:deals:create", "crm:deals:edit", "crm:deals:delete",
        "crm:pipeline:view", "crm:pipeline:manage", "whatsapp:send",
        "settings:website", "settings:users", "settings:roles", "settings:language",
        "settings:billing", "settings:backup", "notifications:view",
      ],
      isSystem: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const newAppUser: Omit<AppUser, "uid"> = {
      email: firebaseUser.email!,
      displayName: firebaseUser.displayName || firebaseUser.email!.split("@")[0],
      photoURL: firebaseUser.photoURL || "",
      tenantId,
      roleId: ownerRoleId,
      roleName: "Super Admin",
      permissions: [
        "dashboard:view", "crm:leads:view", "crm:leads:create", "crm:leads:edit", "crm:leads:delete",
        "crm:contacts:view", "crm:contacts:create", "crm:contacts:edit", "crm:contacts:delete",
        "crm:deals:view", "crm:deals:create", "crm:deals:edit", "crm:deals:delete",
        "crm:pipeline:view", "crm:pipeline:manage", "whatsapp:send",
        "settings:website", "settings:users", "settings:roles", "settings:language",
        "settings:billing", "settings:backup", "notifications:view",
      ],
      isEmailVerified: firebaseUser.emailVerified,
      lastLoginAt: serverTimestamp() as never,
      status: "active",
      language: "id",
      createdAt: serverTimestamp() as never,
      updatedAt: serverTimestamp() as never,
    };

    await setDoc(doc(db, "users", firebaseUser.uid), newAppUser);
    setAppUser({ uid: firebaseUser.uid, ...newAppUser });
    setTenant({ id: tenantId, ...newTenant });
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await fetchUserData(firebaseUser);
      } else {
        setAppUser(null);
        setTenant(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, [fetchUserData]);

  const login = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const register = async (email: string, password: string, name: string) => {
    const { user: newUser } = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(newUser, { displayName: name });
    await sendEmailVerification(newUser);
  };

  const loginWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const sendVerificationEmail = async () => {
    if (user) await sendEmailVerification(user);
  };

  const hasPermission = useCallback(
    (permission: string) => {
      if (!appUser) return false;
      if (appUser.roleName === "Super Admin") return true;
      return appUser.permissions.includes(permission);
    },
    [appUser]
  );

  const refreshUser = async () => {
    if (user) await fetchUserData(user);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        appUser,
        tenant,
        loading,
        login,
        register,
        loginWithGoogle,
        logout,
        resetPassword,
        sendVerificationEmail,
        hasPermission,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
