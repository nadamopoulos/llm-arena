"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getModelById } from "@/lib/models";
import type { ModelResponse } from "@/lib/types";

interface ResponseCardProps {
  response: ModelResponse;
}

export function ResponseCard({ response }: ResponseCardProps) {
  const [copied, setCopied] = useState(false);
  const model = getModelById(response.modelId);
  const displayName = model?.name ?? response.modelId;
  const provider = model?.provider ?? "";

  async function handleCopy() {
    await navigator.clipboard.writeText(response.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Card className="flex flex-col h-full">
      <CardHeader className="pb-2 space-y-1">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold">{displayName}</CardTitle>
          <div className="flex items-center gap-1.5">
            {response.status === "loading" && (
              <Badge variant="secondary" className="text-xs">
                Waiting...
              </Badge>
            )}
            {response.status === "streaming" && (
              <Badge variant="secondary" className="text-xs animate-pulse">
                Streaming
              </Badge>
            )}
            {response.status === "done" && response.latencyMs && (
              <Badge variant="outline" className="text-xs">
                {(response.latencyMs / 1000).toFixed(1)}s
              </Badge>
            )}
            {response.status === "done" && response.tokenCount && (
              <Badge variant="outline" className="text-xs">
                {response.tokenCount} tok
              </Badge>
            )}
            {response.status === "error" && (
              <Badge variant="destructive" className="text-xs">
                Error
              </Badge>
            )}
          </div>
        </div>
        {provider && (
          <p className="text-xs text-muted-foreground">{provider}</p>
        )}
      </CardHeader>
      <CardContent className="flex-1 overflow-auto">
        {response.status === "loading" && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <svg
              className="h-4 w-4 animate-spin"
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
            Waiting for response...
          </div>
        )}
        {response.status === "error" && (
          <p className="text-sm text-destructive">{response.error}</p>
        )}
        {(response.status === "streaming" || response.status === "done") &&
          response.text && (
            <div className="prose prose-sm dark:prose-invert max-w-none text-sm leading-relaxed">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {response.text}
              </ReactMarkdown>
              {response.status === "streaming" && (
                <span className="inline-block w-1.5 h-4 bg-foreground/70 animate-pulse ml-0.5 align-text-bottom" />
              )}
            </div>
          )}
      </CardContent>
      {response.status === "done" && response.text && (
        <div className="px-4 pb-3">
          <Button
            variant="ghost"
            size="sm"
            className="text-xs h-7"
            onClick={handleCopy}
          >
            {copied ? "Copied!" : "Copy"}
          </Button>
        </div>
      )}
    </Card>
  );
}
