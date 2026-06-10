import assert from 'assert'
import { workspaceToolbarIcon } from '../src/ui/workspaceToolbar'

const emptyIcon = workspaceToolbarIcon('workspace-empty', 'Empty Workspace', '#123456', true, 0)
assert.strictEqual(emptyIcon.includes('data-workspace-id="workspace-empty"'), true)
assert.strictEqual(emptyIcon.includes('is-empty'), true)
assert.strictEqual(emptyIcon.includes('Empty'), true)

const populatedIcon = workspaceToolbarIcon('workspace-populated', 'Populated Workspace', '#654321', false, 2)
assert.strictEqual(populatedIcon.includes('data-workspace-id="workspace-populated"'), true)
assert.strictEqual(populatedIcon.includes('is-empty'), false)
assert.strictEqual(populatedIcon.includes('Empty'), false)

console.log('workspace toolbar tests passed')
