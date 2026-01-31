export interface UserConfig {
  id: string;
  userId: string;
  sheetUrl: string | null;
  sheetId: string | null;
  driveFolderUrl: string | null;
  driveFolderId: string | null;
  columnMapping: Record<string, string>;
  fileNamingTemplate: string;
}

export interface ColumnMapping {
  placeholder: string;
  column: string;
}
