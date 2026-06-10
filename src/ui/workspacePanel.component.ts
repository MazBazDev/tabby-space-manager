import { AfterViewInit, Component, ElementRef, ViewChild } from '@angular/core'
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap'
import { nextWorkspaceName, Workspace, WorkspaceId } from '../domain/model'
import { SpaceManagerService, WorkspaceRuntimeView } from '../tabby/spaceManager.service'
import { WorkspaceFormModalComponent, WorkspaceFormValue } from './workspaceModals.component'

@Component({
  selector: 'workspace-panel',
  template: require('./workspacePanel.component.pug'),
  styles: [`
    .space-manager-panel {
      outline: none;
      min-height: 360px;
    }

    .space-manager-header {
      align-items: center;
      border-bottom: 1px solid rgba(255, 255, 255, .12);
      display: flex;
      gap: 12px;
      justify-content: space-between;
      padding: 14px 16px;
    }

    .space-manager-title {
      font-size: 18px;
      font-weight: 600;
    }

    .space-manager-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: flex-end;
    }

    .space-manager-empty {
      display: flex;
      justify-content: center;
      padding: 48px 16px;
    }

    .space-manager-list {
      display: grid;
      gap: 8px;
      padding: 12px 16px 16px;
    }

    .space-manager-workspace {
      border: 1px solid rgba(255, 255, 255, .12);
      border-radius: 6px;
      overflow: hidden;
    }

    .space-manager-workspace.active {
      border-color: rgba(255, 255, 255, .28);
    }

    .space-manager-workspace-button {
      align-items: center;
      cursor: pointer;
      display: grid;
      gap: 10px;
      grid-template-columns: 14px minmax(0, 1fr) auto auto;
      padding: 10px 12px;
    }

    .space-manager-color,
    .space-manager-tab-color {
      border-radius: 50%;
      display: inline-block;
      height: 10px;
      width: 10px;
    }

    .space-manager-name,
    .space-manager-tab-title {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .space-manager-count,
    .space-manager-muted {
      color: rgba(255, 255, 255, .58);
      font-size: 12px;
    }

    .space-manager-tabs {
      border-top: 1px solid rgba(255, 255, 255, .08);
      display: grid;
      gap: 4px;
      padding: 8px 12px 12px 36px;
    }

    .space-manager-tab {
      align-items: center;
      display: grid;
      gap: 8px;
      grid-template-columns: 10px minmax(0, 1fr);
      min-height: 28px;
    }

    .space-manager-inline-actions {
      padding-top: 6px;
    }

    .space-manager-empty-workspace {
      align-items: center;
      display: flex;
      gap: 10px;
      justify-content: space-between;
      min-height: 34px;
    }
  `],
})
export class WorkspacePanelComponent implements AfterViewInit {
  @ViewChild('panelRoot', { static: false }) panelRoot: ElementRef<HTMLElement>

  views: WorkspaceRuntimeView[] = []

  constructor (
    private spaces: SpaceManagerService,
    private activeModal: NgbActiveModal,
    private ngbModal: NgbModal,
  ) {
    this.refresh()
  }

  ngAfterViewInit (): void {
    setTimeout(() => this.panelRoot?.nativeElement.focus())
  }

  refresh (): void {
    this.views = this.spaces.getRuntimeView()
  }

  close (): void {
    this.activeModal.dismiss('closed')
  }

  onKeyDown (event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.close()
      event.preventDefault()
    }
  }

  async createWorkspace (): Promise<void> {
    const result = await this.openWorkspaceForm('Create Workspace', nextWorkspaceName(this.spaces.getState()))
    if (result) {
      this.spaces.createWorkspace(result.name, result.color)
      this.refresh()
    }
  }

  switchWorkspace (workspaceId: WorkspaceId): void {
    this.spaces.switchWorkspace(workspaceId)
    this.refresh()
  }

  deactivateWorkspace (): void {
    this.spaces.deactivateWorkspace()
    this.refresh()
  }

  async editWorkspace (workspace: Workspace, event?: MouseEvent): Promise<void> {
    event?.stopPropagation()
    const result = await this.openWorkspaceForm('Rename Workspace', workspace.name, workspace.color)
    if (result) {
      this.spaces.renameWorkspace(workspace.id, result.name, result.color)
      this.refresh()
    }
  }

  async newTerminal (): Promise<void> {
    await this.spaces.openNewTerminalInActiveWorkspace()
    this.refresh()
  }

  moveActiveTab (): void {
    this.spaces.moveActiveTabToActiveWorkspace()
    this.refresh()
  }

  get hasActiveWorkspace (): boolean {
    return this.views.some(view => view.active)
  }

  private async openWorkspaceForm (title: string, name: string, color?: string): Promise<WorkspaceFormValue|null> {
    const modal = this.ngbModal.open(WorkspaceFormModalComponent, {
      backdrop: true,
      centered: true,
      keyboard: true,
      scrollable: false,
    })
    modal.componentInstance.title = title
    modal.componentInstance.name = name
    modal.componentInstance.color = color || modal.componentInstance.color

    try {
      return await modal.result
    } catch {
      return null
    } finally {
      setTimeout(() => this.panelRoot?.nativeElement.focus())
    }
  }
}
