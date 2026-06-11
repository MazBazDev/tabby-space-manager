import { Injector, NgModule } from '@angular/core'
import { CommonModule } from '@angular/common'
import { FormsModule } from '@angular/forms'
import TabbyCoreModule, {
  AppService,
  CommandProvider,
  ConfigProvider,
  ConfigService,
  HotkeyProvider,
  HotkeysService,
  ProfilesService,
} from 'tabby-core'
import { SettingsTabProvider } from 'tabby-settings'
import { SpaceManagerCommandProvider, openWorkspaceSettings } from './commandProvider'
import { SpaceManagerConfigProvider } from './configProvider'
import { SpaceManagerHotkeyProvider } from './hotkeyProvider'
import { SpaceManagerSettingsTabProvider } from './settingsProvider'
import { SpaceManagerService } from './tabby/spaceManager.service'
import { TabbyWorkspaceAdapter } from './tabby/adapter'
import { WorkspaceRepository } from './tabby/repository'
import { installWorkspaceToolbarStyles, renderWorkspaceToolbarState } from './ui/workspaceToolbar'
import { WorkspaceSettingsComponent } from './ui/workspaceSettings.component'

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    TabbyCoreModule,
  ],
  providers: [
    { provide: CommandProvider, useClass: SpaceManagerCommandProvider, multi: true },
    { provide: ConfigProvider, useClass: SpaceManagerConfigProvider, multi: true },
    { provide: HotkeyProvider, useClass: SpaceManagerHotkeyProvider, multi: true },
    { provide: SettingsTabProvider, useClass: SpaceManagerSettingsTabProvider, multi: true },
    {
      provide: WorkspaceRepository,
      useFactory: (config: ConfigService) => new WorkspaceRepository(config),
      deps: [ConfigService],
    },
    {
      provide: TabbyWorkspaceAdapter,
      useFactory: (app: AppService, profiles: ProfilesService) => new TabbyWorkspaceAdapter(app, profiles),
      deps: [AppService, ProfilesService],
    },
    {
      provide: SpaceManagerService,
      useFactory: (repository: WorkspaceRepository, adapter: TabbyWorkspaceAdapter) => new SpaceManagerService(repository, adapter),
      deps: [WorkspaceRepository, TabbyWorkspaceAdapter],
    },
  ],
  entryComponents: [
    WorkspaceSettingsComponent,
  ],
  declarations: [
    WorkspaceSettingsComponent,
  ],
})
export default class SpaceManagerModule {
  constructor (
    hotkeys: HotkeysService,
    injector: Injector,
    config: ConfigService,
    app: AppService,
  ) {
    installWorkspaceToolbarStyles()

    config.ready$.toPromise().then(() => {
      const spaces = injector.get(SpaceManagerService)
      let pendingRenderRetry: number|null = null
      let renderAttempts = 0
      const renderWorkspaceButtons = (resetAttempts = false) => {
        if (resetAttempts) {
          renderAttempts = 0
        }
        if (pendingRenderRetry) {
          clearTimeout(pendingRenderRetry)
          pendingRenderRetry = null
        }

        const rendered = renderWorkspaceToolbarState(
          spaces.getRuntimeView(),
          {
            switchWorkspace: workspaceId => spaces.switchWorkspace(workspaceId),
            moveDraggedTabToWorkspace: workspaceId => spaces.moveDraggedTabToWorkspace(workspaceId),
            canDropDraggedTab: () => Boolean(spaces.getDraggedTab()),
          },
        )
        if (!rendered) {
          renderAttempts++
          if (renderAttempts <= 50) {
            pendingRenderRetry = setTimeout(() => renderWorkspaceButtons(), 100) as any
          }
        } else {
          renderAttempts = 0
        }
      }

      renderWorkspaceButtons(true)
      spaces.runtimeChanged$.subscribe(() => renderWorkspaceButtons(true))
    })

    hotkeys.hotkey$.subscribe(async hotkey => {
      if (hotkey === 'space-manager.open-panel') {
        openWorkspaceSettings(app)
      }
      if (hotkey === 'space-manager.deactivate-workspace') {
        injector.get(SpaceManagerService).deactivateWorkspace()
      }
      if (hotkey === 'space-manager.new-terminal') {
        await injector.get(SpaceManagerService).openNewTerminalInActiveWorkspace()
      }
      if (hotkey === 'space-manager.move-active-tab') {
        injector.get(SpaceManagerService).moveActiveTabToActiveWorkspace()
      }
    })
  }
}
