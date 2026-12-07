import { Component, EventEmitter, Input, Output } from '@angular/core';

/**
 * Reusable confirmation dialog shown before every delete.
 * Parent → child: @Input title / message / busy.
 * Child → parent: @Output confirmed / cancelled (EventEmitter) — the parent decides what to do.
 */
@Component({
  selector: 'app-confirm-dialog',
  templateUrl: './confirm-dialog.component.html',
})
export class ConfirmDialogComponent {
  @Input() title = 'Please confirm';
  @Input({ required: true }) message = '';
  @Input() confirmLabel = 'Delete';
  @Input() busy = false; // disables the buttons while the DELETE request is running

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();
}
