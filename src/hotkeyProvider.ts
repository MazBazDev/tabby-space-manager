import { HotkeyProvider, HotkeyDescription } from 'tabby-core'

export class SpaceManagerHotkeyProvider extends HotkeyProvider {
  async provide (): Promise<HotkeyDescription[]> {
    return [
      { id: 'space-manager.open-panel', name: 'Open Workspace Settings' },
      { id: 'space-manager.deactivate-workspace', name: 'Deactivate Workspace' },
      { id: 'space-manager.new-terminal', name: 'New Terminal In Active Workspace' },
      { id: 'space-manager.move-active-tab', name: 'Move Active Tab To Active Workspace' },
    ]
  }
}
