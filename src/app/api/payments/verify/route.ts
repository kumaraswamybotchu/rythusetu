import crypto from "crypto";
import { NextResponse } from "next/server";

interface VerifyBody {
  mode?: "razorpay" | "sandbox";
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<VerifyBody>;
    if (!body.razorpay_order_id || !body.razorpay_payment_id) {
      return NextResponse.json({ verified: false, error: "Missing payment IDs." }, { status: 400 });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (body.mode === "sandbox" || !keySecret) {
      return NextResponse.json({
        verified: true,
        mode: "sandbox",
        orderId: body.razorpay_order_id,
        paymentId: body.razorpay_payment_id,
      });
    }

    if (!body.razorpay_signature) {
      return NextResponse.json({ verified: false, error: "Missing signature." }, { status: 400 });
    }

    const expected = crypto
      .createHmac("sha256", keySecret)
      .update(`${body.razorpay_order_id}|${body.razorpay_payment_id}`)
      .digest("hex");

    const isValid = expected === body.razorpay_signature;
    if (!isValid) {
      return NextResponse.json({ verified: false, error: "Signature mismatch." }, { status: 400 });
    }

    return NextResponse.json({
      verified: true,
      mode: "razorpay",
      orderId: body.razorpay_order_id,
      paymentId: body.razorpay_payment_id,
    });
  } catch {
    return NextResponse.json({ verified: false, error: "Verification failed." }, { status: 500 });
  }
}
