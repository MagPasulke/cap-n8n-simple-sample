import cds from '@sap/cds'

const LOG = cds.log('string-interpreter')

const N8N_WEBHOOK = 'ruleSet-executed'

export default cds.service.impl(async function () {
    const { RulesetHeaders } = this.entities
    const n8n = await cds.connect.to('n8n')

    this.on('executeRuleset', RulesetHeaders, async (req) => {
        const { stringToBeInterpreted } = req.data
        const [key] = req.params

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

    // emit(), not trigger(): the outboxed proxy delivers after commit, so a
    // rollback cannot leave a fired webhook behind. @n8n.trigger would do the
    // same but drops `result`.
    this.after('executeRuleset', RulesetHeaders, (result, req) => {
        const key = req.params.at(-1)
        return n8n.emit(N8N_WEBHOOK, { ...key, ...req.data, result })
    })
})

function applyRule(rule, kind, input) {
    const pattern = toPattern(rule, kind)
    if (pattern === null) return ""

    let regex
    try {
        regex = new RegExp(pattern)
    } catch (err) {
        // Rules are user data; a broken pattern must not fail the action.
        LOG.warn('skipping rule with invalid pattern', { rule, kind, error: err.message })
        return ""
    }

    const found = regex.exec(input)
    if (!found) return ""

    return kind === "find" ? found[1] ?? found[0] : found[1]
}

// Same rule text, two modes: `match` needs the rule to describe the whole
// input, `find` drops its anchors so it can hit inside a concatenated string.
function toPattern(rule, kind) {
    if (kind === "match") return rule
    if (kind === "find") return rule.replace(/^\^/, '').replace(/(?<!\\)\$$/, '')
    return null
}
