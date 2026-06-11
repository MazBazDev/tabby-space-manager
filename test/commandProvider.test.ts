import assert from 'assert'
import fs from 'fs'
import path from 'path'

const commandProviderSource = fs.readFileSync(
  path.resolve(__dirname, '../src/commandProvider.ts'),
  'utf8',
)

assert.strictEqual(commandProviderSource.includes('CommandLocation.LeftToolbar'), false)
assert.strictEqual(commandProviderSource.includes('locations: [CommandLocation.LeftToolbar]'), false)
assert.strictEqual(commandProviderSource.includes('openWorkspaceSettings'), true)
assert.strictEqual(commandProviderSource.includes("inputs: { activeTab: WORKSPACE_SETTINGS_TAB_ID }"), true)

const settingsProviderSource = fs.readFileSync(
  path.resolve(__dirname, '../src/settingsProvider.ts'),
  'utf8',
)
assert.strictEqual(settingsProviderSource.includes("id = 'space-manager'"), true)
assert.strictEqual(settingsProviderSource.includes("title = 'Workspaces'"), true)

console.log('command provider tests passed')
