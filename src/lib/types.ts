export interface ModelResponse {
  modelId: string;
  text: string;
  status: "loading" | "streaming" | "done" | "error";
  error?: string;
  latencyMs?: number;
  tokenCount?: number;
  startTime?: number;
}

export interface ConsensusRequest {
  mode: "synthesize" | "judge";
  modelId: string;
  prompt: string;
  responses: { modelId: string; text: string }[];
}
