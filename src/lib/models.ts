export interface Model {
  id: string;
  name: string;
  provider: string;
}

export interface ModelGroup {
  provider: string;
  models: Model[];
}

export const MODELS: Model[] = [
  { id: "openai/gpt-4o", name: "GPT-4o", provider: "OpenAI" },
  { id: "openai/gpt-4o-mini", name: "GPT-4o Mini", provider: "OpenAI" },
  { id: "anthropic/claude-sonnet-4", name: "Claude Sonnet 4", provider: "Anthropic" },
  { id: "anthropic/claude-haiku-3.5", name: "Claude Haiku 3.5", provider: "Anthropic" },
  { id: "google/gemini-2.0-flash-001", name: "Gemini 2.0 Flash", provider: "Google" },
  { id: "google/gemini-2.5-pro-preview", name: "Gemini 2.5 Pro", provider: "Google" },
  { id: "meta-llama/llama-3.3-70b-instruct", name: "Llama 3.3 70B", provider: "Meta" },
  { id: "mistralai/mistral-large", name: "Mistral Large", provider: "Mistral" },
  { id: "deepseek/deepseek-chat-v3-0324", name: "DeepSeek V3", provider: "DeepSeek" },
  { id: "x-ai/grok-3-mini-beta", name: "Grok 3 Mini", provider: "xAI" },
  { id: "cohere/command-r-plus", name: "Command R+", provider: "Cohere" },
];

export function getModelGroups(): ModelGroup[] {
  const groups = new Map<string, Model[]>();
  for (const model of MODELS) {
    const existing = groups.get(model.provider) || [];
    existing.push(model);
    groups.set(model.provider, existing);
  }
  return Array.from(groups.entries()).map(([provider, models]) => ({
    provider,
    models,
  }));
}

export function getModelById(id: string): Model | undefined {
  return MODELS.find((m) => m.id === id);
}
