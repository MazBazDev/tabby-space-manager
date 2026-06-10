import { ConfigProvider } from 'tabby-core'

export class SpaceManagerConfigProvider extends ConfigProvider {
  defaults = {
    spaceManager: {
      state: null,
    },
    hotkeys: {
      'space-manager.open-panel': [],
      'space-manager.deactivate-workspace': [],
      'space-manager.new-terminal': [],
      'space-manager.move-active-tab': [],
    },
  }
}
