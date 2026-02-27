"use client";

import { useState, useCallback } from "react";
import { ApiKeyInput } from "@/components/api-key-input";
import { ModelSelector } from "@/components/model-selector";
import { PromptInput } from "@/components/prompt-input";
import { ResponseGrid } from "@/components/response-grid";
import { ConsensusPanel } from "@/components/consensus-panel";
import { ThemeToggle } from "@/components/theme-toggle";
import { Separator } from "@/components/ui/separator";
import type { ModelResponse } from "@/lib/types";

export default function Home() {
  const [apiKey, setApiKey] = useState("");
  const [selectedModels, setSelectedModels] = useState<string[]>([]);
  const [responses, setResponses] = useState<ModelResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPrompt, setCurrentPrompt] = useState("");

  const handleKeyChange = useCallback((key: string) => {
    setApiKey(key);
  }, []);

  async function streamModel(modelId: string, prompt: string) {
    const startTime = Date.now();

    setResponses((prev) =>
      prev.map((r) =>
        r.modelId === modelId
          ? { ...r, status: "loading" as const, startTime }
          : r
      )
    );

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-openrouter-key": apiKey,
        },
        body: JSON.stringify({
          model: modelId,
          messages: [{ role: "user", content: prompt }],
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        setResponses((prev) =>
          prev.map((r) =>
            r.modelId === modelId
              ? {
                  ...r,
                  status: "error" as const,
                  error: `HTTP ${res.status}: ${errText.slice(0, 200)}`,
                }
              : r
          )
        );
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        setResponses((prev) =>
          prev.map((r) =>
            r.modelId === modelId
              ? { ...r, status: "error" as const, error: "No response body" }
              : r
          )
        );
        return;
      }

      setResponses((prev) =>
        prev.map((r) =>
          r.modelId === modelId
            ? { ...r, status: "streaming" as const }
            : r
        )
      );

      const decoder = new TextDecoder();
      let accumulated = "";
      let tokenCount = 0;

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
              setResponses((prev) =>
                prev.map((r) =>
                  r.modelId === modelId ? { ...r, text: accumulated } : r
                )
              );
            }
            if (parsed.usage) {
              tokenCount =
                parsed.usage.total_tokens ??
                parsed.usage.completion_tokens ??
                0;
            }
            if (parsed.error) {
              setResponses((prev) =>
                prev.map((r) =>
                  r.modelId === modelId
                    ? { ...r, status: "error" as const, error: parsed.error }
                    : r
                )
              );
              return;
            }
          } catch {
            // skip malformed chunks
          }
        }
      }

      const latencyMs = Date.now() - startTime;
      setResponses((prev) =>
        prev.map((r) =>
          r.modelId === modelId
            ? {
                ...r,
                status: "done" as const,
                latencyMs,
                tokenCount: tokenCount || undefined,
              }
            : r
        )
      );
    } catch (err) {
      setResponses((prev) =>
        prev.map((r) =>
          r.modelId === modelId
            ? { ...r, status: "error" as const, error: String(err) }
            : r
        )
      );
    }
  }

  async function handleSubmit(prompt: string) {
    if (!apiKey || selectedModels.length === 0) return;

    setCurrentPrompt(prompt);
    setLoading(true);

    const initial: ModelResponse[] = selectedModels.map((id) => ({
      modelId: id,
      text: "",
      status: "loading",
    }));
    setResponses(initial);

    // Fire all requests in parallel
    const promises = selectedModels.map((modelId) =>
      streamModel(modelId, prompt)
    );

    await Promise.allSettled(promises);
    setLoading(false);
  }

  const hasResponses = responses.length > 0;
  const allDone = responses.every(
    (r) => r.status === "done" || r.status === "error"
  );

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold tracking-tight">LLM Arena</h1>
            <span className="text-xs text-muted-foreground">
              Multi-model comparison
            </span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <div className="flex-1 container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
          {/* Sidebar */}
          <aside className="space-y-6">
            <ApiKeyInput onKeyChange={handleKeyChange} />
            <Separator />
            <ModelSelector
              selected={selectedModels}
              onChange={setSelectedModels}
            />
          </aside>

          {/* Main content */}
          <main className="space-y-6">
            <PromptInput
              onSubmit={handleSubmit}
              disabled={!apiKey || selectedModels.length === 0}
              loading={loading}
            />

            {!apiKey && (
              <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                Enter your OpenRouter API key to get started.
              </div>
            )}

            {apiKey && selectedModels.length === 0 && !hasResponses && (
              <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                Select at least one model from the sidebar.
              </div>
            )}

            {hasResponses && <ResponseGrid responses={responses} />}

            {hasResponses && allDone && (
              <>
                <Separator />
                <ConsensusPanel
                  prompt={currentPrompt}
                  responses={responses}
                  apiKey={apiKey}
                />
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
