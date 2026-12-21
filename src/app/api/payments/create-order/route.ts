import { NextResponse } from "next/server";

interface CreateOrderBody {
  amountInr: number;
  receipt?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<CreateOrderBody>;
    const amountInr = Number(body.amountInr);
    if (!Number.isFinite(amountInr) || amountInr <= 0) {
      return NextResponse.json({ error: "Invalid payment amount." }, { status: 400 });
    }

    const amountPaise = Math.round(amountInr * 100);
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (keyId && keySecret) {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
      const res = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt: body.receipt || `rs_${Date.now()}`,
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        return NextResponse.json(
          { error: "Razorpay order creation failed.", detail: text },
          { status: 502 }
        );
      }

      const data = (await res.json()) as { id: string; amount: number; currency: string };
      return NextResponse.json({
        mode: "razorpay",
        keyId,
        orderId: data.id,
        amount: data.amount,
        currency: data.currency,
      });
    }

    // Clean sandbox simulation fallback when Razorpay test keys are omitted.
    return NextResponse.json({
      mode: "sandbox",
      keyId: "rzp_test_sandbox",
      orderId: `order_sandbox_${Date.now()}`,
      amount: amountPaise,
      currency: "INR",
    });
  } catch {
    return NextResponse.json({ error: "Unable to create payment order." }, { status: 500 });
  }
}
