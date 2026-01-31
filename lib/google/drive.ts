import { google } from "googleapis";
import { Readable } from "stream";

export async function uploadFile(
  accessToken: string,
  folderId: string,
  fileName: string,
  fileBuffer: Buffer,
  mimeType: string = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
) {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });

  const drive = google.drive({ version: "v3", auth });
  const response = await drive.files.create({
    requestBody: {
      name: fileName,
      parents: [folderId],
    },
    media: {
      mimeType,
      body: Readable.from(fileBuffer),
    },
    fields: "id,webViewLink",
  });

  return response.data;
}

export async function testDriveAccess(
  accessToken: string,
  folderId: string
): Promise<boolean> {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });

  const drive = google.drive({ version: "v3", auth });

  try {
    await drive.files.list({
      q: `'${folderId}' in parents`,
      pageSize: 1,
      fields: "files(id)",
    });
    return true;
  } catch {
    return false;
  }
}
