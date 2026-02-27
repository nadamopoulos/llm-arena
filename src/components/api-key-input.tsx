"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

interface ApiKeyInputProps {
  onKeyChange: (key: string) => void;
}

export function ApiKeyInput({ onKeyChange }: ApiKeyInputProps) {
  const [key, setKey] = useState("");
  const [visible, setVisible] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("openrouter-api-key");
    if (stored) {
      setKey(stored);
      setSaved(true);
      onKeyChange(stored);
    }
  }, [onKeyChange]);

  function handleSave() {
    if (!key.trim()) return;
    localStorage.setItem("openrouter-api-key", key.trim());
    setSaved(true);
    onKeyChange(key.trim());
  }

  function handleClear() {
    localStorage.removeItem("openrouter-api-key");
    setKey("");
    setSaved(false);
    onKeyChange("");
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="api-key" className="text-sm font-medium">
        OpenRouter API Key
      </Label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Input
            id="api-key"
            type={visible ? "text" : "password"}
            placeholder="sk-or-..."
            value={key}
            onChange={(e) => {
              setKey(e.target.value);
              setSaved(false);
            }}
            onKeyDown={(e) => e.key === "Enter" && handleSave()}
            className="pr-16"
          />
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground"
          >
            {visible ? "Hide" : "Show"}
          </button>
        </div>
        {saved ? (
          <Button variant="outline" size="sm" onClick={handleClear}>
            Clear
          </Button>
        ) : (
          <Button size="sm" onClick={handleSave} disabled={!key.trim()}>
            Save
          </Button>
        )}
      </div>
      {saved && (
        <p className="text-xs text-green-600 dark:text-green-400">
          Key saved to localStorage
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Get a key at{" "}
        <a
          href="https://openrouter.ai/keys"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-foreground"
        >
          openrouter.ai/keys
        </a>
      </p>
    </div>
  );
}
