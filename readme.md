# Ruleset Copilot — CAP, `@mcp` and n8n

A small CAP service that interprets barcode strings with configurable rulesets of
regular expressions, wired to n8n so that a scan **no rule could read** becomes a
rule proposal:

```
executeRuleset("70032808311200")
      │  no rule matches
      ▼
CAP ──emit──▶ n8n ── agent ──MCP──▶ CAP   "which rules exist already?"
                      │
                      ▼
                n8n form: a human approves or corrects
                      │
                      ▼
              CAP ◀── the rule is created
```

The sample exists to try out three things together: the **`@mcp` annotation**
from `@cap-js/mcp`, the **`cap-n8n`** community plugin, and **n8n** as a workflow
engine with an AI agent and a human-in-the-loop wait state.

---

## Preconditions

Everything below is a one-off on your machine.

**Node.js 22 or newer.** `@sap/cds` 10 requires `>=22`. Developed on Node 24.

```sh
node -v
```

**The CDS command line.**

```sh
npm add -g @sap/cds-dk
cds -v
```

**Docker**, to run n8n.

**The httpyac extension**, if you want to send the requests under `test/http/`
from VS Code: [`anweber.vscode-httpyac`](https://marketplace.visualstudio.com/items?itemName=anweber.vscode-httpyac).
The command line equivalent comes with `npm install`, so this is optional:

```sh
npx httpyac send "test/http/*.http" --all --env local
```

**Project dependencies.**

```sh
git clone https://github.com/MagPasulke/cap-n8n-simple-sample.git
cd cap-n8n-simple-sample
npm install
```

**A DeepSeek API key**, or another chat model n8n supports. Only the agent needs
it — everything except the copilot works without.

---

## Setup

### 1. Start n8n

```sh
docker run -d --name n8n \
  -p 5678:5678 \
  -v n8n_data:/home/node/.n8n \
  -e GENERIC_TIMEZONE=Europe/Berlin \
  -e TZ=Europe/Berlin \
  -e N8N_RUNNERS_ENABLED=true \
  n8nio/n8n
```

**Set `GENERIC_TIMEZONE` to your actual zone.**

Open http://localhost:5678 and create the owner account. Developed against n8n
2.36.7.

### 2. Create an n8n API key

In n8n: **Settings → n8n API → Create an API key**. CAP needs it to call the
webhook.

### 3. Configure CAP

Create `.env` in the project root — it is gitignored:

```
N8N_BASE_URL=http://localhost:5678
N8N_API_KEY=<the key from step 2>
```

`package.json` references these by name

```json
"n8n": {
  "[local]": {
    "kind": "n8n-rest",
    "outbox": null,
    "outboxed": true,
    "credentials": { "baseUrl": "env:N8N_BASE_URL", "apiKey": "env:N8N_API_KEY" }
  }
}
```

### 4. Import the workflow

n8n → **Workflows → Import from File** → `n8n/ruleset-copilot.json`.

### 5. Add the DeepSeek credential or change to your preferred LLM provider

n8n → **Settings → Credentials → Add credential → DeepSeek API**, paste your key.
Open the workflow, select the **DeepSeek** node and pick the credential.

### 6. Publish the workflow

Activate it. Only one active workflow can own the webhook path
`ruleSet-executed`.

---

## Run it

```sh
npm run local
```

Check the cap service on its own:

```sh
npm run test:http
```

---

## Try the demo

**A pallet label in one scan.** The seeded ruleset uses `kind: find`, so the
rules are searched inside a concatenated GS1-128 element string:

```sh
curl -s -X POST \
  "http://localhost:4004/odata/v4/string-interpreter/RulesetHeaders(a1000000-0000-4000-8000-000000000001)/StringInterpreterService.executeRuleset" \
  -H 'Content-Type: application/json' \
  -d '{"stringToBeInterpreted":"003401234500000000180204012345123456152808313700000012410401234500000110CHARGE-4711"}'
```

SSCC, GTIN, best-before, count, ship-to GLN and batch come back from one string.
More of these in `test/http/find.http`.

**A gap in the ruleset — this starts the copilot:**

Follow the path in `test/http/manual/copilot.http`. It contains several
requests to provoke an unmatched scan and trigger the n8n ruleset assistant.

---

## Reaching CAP from the container

The workflow calls CAP at `http://host.docker.internal:4004`. Inside a container
`localhost` is the container itself, so this special name is what reaches your
machine.

Two nodes carry that host — **CAP StringInterpreter** (the MCP tool) and
**Create rule in CAP**. Change both if CAP runs elsewhere.

---