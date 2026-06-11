import { Injectable } from '@angular/core'
import { SettingsTabProvider } from 'tabby-settings'
import { WorkspaceSettingsComponent } from './ui/workspaceSettings.component'

@Injectable()
export class SpaceManagerSettingsTabProvider extends SettingsTabProvider {
  id = 'space-manager'
  icon = 'layer-group'
  title = 'Workspaces'
  prioritized = true

  getComponentType (): any {
    return WorkspaceSettingsComponent
  }
}
