import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { adminDb } from "@/lib/firebase/admin";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { generateInvoiceNumber } from "@/lib/utils";

const SERVER_KEY = process.env.MIDTRANS_SERVER_KEY!;

function verifySignature(orderId: string, statusCode: string, grossAmount: string, serverKey: string, receivedSignature: string): boolean {
  const hash = crypto
    .createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest("hex");
  return hash === receivedSignature;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status,
      metadata,
    } = body;

    // Verify Midtrans signature
    if (!verifySignature(order_id, status_code, gross_amount, SERVER_KEY, signature_key)) {
      console.error("Invalid Midtrans signature for order:", order_id);
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    // Get pending order
    const pendingOrderDoc = await adminDb.collection("pendingOrders").doc(order_id).get();
    if (!pendingOrderDoc.exists) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const orderData = pendingOrderDoc.data()!;
    const { tenantId, userId, plan, billingCycle, amount, invoiceNumber } = orderData;

    const isSuccess = transaction_status === "capture" && fraud_status === "accept"
      || transaction_status === "settlement";

    const isFailed = ["cancel", "deny", "expire", "failure"].includes(transaction_status);
    const isPending = transaction_status === "pending";

    if (isSuccess) {
      const now = new Date();
      const periodEnd = new Date(now);
      if (billingCycle === "monthly") {
        periodEnd.setMonth(periodEnd.getMonth() + 1);
      } else {
        periodEnd.setFullYear(periodEnd.getFullYear() + 1);
      }

      const batch = adminDb.batch();

      // Update tenant subscription
      batch.update(adminDb.collection("tenants").doc(tenantId), {
        plan,
        subscriptionStatus: "active",
        subscriptionExpiresAt: Timestamp.fromDate(periodEnd),
        updatedAt: FieldValue.serverTimestamp(),
      });

      // Create subscription record
      const subRef = adminDb.collection("subscriptions").doc();
      batch.set(subRef, {
        tenantId,
        plan,
        status: "active",
        midtransOrderId: order_id,
        midtransTransactionId: body.transaction_id,
        amount: parseFloat(gross_amount),
        currency: "IDR",
        billingCycle,
        autoRenew: true,
        currentPeriodStart: Timestamp.fromDate(now),
        currentPeriodEnd: Timestamp.fromDate(periodEnd),
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      // Generate invoice
      const invoiceRef = adminDb.collection("invoices").doc();
      batch.set(invoiceRef, {
        tenantId,
        subscriptionId: subRef.id,
        invoiceNumber: invoiceNumber || generateInvoiceNumber(),
        amount: parseFloat(gross_amount),
        currency: "IDR",
        status: "paid",
        paidAt: Timestamp.fromDate(now),
        items: [
          {
            description: `Horizon ${plan} - ${billingCycle === "monthly" ? "Bulanan" : "Tahunan"}`,
            quantity: 1,
            unitPrice: parseFloat(gross_amount),
            total: parseFloat(gross_amount),
          },
        ],
        createdAt: FieldValue.serverTimestamp(),
      });

      // Create in-app notification
      const notifRef = adminDb.collection("notifications").doc();
      batch.set(notifRef, {
        tenantId,
        userId,
        title: "Pembayaran Berhasil! 🎉",
        message: `Langganan Horizon ${plan.charAt(0).toUpperCase() + plan.slice(1)} Anda telah aktif.`,
        type: "success",
        isRead: false,
        createdAt: FieldValue.serverTimestamp(),
      });

      // Update pending order
      batch.update(adminDb.collection("pendingOrders").doc(order_id), {
        status: "success",
        processedAt: FieldValue.serverTimestamp(),
      });

      await batch.commit();
    } else if (isFailed) {
      await adminDb.collection("pendingOrders").doc(order_id).update({
        status: "failed",
        processedAt: FieldValue.serverTimestamp(),
      });

      // Notify user
      await adminDb.collection("notifications").add({
        tenantId,
        userId,
        title: "Pembayaran Gagal",
        message: `Transaksi untuk order ${order_id} gagal. Silakan coba lagi.`,
        type: "error",
        isRead: false,
        createdAt: FieldValue.serverTimestamp(),
      });
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Webhook error:", err);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
