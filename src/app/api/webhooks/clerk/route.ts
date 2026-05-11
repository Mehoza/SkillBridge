import { NextResponse } from "next/server";

export async function POST() {
  // TODO: Verify Clerk webhook signature and sync users to Supabase.
  return NextResponse.json({ received: true });
}
