import type { closeReasonParameters } from "#tools/planning/contract/constants";

export type CloseReason = keyof typeof closeReasonParameters;
