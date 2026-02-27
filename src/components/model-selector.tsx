"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { getModelGroups, type Model } from "@/lib/models";

interface ModelSelectorProps {
  selected: string[];
  onChange: (selected: string[]) => void;
}

export function ModelSelector({ selected, onChange }: ModelSelectorProps) {
  const groups = getModelGroups();

  function toggle(id: string) {
    if (selected.includes(id)) {
      onChange(selected.filter((s) => s !== id));
    } else {
      onChange([...selected, id]);
    }
  }

  function toggleProvider(models: Model[]) {
    const ids = models.map((m) => m.id);
    const allSelected = ids.every((id) => selected.includes(id));
    if (allSelected) {
      onChange(selected.filter((s) => !ids.includes(s)));
    } else {
      const newSelected = new Set([...selected, ...ids]);
      onChange(Array.from(newSelected));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">Models</Label>
        <Badge variant="secondary">{selected.length} selected</Badge>
      </div>
      <div className="space-y-3">
        {groups.map((group) => {
          const allSelected = group.models.every((m) =>
            selected.includes(m.id)
          );
          return (
            <div key={group.provider} className="space-y-1.5">
              <button
                onClick={() => toggleProvider(group.models)}
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
              >
                {group.provider}
                {allSelected ? " (deselect all)" : " (select all)"}
              </button>
              <div className="grid grid-cols-1 gap-1">
                {group.models.map((model) => (
                  <label
                    key={model.id}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent cursor-pointer"
                  >
                    <Checkbox
                      checked={selected.includes(model.id)}
                      onCheckedChange={() => toggle(model.id)}
                    />
                    <span>{model.name}</span>
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
