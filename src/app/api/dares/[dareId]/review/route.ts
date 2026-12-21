import "server-only";
import { NextResponse } from "next/server";

/**
 * Compatibility endpoint for old installs. Proof submission is now the
 * terminal Dare action, so this endpoint must never mutate workflow state.
 */
export async function POST() {
  return NextResponse.json(
    { error: "dare_review_retired", message: "Proof submission now completes a Dare." },
    { status: 410 },
  );
}
