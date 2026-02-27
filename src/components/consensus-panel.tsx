"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MODELS, getModelById } from "@/lib/models";
import type { ModelResponse } from "@/lib/types";

interface ConsensusPanelProps {
  prompt: string;
  responses: ModelResponse[];
  apiKey: string;
}

function buildSynthesizePrompt(
  prompt: string,
  responses: { modelId: string; text: string }[]
) {
  const responsesText = responses
    .map((r) => {
      const model = getModelById(r.modelId);
      return `### ${model?.name ?? r.modelId}\n${r.text}`;
    })
    .join("\n\n---\n\n");

  return `You are a synthesis expert. Multiple AI models were asked the same question. Your job is to create a single, unified, comprehensive answer that combines the best insights from all responses.

## Original Prompt
${prompt}

## Model Responses
${responsesText}

## Instructions
Synthesize these responses into one clear, comprehensive answer. Combine unique insights, resolve any contradictions by favoring the most well-reasoned arguments, and produce the best possible unified response. Do not attribute ideas to specific models — just produce the best answer.`;
}

function buildJudgePrompt(
  prompt: string,
  responses: { modelId: string; text: string }[]
) {
  const responsesText = responses
    .map((r, i) => {
      const model = getModelById(r.modelId);
      return `### Response ${i + 1}: ${model?.name ?? r.modelId}\n${r.text}`;
    })
    .join("\n\n---\n\n");

  return `You are an expert judge evaluating AI model responses. Multiple models were asked the same question. Rank them from best to worst and explain your reasoning.

## Original Prompt
${prompt}

## Model Responses
${responsesText}

## Instructions
1. Rank all responses from best to worst
2. For each response, provide:
   - A score out of 10
   - Key strengths
   - Key weaknesses
3. Declare an overall winner with a brief justification
4. Use a clear, structured format with headers`;
}

export function ConsensusPanel({
  prompt,
  responses,
  apiKey,
}: ConsensusPanelProps) {
  const [mode, setMode] = useState<"synthesize" | "judge">("synthesize");
  const [selectedModel, setSelectedModel] = useState(MODELS[0].id);
  const [result, setResult] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "streaming" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const completedResponses = responses.filter(
    (r) => r.status === "done" && r.text
  );

  async function handleBuildConsensus() {
    if (completedResponses.length < 2) return;

    setResult("");
    setStatus("loading");
    setError("");

    const responsesForPrompt = completedResponses.map((r) => ({
      modelId: r.modelId,
      text: r.text,
    }));

    const metaPrompt =
      mode === "synthesize"
        ? buildSynthesizePrompt(prompt, responsesForPrompt)
        : buildJudgePrompt(prompt, responsesForPrompt);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-openrouter-key": apiKey,
        },
        body: JSON.stringify({
          model: selectedModel,
          messages: [{ role: "user", content: metaPrompt }],
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        setStatus("error");
        setError(`API error ${res.status}: ${errText}`);
        return;
      }

      setStatus("streaming");
      const reader = res.body?.getReader();
      if (!reader) {
        setStatus("error");
        setError("No response body");
        return;
      }

      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith("data: ")) continue;

          const data = trimmed.slice(6);
          if (data === "[DONE]") continue;

          try {
            const parsed = JSON.parse(data);
            if (parsed.content) {
              accumulated += parsed.content;
              setResult(accumulated);
            }
            if (parsed.error) {
              setStatus("error");
              setError(parsed.error);
              return;
            }
          } catch {
            // skip
          }
        }
      }

      setStatus("done");
    } catch (err) {
      setStatus("error");
      setError(String(err));
    }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const consensusModelName = getModelById(selectedModel)?.name ?? selectedModel;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Build Consensus</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Tabs
          value={mode}
          onValueChange={(v) => setMode(v as "synthesize" | "judge")}
        >
          <TabsList className="w-full">
            <TabsTrigger value="synthesize" className="flex-1">
              Synthesize
            </TabsTrigger>
            <TabsTrigger value="judge" className="flex-1">
              Judge &amp; Rank
            </TabsTrigger>
          </TabsList>
          <TabsContent value="synthesize" className="text-sm text-muted-foreground mt-2">
            Merge all responses into one unified, comprehensive answer.
          </TabsContent>
          <TabsContent value="judge" className="text-sm text-muted-foreground mt-2">
            Evaluate and rank each response with scores and analysis.
          </TabsContent>
        </Tabs>

        <div className="space-y-2">
          <label className="text-sm font-medium">Consensus Model</label>
          <Select value={selectedModel} onValueChange={setSelectedModel}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MODELS.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name} ({m.provider})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          onClick={handleBuildConsensus}
          disabled={completedResponses.length < 2 || status === "loading" || status === "streaming"}
          className="w-full"
        >
          {status === "loading" || status === "streaming" ? (
            <>
              <svg
                className="mr-2 h-4 w-4 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              {mode === "synthesize" ? "Synthesizing..." : "Judging..."}
            </>
          ) : (
            <>
              {mode === "synthesize"
                ? "Synthesize Responses"
                : "Judge & Rank Responses"}
            </>
          )}
        </Button>

        {completedResponses.length < 2 && (
          <p className="text-xs text-muted-foreground">
            Need at least 2 completed responses to build consensus.
          </p>
        )}

        {status === "error" && (
          <p className="text-sm text-destructive">{error}</p>
        )}

        {(status === "streaming" || status === "done") && result && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">
                  {mode === "synthesize" ? "Synthesis" : "Judgment"} by{" "}
                  {consensusModelName}
                </span>
                {status === "streaming" && (
                  <Badge variant="secondary" className="text-xs animate-pulse">
                    Streaming
                  </Badge>
                )}
              </div>
              {status === "done" && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs h-7"
                  onClick={handleCopy}
                >
                  {copied ? "Copied!" : "Copy"}
                </Button>
              )}
            </div>
            <div className="rounded-lg border bg-muted/50 p-4">
              <div className="prose prose-sm dark:prose-invert max-w-none text-sm leading-relaxed">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {result}
                </ReactMarkdown>
                {status === "streaming" && (
                  <span className="inline-block w-1.5 h-4 bg-foreground/70 animate-pulse ml-0.5 align-text-bottom" />
                )}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
