import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";

const WA_API_VERSION = "v19.0";
const WA_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID!;
const WA_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN!;

interface SendMessagePayload {
  to: string;
  message: string;
  contactId?: string;
  templateName?: string;
  templateLanguage?: string;
  templateComponents?: unknown[];
}

export async function POST(request: NextRequest) {
  try {
    // Auth check
    const authHeader = request.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let decodedToken;
    try {
      decodedToken = await adminAuth.verifyIdToken(authHeader.slice(7));
    } catch {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    // Check user permissions
    const userDoc = await adminDb.collection("users").doc(decodedToken.uid).get();
    if (!userDoc.exists) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const userData = userDoc.data()!;
    if (!userData.permissions?.includes("whatsapp:send")) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    // Check plan - WhatsApp requires starter+
    const tenantDoc = await adminDb.collection("tenants").doc(userData.tenantId).get();
    const tenantData = tenantDoc.data()!;
    if (["free"].includes(tenantData.plan)) {
      return NextResponse.json({ error: "WhatsApp not available on free plan" }, { status: 403 });
    }

    const payload: SendMessagePayload = await request.json();
    const { to, message, contactId, templateName, templateLanguage, templateComponents } = payload;

    if (!to || (!message && !templateName)) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Normalize phone number (ensure E.164 format)
    const phone = to.startsWith("+") ? to.slice(1) : to.startsWith("0") ? "62" + to.slice(1) : to;

    // Build WhatsApp API payload
    let waPayload: Record<string, unknown>;

    if (templateName) {
      // Template message
      waPayload = {
        messaging_product: "whatsapp",
        to: phone,
        type: "template",
        template: {
          name: templateName,
          language: { code: templateLanguage || "id" },
          components: templateComponents || [],
        },
      };
    } else {
      // Text message
      waPayload = {
        messaging_product: "whatsapp",
        to: phone,
        type: "text",
        text: { body: message, preview_url: false },
      };
    }

    const waResponse = await fetch(
      `https://graph.facebook.com/${WA_API_VERSION}/${WA_PHONE_NUMBER_ID}/messages`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${WA_ACCESS_TOKEN}`,
        },
        body: JSON.stringify(waPayload),
      }
    );

    const waData = await waResponse.json();

    if (!waResponse.ok) {
      console.error("WhatsApp API error:", waData);
      return NextResponse.json({ error: waData.error?.message || "WhatsApp API error" }, { status: 500 });
    }

    // Log the message
    await adminDb.collection("whatsappLogs").add({
      tenantId: userData.tenantId,
      userId: decodedToken.uid,
      contactId: contactId || null,
      to: phone,
      message: message || `Template: ${templateName}`,
      messageId: waData.messages?.[0]?.id,
      status: "sent",
      createdAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      messageId: waData.messages?.[0]?.id,
    });
  } catch (err) {
    console.error("WhatsApp send error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
