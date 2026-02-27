"use client";

import { useState, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

interface PromptInputProps {
  onSubmit: (prompt: string) => void;
  disabled: boolean;
  loading: boolean;
}

export function PromptInput({ onSubmit, disabled, loading }: PromptInputProps) {
  const [prompt, setPrompt] = useState("");
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    setIsMac(navigator.platform?.includes("Mac") ?? false);
  }, []);

  function handleSubmit() {
    if (!prompt.trim() || disabled) return;
    onSubmit(prompt.trim());
  }

  return (
    <div className="space-y-2">
      <Textarea
        placeholder="Enter your prompt..."
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            handleSubmit();
          }
        }}
        className="min-h-[100px] resize-y"
        disabled={loading}
      />
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {isMac ? "Cmd" : "Ctrl"}+Enter to send
        </p>
        <Button
          onClick={handleSubmit}
          disabled={disabled || !prompt.trim() || loading}
        >
          {loading ? (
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
              Generating...
            </>
          ) : (
            "Send to All Models"
          )}
        </Button>
      </div>
    </div>
  );
}
