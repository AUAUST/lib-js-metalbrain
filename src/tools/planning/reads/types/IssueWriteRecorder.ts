import type { IssueLocation } from "#tools/planning/contract";

export type IssueWriteRecorder = (location: IssueLocation) => void;
