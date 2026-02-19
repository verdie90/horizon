import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { PLAN_PRICES } from "@/lib/constants/plans";
import { generateInvoiceNumber } from "@/lib/utils";
import { SubscriptionPlan } from "@/lib/types";

// Midtrans - ONLY server-side, never expose to client
const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY!;
const MIDTRANS_IS_PRODUCTION = process.env.MIDTRANS_IS_PRODUCTION === "true";
const BASE_URL = MIDTRANS_IS_PRODUCTION
  ? "https://app.midtrans.com/snap/v1/transactions"
  : "https://app.sandbox.midtrans.com/snap/v1/transactions";

export async function POST(request: NextRequest) {
  try {
    // Verify token
    const authHeader = request.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const idToken = authHeader.slice(7);
    let decodedToken;
    try {
      decodedToken = await adminAuth.verifyIdToken(idToken);
    } catch {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const { plan, billingCycle } = await request.json() as {
      plan: SubscriptionPlan;
      billingCycle: "monthly" | "annual";
    };

    if (!plan || !billingCycle) {
      return NextResponse.json({ error: "Missing plan or billingCycle" }, { status: 400 });
    }

    // Get user data
    const userDoc = await adminDb.collection("users").doc(decodedToken.uid).get();
    if (!userDoc.exists) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    const userData = userDoc.data()!;

    // Calculate amount
    const amount = PLAN_PRICES[plan][billingCycle];
    if (amount === 0) {
      return NextResponse.json({ error: "Cannot process free plan" }, { status: 400 });
    }

    const orderId = `ORDER-${Date.now()}-${decodedToken.uid.slice(0, 8)}`;
    const invoiceNumber = generateInvoiceNumber();

    // Create Midtrans Snap token
    const snapBody = {
      transaction_details: {
        order_id: orderId,
        gross_amount: amount,
      },
      customer_details: {
        first_name: userData.displayName || "User",
        email: userData.email,
      },
      item_details: [
        {
          id: `plan-${plan}-${billingCycle}`,
          price: amount,
          quantity: 1,
          name: `Horizon ${plan.charAt(0).toUpperCase() + plan.slice(1)} - ${billingCycle === "monthly" ? "Bulanan" : "Tahunan"}`,
        },
      ],
      callbacks: {
        finish: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/billing?status=success`,
        error: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/billing?status=error`,
        pending: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/billing?status=pending`,
      },
      metadata: {
        tenantId: userData.tenantId,
        userId: decodedToken.uid,
        plan,
        billingCycle,
        invoiceNumber,
      },
    };

    const base64Key = Buffer.from(`${MIDTRANS_SERVER_KEY}:`).toString("base64");
    const midtransResponse = await fetch(BASE_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Basic ${base64Key}`,
      },
      body: JSON.stringify(snapBody),
    });

    if (!midtransResponse.ok) {
      const err = await midtransResponse.json();
      console.error("Midtrans error:", err);
      return NextResponse.json({ error: "Payment gateway error" }, { status: 500 });
    }

    const { token, redirect_url } = await midtransResponse.json();

    // Store pending order in Firestore
    await adminDb.collection("pendingOrders").doc(orderId).set({
      orderId,
      tenantId: userData.tenantId,
      userId: decodedToken.uid,
      plan,
      billingCycle,
      amount,
      invoiceNumber,
      status: "pending",
      snapToken: token,
      createdAt: new Date(),
    });

    return NextResponse.json({ token, redirect_url, orderId });
  } catch (err) {
    console.error("Create token error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
