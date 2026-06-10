import { Observable } from 'rxjs'
import { WorkspaceState } from '../domain/model'

export interface ManagedTab {
  title: string
  customTitle: string
  color: string|null
}

export interface WorkspaceTabSnapshot {
  id: string
  title: string
  color: string|null
}

export interface WorkspaceRepositoryPort {
  load (): WorkspaceState
  save (state: WorkspaceState): void
}

export interface WorkspaceAdapterPort {
  readonly tabOpened$: Observable<ManagedTab>
  readonly tabClosed$: Observable<ManagedTab>
  readonly tabDragActive$: Observable<ManagedTab|null>
  readonly activeTab: ManagedTab|null
  detachTab (tab: ManagedTab): void
  attachTab (tab: ManagedTab): void
  selectTab (tab: ManagedTab|null): void
  applyTabColor (tab: ManagedTab, color: string|null): void
  getTabSnapshot (tab: ManagedTab): WorkspaceTabSnapshot
  openNewTerminalFromSelector (): Promise<ManagedTab|null>
}
