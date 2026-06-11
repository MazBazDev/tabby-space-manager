export type WorkspaceId = string

export interface Workspace {
  id: WorkspaceId
  name: string
  color: string
}

export interface WorkspaceState {
  version: number
  workspaces: Workspace[]
  activeWorkspaceId: WorkspaceId|null
}

export interface WorkspaceViewModel {
  state: WorkspaceState
  activeWorkspace: Workspace|null
}

export const WORKSPACE_STATE_VERSION = 1
export const DEFAULT_WORKSPACE_COLOR = '#5489ff'

const DEFAULT_WORKSPACE_NAMES = ['Workspace', 'Project', 'Space']

export function createEmptyState (): WorkspaceState {
  return {
    version: WORKSPACE_STATE_VERSION,
    workspaces: [],
    activeWorkspaceId: null,
  }
}

export function normalizeState (rawState: Partial<WorkspaceState>|null|undefined): WorkspaceState {
  const seen = new Set<WorkspaceId>()
  const workspaces: Workspace[] = []

  for (const rawWorkspace of rawState?.workspaces || []) {
    if (!rawWorkspace || typeof rawWorkspace !== 'object') {
      continue
    }

    const id = normalizeId(rawWorkspace.id)
    const name = normalizeName(rawWorkspace.name)
    if (!id || !name || seen.has(id)) {
      continue
    }

    seen.add(id)
    workspaces.push({
      id,
      name,
      color: normalizeColor(rawWorkspace.color),
    })
  }

  const activeWorkspaceId = rawState?.activeWorkspaceId && seen.has(rawState.activeWorkspaceId)
    ? rawState.activeWorkspaceId
    : null

  return {
    version: WORKSPACE_STATE_VERSION,
    workspaces,
    activeWorkspaceId,
  }
}

export function buildWorkspaceViewModel (state: WorkspaceState): WorkspaceViewModel {
  return {
    state,
    activeWorkspace: getActiveWorkspace(state),
  }
}

export function createWorkspace (state: WorkspaceState, name: string, color = DEFAULT_WORKSPACE_COLOR): WorkspaceState {
  const cleanName = normalizeName(name)
  if (!cleanName) {
    return state
  }

  const workspace: Workspace = {
    id: makeId('workspace'),
    name: cleanName,
    color: normalizeColor(color),
  }

  return {
    ...state,
    workspaces: [...state.workspaces, workspace],
    activeWorkspaceId: workspace.id,
  }
}

export function renameWorkspace (state: WorkspaceState, workspaceId: WorkspaceId, name: string): WorkspaceState {
  const cleanName = normalizeName(name)
  if (!cleanName || !hasWorkspace(state, workspaceId)) {
    return state
  }

  return updateWorkspace(state, workspaceId, workspace => ({ ...workspace, name: cleanName }))
}

export function setWorkspaceColor (state: WorkspaceState, workspaceId: WorkspaceId, color: string): WorkspaceState {
  if (!hasWorkspace(state, workspaceId) || !isColor(color)) {
    return state
  }

  return updateWorkspace(state, workspaceId, workspace => ({ ...workspace, color }))
}

export function updateWorkspaceDetails (
  state: WorkspaceState,
  workspaceId: WorkspaceId,
  values: { name: string, color: string },
): WorkspaceState {
  const cleanName = normalizeName(values.name)
  if (!cleanName || !hasWorkspace(state, workspaceId) || !isColor(values.color)) {
    return state
  }

  return updateWorkspace(state, workspaceId, workspace => ({
    ...workspace,
    name: cleanName,
    color: values.color,
  }))
}

export function removeWorkspace (state: WorkspaceState, workspaceId: WorkspaceId): WorkspaceState {
  if (!hasWorkspace(state, workspaceId)) {
    return state
  }

  return {
    ...state,
    workspaces: state.workspaces.filter(workspace => workspace.id !== workspaceId),
    activeWorkspaceId: state.activeWorkspaceId === workspaceId ? null : state.activeWorkspaceId,
  }
}

export function activateWorkspace (state: WorkspaceState, workspaceId: WorkspaceId): WorkspaceState {
  if (!hasWorkspace(state, workspaceId)) {
    return state
  }

  return { ...state, activeWorkspaceId: workspaceId }
}

export function deactivateWorkspace (state: WorkspaceState): WorkspaceState {
  if (!state.activeWorkspaceId) {
    return state
  }

  return { ...state, activeWorkspaceId: null }
}

export function getActiveWorkspace (state: WorkspaceState): Workspace|null {
  return state.activeWorkspaceId
    ? state.workspaces.find(workspace => workspace.id === state.activeWorkspaceId) || null
    : null
}

export function getWorkspace (state: WorkspaceState, workspaceId: WorkspaceId): Workspace|null {
  return state.workspaces.find(workspace => workspace.id === workspaceId) || null
}

export function hasWorkspace (state: WorkspaceState, workspaceId: WorkspaceId): boolean {
  return state.workspaces.some(workspace => workspace.id === workspaceId)
}

export function nextWorkspaceName (state: WorkspaceState): string {
  const usedNames = new Set(state.workspaces.map(workspace => workspace.name))

  for (const name of DEFAULT_WORKSPACE_NAMES) {
    if (!usedNames.has(name)) {
      return name
    }
  }

  let index = state.workspaces.length + 1
  while (usedNames.has(`Workspace ${index}`)) {
    index++
  }

  return `Workspace ${index}`
}

export function isColor (value: string|undefined): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
}

function updateWorkspace (
  state: WorkspaceState,
  workspaceId: WorkspaceId,
  update: (workspace: Workspace) => Workspace,
): WorkspaceState {
  return {
    ...state,
    workspaces: state.workspaces.map(workspace => workspace.id === workspaceId ? update(workspace) : workspace),
  }
}

function normalizeId (value: unknown): string|null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function normalizeName (value: unknown): string|null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function normalizeColor (value: unknown): string {
  return typeof value === 'string' && isColor(value) ? value : DEFAULT_WORKSPACE_COLOR
}

function makeId (prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}
