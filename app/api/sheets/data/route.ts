import { auth } from "@/lib/auth";
import { getSheetData } from "@/lib/google/sheets";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const spreadsheetId = request.nextUrl.searchParams.get("spreadsheetId");
  if (!spreadsheetId) {
    return NextResponse.json(
      { error: "spreadsheetId required" },
      { status: 400 }
    );
  }

  try {
    const accessToken = (session as unknown as Record<string, string>)
      .accessToken;
    const values = await getSheetData(accessToken, spreadsheetId);

    if (!values || values.length === 0) {
      return NextResponse.json({ headers: [], rows: [] });
    }

    const headers = values[0] as string[];
    const rows = values.slice(1).map((row) => {
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = (row as string[])[i] || "";
      });
      return obj;
    });

    return NextResponse.json({ headers, rows });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
