import { auth } from "@/lib/auth";
import { appendRows } from "@/lib/google/sheets";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { spreadsheetId, sheetName, values } = await request.json();

    if (!spreadsheetId || !values) {
      return NextResponse.json(
        { error: "spreadsheetId and values required" },
        { status: 400 }
      );
    }

    const accessToken = (session as unknown as Record<string, string>)
      .accessToken;
    const result = await appendRows(
      accessToken,
      spreadsheetId,
      sheetName || "Sheet1",
      values
    );

    return NextResponse.json({ success: true, result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
