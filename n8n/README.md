# n8n workflows

## `ruleset-copilot.json`

Export of `Ruleset Copilot`. Six nodes in a line, three AI sub-nodes, three
sticky notes.

```
CAP ruleSet-executed  (webhook, acknowledges immediately)
  -> Only unrecognized scans   filter: zero hits
  -> Analyze the gap           AI agent
       + DeepSeek Chat Model
       + CAP StringInterpreter   MCP tool on CAP's /mcp/string-interpreter
       + Rule proposal           structured output parser
  -> Request approval          wait node, n8n form, parks up to 7 days
  -> Only when approved        filter
  -> Create rule in CAP        POST to RulesetHeaders(ID)/items
```

## Import

n8n UI -> Workflows -> Import from File, or:

```sh
curl -X POST http://localhost:5678/api/v1/workflows \
  -H "X-N8N-API-KEY: $N8N_API_KEY" \
  -H 'Content-Type: application/json' \
  --data-binary @n8n/ruleset-copilot.json
```

The export omits `id`, `versionId`, `active` and timestamps, so the import
creates a fresh workflow. It arrives inactive - publish it afterwards.

## Adjust after import

**DeepSeek credential.** The node references a credential by id; no key material
is in this file and the id will not exist elsewhere. Use `deepseek-chat` - the
thinking models fail with `400 The reasoning_content in the thinking mode must be
passed back to the API`.

**CAP host.** Two nodes point at `http://host.docker.internal:4004`, which is how
n8n in Docker reaches a CAP server on the host. `localhost` and `127.0.0.1`
resolve to the container.

**Auth header.** `Create rule in CAP` carries a hard-coded
`Authorization: Basic YWxpY2U6` - `alice:` with an empty password, CAP's mocked
development auth. Replace it with an `httpHeaderAuth` credential for anything
real.

## Webhook path

The webhook listens on `ruleSet-executed` and must match `N8N_WEBHOOK` in
`srv/string-interpreter.js`. Only one active workflow can own a path, so
deactivate any other workflow using it before publishing.
