import { Injector, NgModule } from '@angular/core'
import { CommonModule } from '@angular/common'
import { FormsModule } from '@angular/forms'
import { NgbModal } from '@ng-bootstrap/ng-bootstrap'
import TabbyCoreModule, {
  AppService,
  CommandProvider,
  ConfigProvider,
  ConfigService,
  HotkeyProvider,
  HotkeysService,
  ProfilesService,
  ToolbarButtonProvider,
} from 'tabby-core'
import { SpaceManagerCommandProvider, openWorkspacePanel } from './commandProvider'
import { SpaceManagerConfigProvider } from './configProvider'
import { SpaceManagerHotkeyProvider } from './hotkeyProvider'
import { SpaceManagerService } from './tabby/spaceManager.service'
import { TabbyWorkspaceAdapter } from './tabby/adapter'
import { WorkspaceRepository } from './tabby/repository'
import { SpaceManagerToolbarButtonProvider } from './toolbarButtonProvider'
import { installWorkspaceToolbarStyles, renderWorkspaceToolbarState } from './ui/workspaceToolbar'
import { WorkspaceFormModalComponent } from './ui/workspaceModals.component'
import { WorkspacePanelComponent } from './ui/workspacePanel.component'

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
    { provide: ToolbarButtonProvider, useClass: SpaceManagerToolbarButtonProvider, multi: true },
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
    WorkspacePanelComponent,
    WorkspaceFormModalComponent,
  ],
  declarations: [
    WorkspacePanelComponent,
    WorkspaceFormModalComponent,
  ],
})
export default class SpaceManagerModule {
  constructor (
    hotkeys: HotkeysService,
    ngbModal: NgbModal,
    injector: Injector,
    config: ConfigService,
  ) {
    installWorkspaceToolbarStyles()

    config.ready$.toPromise().then(() => {
      const spaces = injector.get(SpaceManagerService)
      const renderWorkspaceButtons = () => renderWorkspaceToolbarState(spaces.getRuntimeView())
      setTimeout(renderWorkspaceButtons)
      spaces.runtimeChanged$.subscribe(() => setTimeout(renderWorkspaceButtons))
    })

    hotkeys.hotkey$.subscribe(async hotkey => {
      if (hotkey === 'space-manager.open-panel') {
        openWorkspacePanel(ngbModal)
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
