import cds from '@sap/cds/eslint.config.mjs'
import cdsPlugin from '@sap/eslint-plugin-cds'

// The naming rules live in configs.all, not in configs.recommended, and must be
// merged INTO the plugin config - a separate config object would lack the
// plugins declaration and ESLint then fails on .mjs files.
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
