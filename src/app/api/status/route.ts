import { NextResponse } from "next/server";
import { getSwapStatus } from "@/lib/intents";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const depositAddress = searchParams.get("depositAddress");
    if (!depositAddress) {
      return NextResponse.json(
        { error: "depositAddress query param is required" },
        { status: 400 },
      );
    }

    const status = await getSwapStatus(depositAddress);
    return NextResponse.json(status);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Status check failed" },
      { status: 500 },
    );
  }
}
