// GSD Pi Config - Claude Code MCP per-model filters
// Copyright (c) 2026 Jeremy McSpadden <jeremy@fluxlabs.net>

import { useEffect, useState } from "react";
import type { ClaudeCodeMcpPerModelEntry, GSDPreferences } from "../../types";
import { TextField, TagInput, SectionHeader } from "../FormControls";
import { Button } from "@/components/ui/button";
import { useConfigBackend } from "../../platform/backend";

interface Props {
  prefs: GSDPreferences;
  onChange: (prefs: GSDPreferences) => void;
}

function McpModelCard({
  prefix,
  entry,
  onUpdate,
  onRemove,
  onRenamePrefix,
  serverSuggestions,
}: {
  prefix: string;
  entry: ClaudeCodeMcpPerModelEntry;
  onUpdate: (e: ClaudeCodeMcpPerModelEntry) => void;
  onRemove: () => void;
  onRenamePrefix: (next: string) => void;
  serverSuggestions: string[];
}) {
  return (
    <div className="p-3 rounded-none bg-card border border-border mb-3">
      <div className="flex items-center justify-between gap-2 mb-2">
        <TextField
          value={prefix}
          onChange={(v) => v && onRenamePrefix(v)}
          className="font-mono text-sm flex-1"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRemove}
          className="shrink-0 rounded-none border-destructive/40 text-destructive hover:bg-destructive/10"
        >
          Remove
        </Button>
      </div>
      <div className="space-y-2">
        <div>
          <label className="text-xs text-muted-foreground block mb-1">Allowed servers</label>
          <TagInput
            values={entry.allowed_servers ?? []}
            onChange={(allowed_servers) =>
              onUpdate({
                ...entry,
                allowed_servers: allowed_servers.length > 0 ? allowed_servers : undefined,
              })
            }
            placeholder="server-name"
            suggestions={serverSuggestions}
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground block mb-1">Blocked servers</label>
          <TagInput
            values={entry.blocked_servers ?? []}
            onChange={(blocked_servers) =>
              onUpdate({
                ...entry,
                blocked_servers: blocked_servers.length > 0 ? blocked_servers : undefined,
              })
            }
            placeholder="server-name"
            suggestions={serverSuggestions}
          />
        </div>
      </div>
    </div>
  );
}

export function McpSection({ prefs, onChange }: Props) {
  const backend = useConfigBackend();
  const perModel = prefs.claude_code_mcp?.per_model ?? {};
  const entries = Object.entries(perModel);
  const [serverSuggestions, setServerSuggestions] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    backend
      .listMcpServerNames()
      .then((names) => {
        if (!cancelled) setServerSuggestions(names);
      })
      .catch(() => {
        // Suggestions are a nice-to-have; a failed lookup just leaves the
        // inputs plain free-text, same as before this feature existed.
      });
    return () => {
      cancelled = true;
    };
  }, [backend]);

  const setPerModel = (next: Record<string, ClaudeCodeMcpPerModelEntry>) =>
    onChange({
      ...prefs,
      claude_code_mcp: {
        ...prefs.claude_code_mcp,
        per_model: Object.keys(next).length > 0 ? next : undefined,
      },
    });

  const addPrefix = () => {
    const prefix = `model-${entries.length + 1}`;
    setPerModel({ ...perModel, [prefix]: {} });
  };

  return (
    <div>
      <SectionHeader
        title="Claude MCP"
        description={
          backend.isWeb()
            ? "Per-model MCP server allow/block lists (model ID prefix → servers)."
            : "Per-model MCP server allow/block lists (model ID prefix → servers). Suggestions are read from your registered servers in ~/.gsd/mcp.json."
        }
      />

      <div className="flex items-center justify-between mt-2 mb-3">
        <p className="text-xs text-muted-foreground">Keys are model ID prefixes matched longest-first.</p>
        <Button
          type="button"
          variant="default"
          size="sm"
          onClick={addPrefix}
          className="shrink-0 rounded-none"
        >
          + Add prefix
        </Button>
      </div>

      {entries.length === 0 && (
        <p className="text-xs text-muted-foreground mb-4">No per-model MCP filters configured.</p>
      )}

      {entries.map(([prefix, entry]) => (
        <McpModelCard
          key={prefix}
          prefix={prefix}
          entry={entry}
          serverSuggestions={serverSuggestions}
          onUpdate={(e) => setPerModel({ ...perModel, [prefix]: e })}
          onRenamePrefix={(newPrefix) => {
            if (!newPrefix || newPrefix === prefix) return;
            const { [prefix]: val, ...rest } = perModel;
            setPerModel({ ...rest, [newPrefix]: val });
          }}
          onRemove={() => {
            const { [prefix]: _drop, ...rest } = perModel;
            void _drop;
            setPerModel(rest);
          }}
        />
      ))}
    </div>
  );
}
