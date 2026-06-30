import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

export type AppAlertTipo = 'exito' | 'error' | 'carga';

@Component({
  selector: 'app-alert',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './app-alert.html',
  styleUrl: './app-alert.scss'
})
export class AppAlertComponent {
  @Input() tipo: AppAlertTipo = 'error';
  @Input() mensaje = '';
  @Input() visible = false;
}
