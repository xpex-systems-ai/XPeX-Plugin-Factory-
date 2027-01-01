# MCP configuration preflight — lab 2027-01-01

Status: isolated compatibility experiment; not yet a commercial release, runtime certification, or endpoint integration.

## Scope

- Claude Desktop strict JSON `mcpServers` map: local stdio command, arguments, environment, optional working directory subset.
- VS Code strict JSON `servers` map: explicit stdio, HTTP and legacy SSE; arguments, environment, URL and headers.
- No executable launch, network requests, credential resolution, filesystem inspection beyond the explicitly provided local input, or server handshake.
- 64 KiB and 100 server limits. Findings identify positions rather than echoing user values, URLs or server names.
- Credential heuristics are conservative examples, not comprehensive secret scanning. Input must already be sanitized. JSONC, duplicate key detection, host-specific extensions, real permissions, input variable resolution and runtime interoperability are not validated.
- Unknown fields and checks not performed are warned about. A pass is only a pass for the bounded structural checks.

## Local usage after the existing Factory build

```sh
npm run build
node dist/compat/cli.js claude-desktop sanitized-claude-config.json
node dist/compat/cli.js vscode sanitized-vscode-mcp.json
```

Return 0 means the bounded check produced no errors; 1 means findings; 2 means invocation or file input error.

## References

- https://modelcontextprotocol.io/docs/2026-07-28/develop/connect-local-servers
- https://code.visualstudio.com/docs/agents/reference/mcp-configuration

## Evidence

Base: 30d31b4d5ce5b31eebf43c0b5a07d360d239f367.
Local build, typecheck and Vitest: 48/48 tests (14 new, 34 original). No API routes, payment path or current Factory blueprint validation changed.
Next: independent review; broader supported-format fixtures; package/UI integration; release decision; publish accurate operator details, verified terms and privacy disclosures independently before requesting external editorial re-review.
