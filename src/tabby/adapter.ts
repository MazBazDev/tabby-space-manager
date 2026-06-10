import { Injectable } from '@angular/core'
import { BaseTabComponent, AppService, PartialProfile, Profile, ProfilesService } from 'tabby-core'
import { Observable } from 'rxjs'
import { ManagedTab, WorkspaceAdapterPort, WorkspaceTabSnapshot } from './ports'

@Injectable()
export class TabbyWorkspaceAdapter implements WorkspaceAdapterPort {
  constructor (
    private app: AppService,
    private profiles: ProfilesService,
  ) {}

  get tabOpened$ (): Observable<ManagedTab> {
    return this.app.tabOpened$
  }

  get tabClosed$ (): Observable<ManagedTab> {
    return this.app.tabRemoved$
  }

  get tabDragActive$ (): Observable<ManagedTab|null> {
    return this.app.tabDragActive$
  }

  get activeTab (): ManagedTab|null {
    return this.app.activeTab
  }

  getVisibleTabs (): ManagedTab[] {
    return this.app.tabs
  }

  isVisible (tab: ManagedTab): boolean {
    return this.app.tabs.includes(tab as BaseTabComponent)
  }

  detachTab (tab: ManagedTab): void {
    if (this.isVisible(tab)) {
      this.app.removeTab(tab as BaseTabComponent)
    }
  }

  attachTab (tab: ManagedTab): void {
    if (!this.isVisible(tab)) {
      this.app.addTabRaw(tab as BaseTabComponent)
    }
  }

  selectTab (tab: ManagedTab|null): void {
    this.app.selectTab(tab as BaseTabComponent|null)
  }

  applyTabColor (tab: ManagedTab, color: string|null): void {
    tab.color = color
  }

  getTabSnapshot (tab: ManagedTab): WorkspaceTabSnapshot {
    return {
      id: this.getTabId(tab),
      title: tab.title || tab.customTitle || 'Terminal',
      color: tab.color,
    }
  }

  async openNewTerminalFromSelector (): Promise<ManagedTab|null> {
    const profile = await this.profiles.showProfileSelector()
    if (!profile) {
      return null
    }

    return this.profiles.openNewTabForProfile(profile as PartialProfile<Profile>)
  }

  private getTabId (tab: ManagedTab): string {
    const existingId = (tab as any).__spaceManagerTabId
    if (existingId) {
      return existingId
    }

    const id = `tab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    ;(tab as any).__spaceManagerTabId = id
    return id
  }
}
