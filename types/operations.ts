export type OperationType = "extraction" | "generation" | "sync";
export type OperationStatus = "success" | "error" | "partial";

export interface OperationHistory {
  id: string;
  userId: string;
  type: OperationType;
  templateId?: string;
  sourceName?: string;
  destinationUrl?: string;
  dataSnapshot?: Record<string, string>;
  status: OperationStatus;
  errorMessage?: string;
  processingMs?: number;
  createdAt: Date;
}

export type LogLevel = "info" | "success" | "error" | "warning";

export interface LogEntry {
  id: string;
  timestamp: Date;
  level: LogLevel;
  message: string;
}
