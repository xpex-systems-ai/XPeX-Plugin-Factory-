# Blueprint Challenge 001 — Validate before execution

**XPeX Systems AI | Developer engineering lab**

Can you distinguish valid JSON from a blueprint that satisfies configuration policy?

[![XPeX Agent Auditor Universal](https://public-files.gumroad.com/q329b5bixvep53j7f3jalzrye81g)](https://xpex-agent-auditor-sales.onrender.com/challenge.html)

## Try three free cases

1. Open the [interactive Blueprint Challenge](https://xpex-agent-auditor-sales.onrender.com/challenge.html).
2. Inspect each synthetic configuration and choose the expected result before revealing the answer.
3. Compare the reported result with your reasoning.

| Case | Question | Recorded result |
| --- | --- | --- |
| Valid reference | Does the example pass the selected preflight checks? | `valid: true` |
| Broken JSON | Can it even be parsed? | `INVALID_JSON` |
| Private MCP host | Can syntactically valid JSON still violate a policy? | `MCP_PRIVATE_HOST` |

The public challenge replays recorded results from the local Auditor engine on synthetic samples. It is not a hosted full Auditor, security certification, or a connection test for remote MCP servers.

## Reproduce the parsing distinction locally

This public factory has its own [reference blueprint](../examples/gxeon-agent-gateway.blueprint.json) and local validation endpoint documented in the [README](../README.md). To inspect the reference syntax without executing an agent, from the repository root on Node.js 22+:

```bash
node -e "const fs=require('node:fs'); const x=JSON.parse(fs.readFileSync('examples/gxeon-agent-gateway.blueprint.json','utf8')); console.log('JSON parses:', typeof x === 'object');"
```

Parsing alone is **not** a policy verdict. For local Factory schema/policy validation, use the documented local `POST /v1/validate` endpoint after starting the Factory. Do not connect to or execute arbitrary MCP endpoints from a blueprint. The Factory and Auditor are separate products; their outputs should not be assumed identical.

## Engineering resources

- [Free interactive challenge](https://xpex-agent-auditor-sales.onrender.com/challenge.html)
- [Engineering blog](https://xpex-agent-auditor-sales.onrender.com/blog/index.html)
- [37-second institutional demonstration and official product page](https://xpex-agent-auditor-sales.onrender.com/#video)

The optional **US$19 one-time** release-candidate Agent Auditor Universal digital kit supports the XPeX Plugin Factory blueprint format via local browser APP, CLI, JavaScript SDK, authenticated loopback REST, and MCP stdio. It does not validate every arbitrary agent format or guarantee runtime security. The free challenge does not require a purchase or submission of private configuration.

## Feedback

Please report only reproducible issues or constructive suggestions using sanitized synthetic examples. Never post credentials or proprietary blueprints. The project team welcomes feedback on the clarity of the challenge, the policy boundary, and the examples.

Written with AI assistance and curated by XPeX Systems AI.
