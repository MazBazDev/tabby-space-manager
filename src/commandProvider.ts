import { Injectable, Injector } from '@angular/core'
import { NgbModal } from '@ng-bootstrap/ng-bootstrap'
import { Command, CommandContext, CommandLocation, CommandProvider } from 'tabby-core'
import { SpaceManagerService } from './tabby/spaceManager.service'
import { WorkspacePanelComponent } from './ui/workspacePanel.component'
import { workspaceToolbarIcon } from './ui/workspaceToolbar'

export function openWorkspacePanel (ngbModal: NgbModal): void {
  const modal = ngbModal.open(WorkspacePanelComponent, {
    backdrop: true,
    centered: true,
    keyboard: true,
    scrollable: false,
    size: 'lg',
  })

  modal.result.catch(() => undefined)
}

@Injectable()
export class SpaceManagerCommandProvider extends CommandProvider {
  constructor (
    private ngbModal: NgbModal,
    private injector: Injector,
  ) {
    super()
  }

  async provide (_context: CommandContext): Promise<Command[]> {
    const spaces = this.injector.get(SpaceManagerService)
    const state = spaces.getState()
    const runtimeViewByWorkspaceId = new Map(spaces.getRuntimeView().map(view => [view.workspace.id, view]))
    const workspaceCommands = state.workspaces.map((workspace, index) => ({
      id: `space-manager.workspace.${workspace.id}`,
      label: workspace.name,
      sublabel: 'Workspace',
      icon: workspaceToolbarIcon(
        workspace.id,
        workspace.name,
        workspace.color,
        state.activeWorkspaceId === workspace.id,
        runtimeViewByWorkspaceId.get(workspace.id)?.tabs.length || 0,
      ),
      locations: [CommandLocation.LeftToolbar],
      weight: -100 + index,
      run: async () => spaces.switchWorkspace(workspace.id),
    } as Command))

    return [
      ...workspaceCommands,
      {
        id: 'space-manager.open-panel',
        label: 'Workspace: Open Panel',
        sublabel: 'Space Manager',
        run: async () => openWorkspacePanel(this.ngbModal),
      },
      {
        id: 'space-manager.deactivate-workspace',
        label: 'Workspace: Deactivate',
        sublabel: 'Space Manager',
        run: async () => spaces.deactivateWorkspace(),
      },
      {
        id: 'space-manager.new-terminal',
        label: 'Workspace: New Terminal',
        sublabel: 'Space Manager',
        run: async () => spaces.openNewTerminalInActiveWorkspace(),
      },
      {
        id: 'space-manager.move-active-tab',
        label: 'Workspace: Move Active Tab',
        sublabel: 'Space Manager',
        run: async () => {
          spaces.moveActiveTabToActiveWorkspace()
        },
      },
    ]
  }
}
