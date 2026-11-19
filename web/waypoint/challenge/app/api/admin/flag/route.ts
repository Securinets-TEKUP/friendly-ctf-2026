import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentUser();

  if (!session) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  if (session.role !== "admin") {
    return NextResponse.json({ error: "Admins only" }, { status: 403 });
  }

  return NextResponse.json({ message: process.env.RCTF_FLAG || "Securinets{WH3N_TRU5T_F4D35_ID3NT1TY_D1S4PP34R5}" });
}
