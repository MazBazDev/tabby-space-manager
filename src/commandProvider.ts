import { Injectable, Injector } from '@angular/core'
import { AppService, Command, CommandContext, CommandProvider } from 'tabby-core'
import { SettingsTabComponent } from 'tabby-settings'
import { SpaceManagerService } from './tabby/spaceManager.service'
import { workspaceToolbarIcon } from './ui/workspaceToolbar'

export const WORKSPACE_SETTINGS_TAB_ID = 'space-manager'

export function openWorkspaceSettings (app: AppService): void {
  const settingsTab = app.tabs.find(tab => tab instanceof SettingsTabComponent)
  if (settingsTab) {
    ;(settingsTab as SettingsTabComponent).activeTab = WORKSPACE_SETTINGS_TAB_ID
    app.selectTab(settingsTab)
    return
  }

  app.openNewTabRaw({
    type: SettingsTabComponent,
    inputs: { activeTab: WORKSPACE_SETTINGS_TAB_ID },
  })
}

@Injectable()
export class SpaceManagerCommandProvider extends CommandProvider {
  constructor (
    private app: AppService,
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
      weight: -100 + index,
      run: async () => spaces.switchWorkspace(workspace.id),
    } as Command))

    return [
      ...workspaceCommands,
      {
        id: 'space-manager.open-panel',
        label: 'Workspace: Open Settings',
        sublabel: 'Space Manager',
        run: async () => openWorkspaceSettings(this.app),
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
