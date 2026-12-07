import { NgClass } from '@angular/common';
import { Component, inject } from '@angular/core';
import { NotificationService } from '../../../service/notification.service';

/** Toast area (top-right). Shows success/error messages pushed by components and the HTTP interceptor. */
@Component({
  selector: 'app-alert',
  imports: [NgClass],
  templateUrl: './alert.component.html',
})
export class AlertComponent {
  protected notifications = inject(NotificationService);
}
