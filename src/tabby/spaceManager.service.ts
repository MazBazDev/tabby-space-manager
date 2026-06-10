import { Injectable } from '@angular/core'
import { Subscription } from 'rxjs'
import {
  activateWorkspace,
  createWorkspace,
  deactivateWorkspace,
  getActiveWorkspace,
  getWorkspace,
  renameWorkspace,
  setWorkspaceColor,
  updateWorkspaceDetails,
  Workspace,
  WorkspaceId,
  WorkspaceState,
} from '../domain/model'
import { ManagedTab, WorkspaceAdapterPort, WorkspaceRepositoryPort, WorkspaceTabSnapshot } from './ports'

export interface WorkspaceRuntimeView {
  workspace: Workspace
  tabs: WorkspaceTabSnapshot[]
  active: boolean
}

@Injectable()
export class SpaceManagerService {
  private state: WorkspaceState
  private tabsByWorkspaceId = new Map<WorkspaceId, ManagedTab[]>()
  private workspaceIdByTab = new Map<ManagedTab, WorkspaceId>()
  private tabOpenedSubscription: Subscription
  private tabClosedSubscription: Subscription
  private switching = false

  constructor (
    private repository: WorkspaceRepositoryPort,
    private adapter: WorkspaceAdapterPort,
  ) {
    this.state = this.repository.load()
    this.tabOpenedSubscription = this.adapter.tabOpened$.subscribe(tab => this.onTabOpened(tab))
    this.tabClosedSubscription = this.adapter.tabClosed$.subscribe(tab => this.onTabClosed(tab))
  }

  getState (): WorkspaceState {
    return this.state
  }

  getActiveWorkspace (): Workspace|null {
    return getActiveWorkspace(this.state)
  }

  getRuntimeView (): WorkspaceRuntimeView[] {
    return this.state.workspaces.map(workspace => ({
      workspace,
      tabs: this.getTabsForWorkspace(workspace.id).map(tab => this.adapter.getTabSnapshot(tab)),
      active: this.state.activeWorkspaceId === workspace.id,
    }))
  }

  createWorkspace (name: string, color: string): Workspace|null {
    const previousActiveWorkspaceId = this.state.activeWorkspaceId
    const nextState = createWorkspace(this.state, name, color)
    if (nextState === this.state) {
      return null
    }

    this.state = nextState
    this.repository.save(this.state)
    this.applyWorkspaceVisibility(previousActiveWorkspaceId, this.state.activeWorkspaceId)
    return getActiveWorkspace(this.state)
  }

  renameWorkspace (workspaceId: WorkspaceId, name: string, color?: string): Workspace|null {
    let nextState = color
      ? updateWorkspaceDetails(this.state, workspaceId, { name, color })
      : renameWorkspace(this.state, workspaceId, name)
    if (!color && nextState !== this.state) {
      nextState = setWorkspaceColor(nextState, workspaceId, getWorkspace(nextState, workspaceId)?.color || '')
    }
    if (nextState === this.state) {
      return null
    }

    this.state = nextState
    this.repository.save(this.state)
    this.applyWorkspaceColors(workspaceId)
    return getWorkspace(this.state, workspaceId)
  }

  switchWorkspace (workspaceId: WorkspaceId): void {
    const previousActiveWorkspaceId = this.state.activeWorkspaceId
    const nextState = activateWorkspace(this.state, workspaceId)
    if (nextState === this.state) {
      if (this.state.activeWorkspaceId === workspaceId) {
        this.applyWorkspaceVisibility(workspaceId, workspaceId)
      }
      return
    }

    this.state = nextState
    this.repository.save(this.state)
    this.applyWorkspaceVisibility(previousActiveWorkspaceId, workspaceId)
  }

  deactivateWorkspace (): void {
    const previousActiveWorkspaceId = this.state.activeWorkspaceId
    const nextState = deactivateWorkspace(this.state)
    if (nextState === this.state) {
      return
    }

    this.state = nextState
    this.repository.save(this.state)
    this.applyWorkspaceVisibility(previousActiveWorkspaceId, null)
  }

  moveActiveTabToActiveWorkspace (): boolean {
    const workspaceId = this.state.activeWorkspaceId
    const tab = this.adapter.activeTab
    if (!workspaceId || !tab) {
      return false
    }

    this.registerTab(workspaceId, tab)
    this.applyWorkspaceColors(workspaceId)
    return true
  }

  async openNewTerminalInActiveWorkspace (): Promise<void> {
    if (!this.state.activeWorkspaceId) {
      return
    }

    await this.adapter.openNewTerminalFromSelector()
  }

  dispose (): void {
    this.tabOpenedSubscription.unsubscribe()
    this.tabClosedSubscription.unsubscribe()
  }

  private onTabOpened (tab: ManagedTab): void {
    if (this.switching || !this.state.activeWorkspaceId) {
      return
    }

    this.registerTab(this.state.activeWorkspaceId, tab)
    this.applyWorkspaceColors(this.state.activeWorkspaceId)
  }

  private onTabClosed (tab: ManagedTab): void {
    this.unregisterTab(tab)
  }

  private applyWorkspaceVisibility (previousWorkspaceId: WorkspaceId|null, nextWorkspaceId: WorkspaceId|null): void {
    this.switching = true
    try {
      if (previousWorkspaceId && previousWorkspaceId !== nextWorkspaceId) {
        for (const tab of this.getTabsForWorkspace(previousWorkspaceId)) {
          this.adapter.detachTab(tab)
        }
      }

      if (nextWorkspaceId) {
        const workspace = getWorkspace(this.state, nextWorkspaceId)
        for (const tab of this.getTabsForWorkspace(nextWorkspaceId)) {
          this.adapter.attachTab(tab)
          this.adapter.applyTabColor(tab, workspace?.color || null)
        }

        const firstTab = this.getTabsForWorkspace(nextWorkspaceId)[0]
        if (firstTab) {
          this.adapter.selectTab(firstTab)
        }
      }
    } finally {
      this.switching = false
    }
  }

  private registerTab (workspaceId: WorkspaceId, tab: ManagedTab): void {
    const previousWorkspaceId = this.workspaceIdByTab.get(tab)
    if (previousWorkspaceId === workspaceId) {
      return
    }

    if (previousWorkspaceId) {
      this.tabsByWorkspaceId.set(
        previousWorkspaceId,
        this.getTabsForWorkspace(previousWorkspaceId).filter(item => item !== tab),
      )
    }

    this.tabsByWorkspaceId.set(workspaceId, [...this.getTabsForWorkspace(workspaceId), tab])
    this.workspaceIdByTab.set(tab, workspaceId)
  }

  private unregisterTab (tab: ManagedTab): void {
    const workspaceId = this.workspaceIdByTab.get(tab)
    if (!workspaceId) {
      return
    }

    this.tabsByWorkspaceId.set(
      workspaceId,
      this.getTabsForWorkspace(workspaceId).filter(item => item !== tab),
    )
    this.workspaceIdByTab.delete(tab)
  }

  private applyWorkspaceColors (workspaceId: WorkspaceId): void {
    const workspace = getWorkspace(this.state, workspaceId)
    if (!workspace) {
      return
    }

    for (const tab of this.getTabsForWorkspace(workspaceId)) {
      this.adapter.applyTabColor(tab, workspace.color)
    }
  }

  private getTabsForWorkspace (workspaceId: WorkspaceId): ManagedTab[] {
    return this.tabsByWorkspaceId.get(workspaceId) || []
  }
}
