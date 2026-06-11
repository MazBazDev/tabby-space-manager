import assert from 'assert'
import {
  activateWorkspace,
  createEmptyState,
  createWorkspace,
  DEFAULT_WORKSPACE_COLOR,
  deactivateWorkspace,
  getActiveWorkspace,
  isColor,
  nextWorkspaceName,
  normalizeState,
  removeWorkspace,
  renameWorkspace,
  setWorkspaceColor,
  updateWorkspaceDetails,
  WORKSPACE_STATE_VERSION,
} from '../src/domain/model'

let state = createEmptyState()
assert.deepStrictEqual(state, {
  version: WORKSPACE_STATE_VERSION,
  workspaces: [],
  activeWorkspaceId: null,
})

state = createWorkspace(state, '  API  ', '#22aa66')
const apiId = state.activeWorkspaceId!
assert.strictEqual(state.workspaces.length, 1)
assert.strictEqual(state.workspaces[0].name, 'API')
assert.strictEqual(state.workspaces[0].color, '#22aa66')
assert.strictEqual(getActiveWorkspace(state)?.id, apiId)

const unchangedAfterEmptyName = createWorkspace(state, '   ', '#ffffff')
assert.strictEqual(unchangedAfterEmptyName, state)

state = renameWorkspace(state, apiId, '  Backend  ')
assert.strictEqual(state.workspaces[0].name, 'Backend')

const unchangedAfterInvalidRename = renameWorkspace(state, apiId, ' ')
assert.strictEqual(unchangedAfterInvalidRename, state)

state = setWorkspaceColor(state, apiId, '#334455')
assert.strictEqual(state.workspaces[0].color, '#334455')

const unchangedAfterInvalidColor = setWorkspaceColor(state, apiId, 'blue')
assert.strictEqual(unchangedAfterInvalidColor, state)

state = updateWorkspaceDetails(state, apiId, { name: 'Core', color: '#abcdef' })
assert.strictEqual(state.workspaces[0].name, 'Core')
assert.strictEqual(state.workspaces[0].color, '#abcdef')

state = deactivateWorkspace(state)
assert.strictEqual(state.activeWorkspaceId, null)

const unchangedAfterInvalidActivation = activateWorkspace(state, 'missing')
assert.strictEqual(unchangedAfterInvalidActivation, state)

state = activateWorkspace(state, apiId)
assert.strictEqual(state.activeWorkspaceId, apiId)

const unchangedAfterInvalidRemoval = removeWorkspace(state, 'missing')
assert.strictEqual(unchangedAfterInvalidRemoval, state)

let removalState = createWorkspace(state, 'Frontend', '#112233')
const frontendId = removalState.activeWorkspaceId!
removalState = removeWorkspace(removalState, apiId)
assert.deepStrictEqual(removalState.workspaces.map(workspace => workspace.id), [frontendId])
assert.strictEqual(removalState.activeWorkspaceId, frontendId)
removalState = removeWorkspace(removalState, frontendId)
assert.deepStrictEqual(removalState.workspaces, [])
assert.strictEqual(removalState.activeWorkspaceId, null)

const normalized = normalizeState({
  version: 99,
  activeWorkspaceId: 'workspace-b',
  workspaces: [
    { id: 'workspace-a', name: 'Alpha', color: '#111111' },
    { id: 'workspace-a', name: 'Duplicate', color: '#222222' },
    { id: 'workspace-b', name: 'Beta', color: 'not-a-color' },
    { id: '', name: 'Missing id', color: '#333333' },
    { id: 'workspace-c', name: '   ', color: '#444444' },
  ],
})

assert.strictEqual(normalized.version, WORKSPACE_STATE_VERSION)
assert.deepStrictEqual(normalized.workspaces, [
  { id: 'workspace-a', name: 'Alpha', color: '#111111' },
  { id: 'workspace-b', name: 'Beta', color: DEFAULT_WORKSPACE_COLOR },
])
assert.strictEqual(normalized.activeWorkspaceId, 'workspace-b')

const normalizedMissingActive = normalizeState({
  activeWorkspaceId: 'missing',
  workspaces: [{ id: 'workspace-a', name: 'Alpha', color: '#111111' }],
})
assert.strictEqual(normalizedMissingActive.activeWorkspaceId, null)

assert.strictEqual(isColor('#123abc'), true)
assert.strictEqual(isColor('#123abz'), false)
assert.strictEqual(isColor('123abc'), false)

assert.strictEqual(nextWorkspaceName(createEmptyState()), 'Workspace')
let namingState = createWorkspace(createEmptyState(), 'Workspace')
namingState = createWorkspace(namingState, 'Project')
namingState = createWorkspace(namingState, 'Space')
assert.strictEqual(nextWorkspaceName(namingState), 'Workspace 4')

console.log('domain tests passed')
