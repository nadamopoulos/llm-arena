"use client";

import { ResponseCard } from "@/components/response-card";
import type { ModelResponse } from "@/lib/types";

interface ResponseGridProps {
  responses: ModelResponse[];
}

export function ResponseGrid({ responses }: ResponseGridProps) {
  if (responses.length === 0) return null;

  const cols =
    responses.length === 1
      ? "grid-cols-1"
      : responses.length === 2
        ? "grid-cols-1 md:grid-cols-2"
        : responses.length === 3
          ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
          : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

  return (
    <div className={`grid ${cols} gap-4`}>
      {responses.map((r) => (
        <ResponseCard key={r.modelId} response={r} />
      ))}
    </div>
  );
}
