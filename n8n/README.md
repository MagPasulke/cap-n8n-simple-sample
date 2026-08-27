# n8n workflows

## `ruleset-copilot.json`

Exported from `Ruleset Copilot` (workflow id `WuYM5ollnVRTtsjU`). Twelve nodes:
six in the main chain, three AI sub-nodes, three sticky notes.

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

See `../tmp/demo-walkthrough.md` for how to run it and
`../tmp/n8n-integration.md` for the CAP-side configuration.

## Import

n8n UI → **Workflows** → **Import from File**, or:

```sh
curl -X POST http://localhost:5678/api/v1/workflows \
  -H "X-N8N-API-KEY: $N8N_API_KEY" \
  -H 'Content-Type: application/json' \
  --data-binary @n8n/ruleset-copilot.json
```

The export deliberately omits `id`, `versionId`, `active`, timestamps and the
source instance id, so the import creates a fresh workflow rather than colliding
with an existing one. Publish it afterwards — imports arrive inactive.

## Three things to adjust after import

**1. The DeepSeek credential.** The `DeepSeek` node references a credential by id
and name (`deepSeekApi`). No key material is in this file, and the id will not
exist on another instance — reselect or create the credential after import.

Use `deepseek-chat`. The thinking models (`deepseek-v4-pro`, `deepseek-v4-flash`)
fail with `400 The reasoning_content in the thinking mode must be passed back to
the API`; see `../tmp/findings.md` §4.

**2. The CAP host.** Two nodes point at `http://host.docker.internal:4004` — the
MCP tool and the rule-creation node. That is correct for n8n in Docker reaching a
CAP server on the host. Change both if CAP runs elsewhere; `localhost` and
`127.0.0.1` resolve to the container itself and will not work.

**3. The auth header.** `Create rule in CAP` carries a hard-coded
`Authorization: Basic YWxpY2U6` — that is `alice:` with an empty password, CAP's
mocked development auth, not a secret. For anything real, replace it with an
`httpHeaderAuth` credential.

## Webhook path

The webhook listens on `ruleSet-executed`. It has to match `N8N_WEBHOOK` in
`srv/string-interpreter.js`; change one and the other must follow.

Only one active workflow can own a given webhook path, so deactivate any other
workflow using `ruleSet-executed` before publishing this one.
