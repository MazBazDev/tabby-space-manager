import { Injectable } from '@angular/core'
import { NgbModal } from '@ng-bootstrap/ng-bootstrap'
import { ToolbarButton, ToolbarButtonProvider } from 'tabby-core'
import { openWorkspacePanel } from './commandProvider'

const WORKSPACE_ICON = `
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="4" width="7" height="7" rx="1.5"></rect>
    <rect x="14" y="4" width="7" height="7" rx="1.5"></rect>
    <rect x="3" y="15" width="7" height="5" rx="1.5"></rect>
    <rect x="14" y="15" width="7" height="5" rx="1.5"></rect>
  </svg>
`

@Injectable()
export class SpaceManagerToolbarButtonProvider extends ToolbarButtonProvider {
  constructor (
    private ngbModal: NgbModal,
  ) {
    super()
  }

  provide (): ToolbarButton[] {
    return [
      {
        title: 'Manage Workspaces',
        icon: WORKSPACE_ICON,
        weight: 9,
        click: () => openWorkspacePanel(this.ngbModal),
      },
    ]
  }
}
