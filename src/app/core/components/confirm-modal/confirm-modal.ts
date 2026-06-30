import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-confirm-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './confirm-modal.html',
  styleUrl: './confirm-modal.scss'
})
export class ConfirmModalComponent {
  @Input() visible = false;
  @Input() titulo = 'Confirmar accion';
  @Input() mensaje = '';
  @Input() textoAceptar = 'Aceptar';
  @Input() textoCancelar = 'Cancelar';
  @Input() procesando = false;

  @Output() confirmar = new EventEmitter<void>();
  @Output() cancelar = new EventEmitter<void>();
}
