import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AppAlertComponent } from '../../../../core/components/app-alert/app-alert';
import { ConfirmModalComponent } from '../../../../core/components/confirm-modal/confirm-modal';
import { FormatoFechaPipe } from '../../../../core/pipes/formato-fecha.pipe';
import { AuthService } from '../../../../core/services/auth.service';
import { HttpErrorMessageService } from '../../../../core/services/http-error-message.service';
import { Marca } from '../../models/marca.model';
import { MarcasService } from '../../services/marcas.service';

@Component({
  selector: 'app-marcas-list',
  standalone: true,
  imports: [CommonModule, AppAlertComponent, ConfirmModalComponent, FormatoFechaPipe],
  templateUrl: './marcas-list.html',
  styleUrl: './marcas-list.scss'
})
export class MarcasListComponent implements OnInit {
  private readonly marcasService = inject(MarcasService);
  private readonly httpErrorMessageService = inject(HttpErrorMessageService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly marcas = signal<Marca[]>([]);
  readonly cargando = signal(false);
  readonly eliminandoId = signal<number | null>(null);
  readonly marcaAEliminar = signal<Marca | null>(null);
  readonly error = signal('');
  readonly exito = signal('');
  readonly isAdmin = this.authService.isAdmin;
  readonly mensajeConfirmacionEliminar = computed(() => {
    const marca = this.marcaAEliminar();
    return marca ? `¿Eliminar la marca "${marca.nombre}"? Esta acción no se puede deshacer.` : '';
  });

  ngOnInit(): void {
    this.cargarMarcas();
  }

  cargarMarcas(): void {
    this.cargando.set(true);
    this.error.set('');
    this.exito.set('');

    this.marcasService.listar().subscribe({
      next: (response) => {
        this.marcas.set(response);
        this.cargando.set(false);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al cargar marcas', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudieron cargar las marcas.')
        );
        this.cargando.set(false);
      }
    });
  }

  irANueva(): void {
    this.router.navigate(['/marcas/nueva']);
  }

  irAEditar(marcaId: number): void {
    this.router.navigate(['/marcas', marcaId, 'editar']);
  }

  eliminarMarca(marca: Marca): void {
    this.marcaAEliminar.set(marca);
  }

  cancelarEliminacion(): void {
    if (this.eliminandoId() !== null) {
      return;
    }

    this.marcaAEliminar.set(null);
  }

  confirmarEliminacion(): void {
    const marca = this.marcaAEliminar();

    if (!marca) {
      return;
    }

    this.eliminandoId.set(marca.id);
    this.error.set('');
    this.exito.set('');

    this.marcasService.eliminar(marca.id).subscribe({
      next: (response) => {
        this.exito.set(response.message || 'Marca eliminada correctamente.');
        this.eliminandoId.set(null);
        this.marcaAEliminar.set(null);
        this.cargarMarcas();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al eliminar marca', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudo eliminar la marca.')
        );
        this.eliminandoId.set(null);
        this.marcaAEliminar.set(null);
      }
    });
  }
}
