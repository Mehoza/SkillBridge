import { NextResponse } from "next/server";

export async function POST() {
  // TODO: Verify Stripe webhook signature and update payment/request status.
  return NextResponse.json({ received: true });
}
