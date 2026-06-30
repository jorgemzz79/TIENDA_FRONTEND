import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { AppAlertComponent } from '../../../../core/components/app-alert/app-alert';
import { ConfirmModalComponent } from '../../../../core/components/confirm-modal/confirm-modal';
import { AuthService } from '../../../../core/services/auth.service';
import { HttpErrorMessageService } from '../../../../core/services/http-error-message.service';
import { Categoria } from '../../../categorias/models/categoria.model';
import { CategoriasService } from '../../../categorias/services/categorias.service';
import { Marca } from '../../../marcas/models/marca.model';
import { MarcasService } from '../../../marcas/services/marcas.service';
import { UnidadMedida } from '../../../unidades-medida/models/unidad-medida.model';
import { UnidadesMedidaService } from '../../../unidades-medida/services/unidades-medida.service';
import { Producto } from '../../models/producto.model';
import { ProductosService } from '../../services/productos.service';

@Component({
  selector: 'app-productos-list',
  standalone: true,
  imports: [CommonModule, FormsModule, AppAlertComponent, ConfirmModalComponent],
  templateUrl: './productos-list.html',
  styleUrl: './productos-list.scss'
})
export class ProductosListComponent implements OnInit {
  private readonly productosService = inject(ProductosService);
  private readonly categoriasService = inject(CategoriasService);
  private readonly marcasService = inject(MarcasService);
  private readonly unidadesMedidaService = inject(UnidadesMedidaService);
  private readonly httpErrorMessageService = inject(HttpErrorMessageService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly productos = signal<Producto[]>([]);
  readonly categorias = signal<Categoria[]>([]);
  readonly marcas = signal<Marca[]>([]);
  readonly unidades = signal<UnidadMedida[]>([]);
  readonly cargando = signal(false);
  readonly buscando = signal(false);
  readonly eliminandoId = signal<number | null>(null);
  readonly productoAEliminar = signal<Producto | null>(null);
  readonly error = signal('');
  readonly exito = signal('');
  readonly isAdmin = this.authService.isAdmin;
  busqueda = '';

  readonly mensajeConfirmacionEliminar = computed(() => {
    const producto = this.productoAEliminar();
    return producto
      ? `Eliminar el producto "${producto.nombre}"? Esta accion no se puede deshacer.`
      : '';
  });

  ngOnInit(): void {
    this.cargarCatalogos();
    this.cargarProductos();
  }

  cargarCatalogos(): void {
    this.categoriasService.listar().subscribe({
      next: (response) => this.categorias.set(response),
      error: (err: HttpErrorResponse) => {
        console.error('Error al cargar categorias para productos', err);
      }
    });

    this.marcasService.listar().subscribe({
      next: (response) => this.marcas.set(response),
      error: (err: HttpErrorResponse) => {
        console.error('Error al cargar marcas para productos', err);
      }
    });

    this.unidadesMedidaService.listar().subscribe({
      next: (response) => this.unidades.set(response),
      error: (err: HttpErrorResponse) => {
        console.error('Error al cargar unidades de medida para productos', err);
      }
    });
  }

  cargarProductos(): void {
    this.cargando.set(true);
    this.error.set('');
    this.exito.set('');

    this.productosService.listar().subscribe({
      next: (response) => {
        this.productos.set(response);
        this.cargando.set(false);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al cargar productos', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudieron cargar los productos.')
        );
        this.cargando.set(false);
      }
    });
  }

  buscar(): void {
    const query = this.busqueda.trim();

    if (query.length === 0) {
      this.cargarProductos();
      return;
    }

    if (query.length < 2) {
      this.error.set('La busqueda debe tener al menos 2 caracteres.');
      return;
    }

    this.buscando.set(true);
    this.error.set('');
    this.exito.set('');

    this.productosService.buscar(query).subscribe({
      next: (response) => {
        this.productos.set(response);
        this.buscando.set(false);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al buscar productos', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudieron buscar los productos.')
        );
        this.buscando.set(false);
      }
    });
  }

  limpiarBusqueda(): void {
    this.busqueda = '';
    this.cargarProductos();
  }

  irANuevo(): void {
    this.router.navigate(['/productos/nuevo']);
  }

  irAEditar(productoId: number): void {
    this.router.navigate(['/productos', productoId, 'editar']);
  }

  eliminarProducto(producto: Producto): void {
    this.productoAEliminar.set(producto);
  }

  cancelarEliminacion(): void {
    if (this.eliminandoId() !== null) {
      return;
    }

    this.productoAEliminar.set(null);
  }

  confirmarEliminacion(): void {
    const producto = this.productoAEliminar();

    if (!producto) {
      return;
    }

    this.eliminandoId.set(producto.id);
    this.error.set('');
    this.exito.set('');

    this.productosService.eliminar(producto.id).subscribe({
      next: (response) => {
        this.exito.set(response.message || 'Producto eliminado correctamente.');
        this.eliminandoId.set(null);
        this.productoAEliminar.set(null);
        this.cargarProductos();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al eliminar producto', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudo eliminar el producto.')
        );
        this.eliminandoId.set(null);
        this.productoAEliminar.set(null);
      }
    });
  }

  obtenerCategoriaNombre(categoriaId: number): string {
    return this.categorias().find((categoria) => categoria.id === categoriaId)?.nombre ?? '-';
  }

  obtenerMarcaNombre(marcaId: number | null): string {
    if (!marcaId) {
      return '-';
    }

    return this.marcas().find((marca) => marca.id === marcaId)?.nombre ?? '-';
  }

  obtenerUnidadNombre(unidadId: number | null): string {
    if (!unidadId) {
      return '-';
    }

    return this.unidades().find((unidad) => unidad.id === unidadId)?.nombre ?? '-';
  }
}
