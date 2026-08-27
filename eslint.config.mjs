import cds from '@sap/cds/eslint.config.mjs'
import cdsPlugin from '@sap/eslint-plugin-cds'

// cds.recommended aus @sap/cds ist JavaScript-only (no-unused-vars, no-console,
// Globals). Fuer .cds und .csv braucht es @sap/eslint-plugin-cds - das bringt
// Parser und Regeln mit.
//
// ACHTUNG: cdsPlugin.configs.recommended enthaelt 14 Regeln, aber NICHT die
// Naming-Regeln - die stecken nur in configs.all. Sie werden hier in die
// Plugin-Config hineingemerged (nicht als eigenes Config-Objekt, sonst fehlt
// dort die plugins-Deklaration und ESLint bricht auf .mjs-Dateien ab).
const cdsRecommended = cdsPlugin.configs.recommended

export default [
  ...cds.recommended,
  {
    ...cdsRecommended,
    name: 'project/cds-with-naming',
    rules: {
      ...cdsRecommended.rules,
      '@sap/cds/start-elements-lowercase': 'error',
      '@sap/cds/start-entities-uppercase': 'error',
      '@sap/cds/valid-csv-header': 'error',
    },
  },
]
