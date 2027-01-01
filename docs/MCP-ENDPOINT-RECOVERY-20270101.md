# MCP endpoint recovery — 2027-01-01

## Evidence

- Reference source: commit `30d31b4d5ce5b31eebf43c0b5a07d360d239f367` (unchanged application code).
- Public registry: `io.github.xpex-systems-ai/xpex-plugin-factory`, version 0.4.1, active listing.
- Published Railway URL: `GET /health` and `POST /mcp` both returned HTTP 404 during this audit. Registry status does not prove runtime availability.
- Local isolated build: TypeScript check and build succeeded; all 34 tests across 5 files passed.
- Local HTTP smoke: health 200, MCP initialize 200, MCP tools/list 200 (6 tools), reference blueprint validation 200 with valid=true.
- Local payment configuration: x402 disabled; no checkout, webhook settlement or wallet action tested. No credentials used or transferred.
- Finding: application starts and responds locally, but original remote runtime is inaccessible. The specific hosting-account cause is unconfirmed.

## Recovery gate

1. Recover access to the original Railway project/domain or approve a separately reviewed free isolated hosting plan. Do not claim the old domain is functioning.
2. Reproduce `npm ci`, `npm run check`, `npm test`, `npm run build` on the pinned source. Do not copy production payment secrets into a lab.
3. On an isolated server, verify `GET /health`, `initialize`, `tools/list`, `xpex_factory_get_schema`, and a synthetic validation. Confirm payment routes remain disabled or inaccessible until separate approval.
4. Review public URL/registry metadata consistency and rate limits, public request handling, privacy and explicit release scope.
5. Obtain human approval for any production domain switch or registry publication. Update all manifests/catalogs only after an independent public handshake passes.

## Scope

The local Agent Auditor Universal kit and its official [sales page](https://xpex-agent-auditor-sales.onrender.com/) are separate from the Factory's unavailable remote MCP. Do not conflate them. No production deployment, merge, account changes, purchases, or financial operations were performed.
