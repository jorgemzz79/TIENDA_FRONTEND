import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AppAlertComponent } from '../../../../core/components/app-alert/app-alert';
import { ConfirmModalComponent } from '../../../../core/components/confirm-modal/confirm-modal';
import { FormatoFechaPipe } from '../../../../core/pipes/formato-fecha.pipe';
import { AuthService } from '../../../../core/services/auth.service';
import { HttpErrorMessageService } from '../../../../core/services/http-error-message.service';
import { UnidadMedida } from '../../models/unidad-medida.model';
import { UnidadesMedidaService } from '../../services/unidades-medida.service';

@Component({
  selector: 'app-unidades-medida-list',
  standalone: true,
  imports: [CommonModule, AppAlertComponent, ConfirmModalComponent, FormatoFechaPipe],
  templateUrl: './unidades-medida-list.html',
  styleUrl: './unidades-medida-list.scss'
})
export class UnidadesMedidaListComponent implements OnInit {
  private readonly unidadesMedidaService = inject(UnidadesMedidaService);
  private readonly httpErrorMessageService = inject(HttpErrorMessageService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly unidades = signal<UnidadMedida[]>([]);
  readonly cargando = signal(false);
  readonly eliminandoId = signal<number | null>(null);
  readonly unidadAEliminar = signal<UnidadMedida | null>(null);
  readonly error = signal('');
  readonly exito = signal('');
  readonly isAdmin = this.authService.isAdmin;
  readonly mensajeConfirmacionEliminar = computed(() => {
    const unidad = this.unidadAEliminar();
    return unidad
      ? `Eliminar la unidad de medida "${unidad.nombre}"? Esta accion no se puede deshacer.`
      : '';
  });

  ngOnInit(): void {
    this.cargarUnidades();
  }

  cargarUnidades(): void {
    this.cargando.set(true);
    this.error.set('');
    this.exito.set('');

    this.unidadesMedidaService.listar().subscribe({
      next: (response) => {
        this.unidades.set(response);
        this.cargando.set(false);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al cargar unidades de medida', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(
            err,
            'No se pudieron cargar las unidades de medida.'
          )
        );
        this.cargando.set(false);
      }
    });
  }

  irANueva(): void {
    this.router.navigate(['/unidades-medida/nueva']);
  }

  irAEditar(unidadId: number): void {
    this.router.navigate(['/unidades-medida', unidadId, 'editar']);
  }

  eliminarUnidad(unidad: UnidadMedida): void {
    this.unidadAEliminar.set(unidad);
  }

  cancelarEliminacion(): void {
    if (this.eliminandoId() !== null) {
      return;
    }

    this.unidadAEliminar.set(null);
  }

  confirmarEliminacion(): void {
    const unidad = this.unidadAEliminar();

    if (!unidad) {
      return;
    }

    this.eliminandoId.set(unidad.id);
    this.error.set('');
    this.exito.set('');

    this.unidadesMedidaService.eliminar(unidad.id).subscribe({
      next: (response) => {
        this.exito.set(response.message || 'Unidad de medida eliminada correctamente.');
        this.eliminandoId.set(null);
        this.unidadAEliminar.set(null);
        this.cargarUnidades();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al eliminar unidad de medida', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(
            err,
            'No se pudo eliminar la unidad de medida.'
          )
        );
        this.eliminandoId.set(null);
        this.unidadAEliminar.set(null);
      }
    });
  }
}
