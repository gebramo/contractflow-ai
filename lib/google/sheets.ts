import { google } from "googleapis";

export async function getSheetData(
  accessToken: string,
  spreadsheetId: string,
  range?: string
) {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });

  const sheets = google.sheets({ version: "v4", auth });
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: range || "A:ZZ",
  });

  return response.data.values || [];
}

export async function appendRows(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  values: string[][]
) {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });

  const sheets = google.sheets({ version: "v4", auth });
  const response = await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${sheetName}!A:A`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values },
  });

  return response.data;
}
