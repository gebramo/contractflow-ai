import { auth } from "@/lib/auth";
import { uploadFile, testDriveAccess } from "@/lib/google/drive";
import { NextRequest, NextResponse } from "next/server";

// Increase body size limit for DOCX uploads on Vercel
export const maxDuration = 30;
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const accessToken = (session as unknown as Record<string, string>)
    .accessToken;

  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const folderId = formData.get("folderId") as string | null;
  const fileName = formData.get("fileName") as string | null;

  if (!file || !folderId || !fileName) {
    return NextResponse.json(
      { error: "file, folderId, and fileName required" },
      { status: 400 }
    );
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await uploadFile(accessToken, folderId, fileName, buffer);

    return NextResponse.json({
      id: result.id,
      webViewLink: result.webViewLink,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const folderId = request.nextUrl.searchParams.get("folderId");
  const test = request.nextUrl.searchParams.get("test");

  if (test && folderId) {
    const accessToken = (session as unknown as Record<string, string>)
      .accessToken;
    const hasAccess = await testDriveAccess(accessToken, folderId);
    if (hasAccess) {
      return NextResponse.json({ success: true });
    }
    return NextResponse.json({ error: "No access" }, { status: 403 });
  }

  return NextResponse.json({ error: "folderId required" }, { status: 400 });
}
