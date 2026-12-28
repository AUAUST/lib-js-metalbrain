// @barrel operations
export { answerHook } from "#metalbrain/claude/hooks/operations/answerHook.ts";
export { checkThoroughness } from "#metalbrain/claude/hooks/operations/checkThoroughness.ts";
export { explainHookFailure } from "#metalbrain/claude/hooks/operations/explainHookFailure.ts";
export { logToolCall } from "#metalbrain/claude/hooks/operations/logToolCall.ts";
export { readFirstPrompt } from "#metalbrain/claude/hooks/operations/readFirstPrompt.ts";
export { readHookPayload } from "#metalbrain/claude/hooks/operations/readHookPayload.ts";
export { readIssuingMessage } from "#metalbrain/claude/hooks/operations/readIssuingMessage.ts";
export { readLatestContext } from "#metalbrain/claude/hooks/operations/readLatestContext.ts";
export { recordCallStart } from "#metalbrain/claude/hooks/operations/recordCallStart.ts";
export { recordHookCall } from "#metalbrain/claude/hooks/operations/recordHookCall.ts";
export { scanTranscriptTail } from "#metalbrain/claude/hooks/operations/scanTranscriptTail.ts";
export { shareReport } from "#metalbrain/claude/hooks/operations/shareReport.ts";
export { takeHookNotices } from "#metalbrain/claude/hooks/operations/takeHookNotices.ts";
export { toFailOpenOutput } from "#metalbrain/claude/hooks/operations/toFailOpenOutput.ts";
// @end

// @barrel utils
export { findIssuingMessage } from "#metalbrain/claude/hooks/utils/findIssuingMessage.ts";
export { isPathSegment } from "#metalbrain/claude/hooks/utils/isPathSegment.ts";
export { parseAssistantMessages } from "#metalbrain/claude/hooks/utils/parseAssistantMessages.ts";
export { parseHookOrigin } from "#metalbrain/claude/hooks/utils/parseHookOrigin.ts";
export { parseToolPayload } from "#metalbrain/claude/hooks/utils/parseToolPayload.ts";
export { parseTranscriptLine } from "#metalbrain/claude/hooks/utils/parseTranscriptLine.ts";
export { readPromptText } from "#metalbrain/claude/hooks/utils/readPromptText.ts";
export { resolveStartFile } from "#metalbrain/claude/hooks/utils/resolveStartFile.ts";
export { resolveTranscript } from "#metalbrain/claude/hooks/utils/resolveTranscript.ts";
export { toHookOutput } from "#metalbrain/claude/hooks/utils/toHookOutput.ts";
// @end
