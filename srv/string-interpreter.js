import cds from '@sap/cds'

const LOG = cds.log('string-interpreter')

// Webhook path in n8n; previously declared via @n8n.trigger. The handler below
// additionally sends the action's result, which the annotation cannot do - it
// discards it (cap-n8n: lib/trigger-handler.js, registerBoundAction).
const N8N_WEBHOOK = 'ruleSet-executed'

export default cds.service.impl(async function () {
    const { RulesetHeaders } = this.entities
    const n8n = await cds.connect.to('n8n')

    this.on('executeRuleset', RulesetHeaders, async (req) => {
        const { stringToBeInterpreted } = req.data
        const [key] = req.params            // { ID: '<uuid>' } of the ruleset

        const { RulesetItems } = this.entities
        const items = await this.read(RulesetItems).where({ rulesetHeader_ID: key.ID })

        LOG.debug('items:', JSON.stringify(items, null, 2));

        const results = items.map(({ targetField, rule, kind }) => ({
            targetField,
            rule,
            kind,
            value: applyRule(rule, kind, stringToBeInterpreted)
        }))

        LOG.info('executeRuleset', { ruleset: key.ID, hits: results.filter(r => r.value !== "").length })

        return { input: stringToBeInterpreted, ruleset: key.ID, results }
    })

    // To n8n after commit: row keys + action parameters + the full result.
    // emit() goes through the outboxed n8n proxy, exactly as the plugin does.
    this.after('executeRuleset', RulesetHeaders, (result, req) => {
        const key = req.params.at(-1)
        return n8n.emit(N8N_WEBHOOK, { ...key, ...req.data, result })
    })
})

function applyRule(rule, kind, input) {

    if (kind === "match") {
        const matches = input.match(rule)
        return matches ? matches[1] : "";
    };

};
