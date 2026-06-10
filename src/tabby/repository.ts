import { ConfigService } from 'tabby-core'
import { normalizeState, WorkspaceState } from '../domain/model'

export class WorkspaceRepository {
  constructor (
    private config: ConfigService,
  ) {}

  load (): WorkspaceState {
    return normalizeState(this.getReadonlyConfig().state)
  }

  save (state: WorkspaceState): void {
    this.getWritableConfig().state = state
    this.config.save()
  }

  private getReadonlyConfig (): any {
    return this.config.store?.spaceManager || {}
  }

  private getWritableConfig (): any {
    this.config.store ??= {}
    this.config.store.spaceManager ??= {}
    return this.config.store.spaceManager
  }
}
