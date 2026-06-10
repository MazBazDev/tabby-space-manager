import { Component } from '@angular/core'
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap'
import { DEFAULT_WORKSPACE_COLOR, isColor } from '../domain/model'

export interface WorkspaceFormValue {
  name: string
  color: string
}

@Component({
  selector: 'workspace-form-modal',
  template: `
    <div class="modal-header">
      <h5 class="modal-title">{{ title }}</h5>
      <button type="button" class="close" (click)="cancel()">&times;</button>
    </div>
    <form (ngSubmit)="submit()">
      <div class="modal-body">
        <div class="form-group">
          <label>Name</label>
          <input class="form-control" name="name" [(ngModel)]="name" autofocus>
        </div>
        <div class="form-group">
          <label>Color</label>
          <input class="form-control" type="color" name="color" [(ngModel)]="color">
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" (click)="cancel()">Cancel</button>
        <button type="submit" class="btn btn-primary" [disabled]="!canSubmit()">Save</button>
      </div>
    </form>
  `,
})
export class WorkspaceFormModalComponent {
  title = 'Workspace'
  name = ''
  color = DEFAULT_WORKSPACE_COLOR

  constructor (
    private activeModal: NgbActiveModal,
  ) {}

  canSubmit (): boolean {
    return Boolean(this.name.trim()) && isColor(this.color)
  }

  submit (): void {
    if (this.canSubmit()) {
      this.activeModal.close({ name: this.name.trim(), color: this.color } as WorkspaceFormValue)
    }
  }

  cancel (): void {
    this.activeModal.dismiss('cancelled')
  }
}
