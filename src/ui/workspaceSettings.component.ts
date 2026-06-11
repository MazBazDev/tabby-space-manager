import { Component, HostBinding, OnDestroy } from '@angular/core'
import { PlatformService } from 'tabby-core'
import { Subscription } from 'rxjs'
import { DEFAULT_WORKSPACE_COLOR, isColor, nextWorkspaceName, Workspace, WorkspaceId } from '../domain/model'
import { SpaceManagerService, WorkspaceRuntimeView } from '../tabby/spaceManager.service'

@Component({
  selector: 'workspace-settings',
  template: require('./workspaceSettings.component.pug'),
  styles: [`
    .space-manager-settings {
      max-width: 960px;
    }

    .space-manager-actions,
    .space-manager-create,
    .space-manager-edit,
    .space-manager-heading,
    .space-manager-summary {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .space-manager-heading {
      justify-content: space-between;
      margin-bottom: 18px;
    }

    .space-manager-heading h3 {
      margin: 0;
    }

    .space-manager-summary {
      color: rgba(255, 255, 255, .58);
      font-size: 12px;
    }

    .space-manager-create-line {
      align-items: end;
      display: grid;
      gap: 8px;
      grid-template-columns: minmax(180px, 1fr) 54px auto;
      max-width: 560px;
    }

    .space-manager-list {
      margin-top: 4px;
    }

    .space-manager-item {
      align-items: center;
      display: grid;
      gap: 12px;
      grid-template-columns: 14px minmax(0, 1fr) auto;
      min-height: 58px;
    }

    .space-manager-item.is-active {
      background: color-mix(in srgb, var(--bs-body-color) 5%, transparent);
    }

    .space-manager-color {
      border-radius: 50%;
      display: inline-block;
      height: 10px;
      width: 10px;
    }

    .space-manager-title-row {
      align-items: center;
      display: flex;
      gap: 8px;
      min-width: 0;
    }

    .space-manager-name {
      font-weight: 600;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .space-manager-meta {
      color: rgba(255, 255, 255, .58);
      font-size: 12px;
    }

    .space-manager-active-badge {
      border: 1px solid rgba(255, 255, 255, .16);
      border-radius: 999px;
      color: rgba(255, 255, 255, .72);
      flex: 0 0 auto;
      font-size: 10px;
      line-height: 1;
      padding: 3px 6px;
      text-transform: uppercase;
    }

    .space-manager-fields {
      display: grid;
      gap: 8px;
      grid-template-columns: minmax(160px, 1fr) 52px;
      min-width: min(360px, 100%);
    }

    .space-manager-fields input[type="color"] {
      min-width: 52px;
      padding: 2px 4px;
    }

    @media (max-width: 760px) {
      .space-manager-create-line,
      .space-manager-item {
        grid-template-columns: 1fr;
      }

      .space-manager-actions {
        justify-content: flex-start;
      }
    }
  `],
})
export class WorkspaceSettingsComponent implements OnDestroy {
  @HostBinding('class.content-box') contentBox = true

  views: WorkspaceRuntimeView[] = []
  newName = ''
  newColor = DEFAULT_WORKSPACE_COLOR
  editingWorkspaceId: WorkspaceId|null = null
  editName = ''
  editColor = DEFAULT_WORKSPACE_COLOR

  private runtimeChangedSubscription: Subscription

  constructor (
    private spaces: SpaceManagerService,
    private platform: PlatformService,
  ) {
    this.refresh()
    this.resetCreateForm()
    this.runtimeChangedSubscription = this.spaces.runtimeChanged$.subscribe(() => this.refresh())
  }

  ngOnDestroy (): void {
    this.runtimeChangedSubscription.unsubscribe()
  }

  refresh (): void {
    this.views = this.spaces.getRuntimeView()
  }

  get totalTerminals (): number {
    return this.views.reduce((count, view) => count + view.tabs.length, 0)
  }

  get activeWorkspaceName (): string|null {
    return this.views.find(view => view.active)?.workspace.name || null
  }

  createWorkspace (): void {
    if (!this.canCreate()) {
      return
    }

    this.spaces.createWorkspace(this.newName, this.newColor)
    this.resetCreateForm()
    this.refresh()
  }

  startEdit (workspace: Workspace): void {
    this.editingWorkspaceId = workspace.id
    this.editName = workspace.name
    this.editColor = workspace.color
  }

  cancelEdit (): void {
    this.editingWorkspaceId = null
    this.editName = ''
    this.editColor = DEFAULT_WORKSPACE_COLOR
  }

  saveEdit (workspaceId: WorkspaceId): void {
    if (!this.canSaveEdit()) {
      return
    }

    this.spaces.renameWorkspace(workspaceId, this.editName, this.editColor)
    this.cancelEdit()
    this.refresh()
  }

  activateWorkspace (workspaceId: WorkspaceId): void {
    this.spaces.switchWorkspace(workspaceId)
    this.refresh()
  }

  deactivateWorkspace (): void {
    this.spaces.deactivateWorkspace()
    this.refresh()
  }

  async deleteWorkspace (view: WorkspaceRuntimeView): Promise<void> {
    const response = await this.platform.showMessageBox({
      type: 'warning',
      message: `Delete "${view.workspace.name}"? Terminals will stay open.`,
      buttons: ['Delete', 'Cancel'],
      defaultId: 1,
      cancelId: 1,
    })
    if (response.response !== 0) {
      return
    }

    this.spaces.deleteWorkspace(view.workspace.id)
    if (this.editingWorkspaceId === view.workspace.id) {
      this.cancelEdit()
    }
    this.refresh()
  }

  canCreate (): boolean {
    return Boolean(this.newName.trim()) && isColor(this.newColor)
  }

  canSaveEdit (): boolean {
    return Boolean(this.editName.trim()) && isColor(this.editColor)
  }

  private resetCreateForm (): void {
    this.newName = nextWorkspaceName(this.spaces.getState())
    this.newColor = DEFAULT_WORKSPACE_COLOR
  }
}
