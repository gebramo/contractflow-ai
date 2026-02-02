/**
 * Upload a file directly to Google Drive from the browser using the REST API.
 * Bypasses the server to avoid Vercel's 4.5MB body size limit.
 */
export async function uploadToDriveDirect(
  accessToken: string,
  folderId: string,
  fileName: string,
  blob: Blob
): Promise<{ id: string; webViewLink: string }> {
  const metadata = {
    name: fileName,
    parents: [folderId],
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  };

  // Use multipart upload (metadata + file in one request)
  const form = new FormData();
  form.append(
    "metadata",
    new Blob([JSON.stringify(metadata)], { type: "application/json" })
  );
  form.append("file", blob);

  const res = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink",
    {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    }
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Drive upload failed (${res.status}): ${err}`);
  }

  return res.json();
}
