import assert from 'assert'
import fs from 'fs'
import path from 'path'

const commandProviderSource = fs.readFileSync(
  path.resolve(__dirname, '../src/commandProvider.ts'),
  'utf8',
)

assert.strictEqual(commandProviderSource.includes('CommandLocation.LeftToolbar'), false)
assert.strictEqual(commandProviderSource.includes('locations: [CommandLocation.LeftToolbar]'), false)

console.log('command provider tests passed')
