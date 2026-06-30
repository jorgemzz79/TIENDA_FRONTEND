import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AppAlertComponent } from '../../../../core/components/app-alert/app-alert';
import { ConfirmModalComponent } from '../../../../core/components/confirm-modal/confirm-modal';
import { FormatoFechaPipe } from '../../../../core/pipes/formato-fecha.pipe';
import { AuthService } from '../../../../core/services/auth.service';
import { HttpErrorMessageService } from '../../../../core/services/http-error-message.service';
import { Categoria } from '../../models/categoria.model';
import { CategoriasService } from '../../services/categorias.service';

@Component({
  selector: 'app-categorias-list',
  standalone: true,
  imports: [CommonModule, AppAlertComponent, ConfirmModalComponent, FormatoFechaPipe],
  templateUrl: './categorias-list.html',
  styleUrl: './categorias-list.scss'
})
export class CategoriasListComponent implements OnInit {
  private readonly categoriasService = inject(CategoriasService);
  private readonly httpErrorMessageService = inject(HttpErrorMessageService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly categorias = signal<Categoria[]>([]);
  readonly cargando = signal(false);
  readonly eliminandoId = signal<number | null>(null);
  readonly categoriaAEliminar = signal<Categoria | null>(null);
  readonly error = signal('');
  readonly exito = signal('');
  readonly isAdmin = this.authService.isAdmin;
  readonly mensajeConfirmacionEliminar = computed(() => {
    const categoria = this.categoriaAEliminar();
    return categoria
      ? `¿Eliminar la categoría "${categoria.nombre}"? Esta acción no se puede deshacer.`
      : '';
  });

  ngOnInit(): void {
    this.cargarCategorias();
  }

  cargarCategorias(): void {
    this.cargando.set(true);
    this.error.set('');
    this.exito.set('');

    this.categoriasService.listar().subscribe({
      next: (response) => {
        this.categorias.set(response);
        this.cargando.set(false);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al cargar categorías', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudieron cargar las categorías.')
        );
        this.cargando.set(false);
      }
    });
  }

  irANueva(): void {
    this.router.navigate(['/categorias/nueva']);
  }

  irAEditar(categoriaId: number): void {
    this.router.navigate(['/categorias', categoriaId, 'editar']);
  }

  eliminarCategoria(categoria: Categoria): void {
    this.categoriaAEliminar.set(categoria);
  }

  cancelarEliminacion(): void {
    if (this.eliminandoId() !== null) {
      return;
    }

    this.categoriaAEliminar.set(null);
  }

  confirmarEliminacion(): void {
    const categoria = this.categoriaAEliminar();

    if (!categoria) {
      return;
    }

    this.eliminandoId.set(categoria.id);
    this.error.set('');
    this.exito.set('');

    this.categoriasService.eliminar(categoria.id).subscribe({
      next: (response) => {
        this.exito.set(response.message || 'Categoría eliminada correctamente.');
        this.eliminandoId.set(null);
        this.categoriaAEliminar.set(null);
        this.cargarCategorias();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al eliminar categoría', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudo eliminar la categoría.')
        );
        this.eliminandoId.set(null);
        this.categoriaAEliminar.set(null);
      }
    });
  }
}
