import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { AuthService } from '../../../../core/services/auth.service';
import { AperturasCajaService } from '../../../aperturas-caja/services/aperturas-caja.service';
import { UsuariosService } from '../../../usuarios/services/usuarios.service';
import { Usuario } from '../../../usuarios/models/usuario.model';
import { Venta } from '../../models/venta.model';
import { VentasService } from '../../services/ventas.service';

@Component({
  selector: 'app-ventas-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ventas-list.html',
  styleUrl: './ventas-list.scss'
})
export class VentasListComponent implements OnInit {
  private readonly ventasService = inject(VentasService);
  private readonly usuariosService = inject(UsuariosService);
  private readonly aperturasCajaService = inject(AperturasCajaService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly ventas = signal<Venta[]>([]);
  readonly usuarios = signal<Usuario[]>([]);

  readonly cargando = signal(false);
  readonly cargandoCatalogos = signal(false);
  readonly cancelandoVentaId = signal<number | null>(null);
  readonly error = signal('');
  readonly exito = signal('');

  readonly currentUser = this.authService.currentUser;
  readonly isAdmin = this.authService.isAdmin;
  readonly puedeCancelar = computed(() => this.isAdmin());

  aperturaIdSeleccionada: number | null = null;
  usuarioIdSeleccionado: number | null = null;

  ngOnInit(): void {
    if (this.isAdmin()) {
      this.cargarCatalogos();
      return;
    }

    this.cargarVentasDeMiApertura();
  }

  cargarCatalogos(): void {
    if (!this.isAdmin()) {
      this.cargarVentasDeMiApertura();
      return;
    }

    this.cargandoCatalogos.set(true);
    this.error.set('');

    this.usuariosService.listar().subscribe({
      next: (usuariosResponse) => {
        this.usuarios.set(usuariosResponse);
        this.cargandoCatalogos.set(false);
        this.cargarVentas();
      },
      error: (err) => {
        console.error('Error al cargar usuarios', err);
        this.error.set('No se pudieron cargar los usuarios.');
        this.cargandoCatalogos.set(false);
      }
    });
  }

  cargarVentasDeMiApertura(): void {
    this.cargando.set(true);
    this.error.set('');
    this.exito.set('');

    this.aperturasCajaService.obtenerMiActiva().subscribe({
      next: (apertura) => {
        this.aperturaIdSeleccionada = apertura.id;

        this.ventasService.listarPorApertura(apertura.id).subscribe({
          next: (response) => {
            this.ventas.set(response);
            this.cargando.set(false);
          },
          error: (err) => {
            console.error('Error al cargar ventas de mi apertura', err);
            this.error.set('No se pudieron cargar las ventas.');
            this.cargando.set(false);
          }
        });
      },
      error: (err) => {
        this.ventas.set([]);
        this.cargando.set(false);

        if (err instanceof HttpErrorResponse && err.status === 404) {
          this.error.set('No tienes una caja abierta. Abre una caja para consultar tus ventas.');
          return;
        }

        console.error('Error al consultar apertura activa', err);
        this.error.set('No se pudo consultar la apertura activa.');
      }
    });
  }

  cargarVentas(): void {
    this.cargando.set(true);
    this.error.set('');
    this.exito.set('');

    if (this.aperturaIdSeleccionada) {
      const usuarioFiltro = this.isAdmin() ? this.usuarioIdSeleccionado : null;

      this.ventasService
        .listarPorApertura(this.aperturaIdSeleccionada, usuarioFiltro)
        .subscribe({
          next: (response) => {
            this.ventas.set(response);
            this.cargando.set(false);
          },
          error: (err) => {
            console.error('Error al cargar ventas por apertura', err);
            this.error.set('No se pudieron cargar las ventas.');
            this.cargando.set(false);
          }
        });

      return;
    }

    if (!this.isAdmin()) {
      this.cargarVentasDeMiApertura();
      return;
    }

    this.ventasService.listar().subscribe({
      next: (response) => {
        this.ventas.set(response);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al cargar ventas', err);
        this.error.set('No se pudieron cargar las ventas.');
        this.cargando.set(false);
      }
    });
  }

  limpiarFiltros(): void {
    this.aperturaIdSeleccionada = null;
    this.usuarioIdSeleccionado = null;
    this.error.set('');
    this.exito.set('');

    if (this.isAdmin()) {
      this.cargarVentas();
      return;
    }

    this.cargarVentasDeMiApertura();
  }

  irANueva(): void {
    this.router.navigate(['/ventas/nueva']);
  }

  irADetalle(ventaId: number): void {
    this.router.navigate(['/ventas', ventaId]);
  }

  cancelarVenta(venta: Venta): void {
    if (!this.isAdmin()) {
      return;
    }

    this.cancelandoVentaId.set(venta.id);
    this.error.set('');
    this.exito.set('');

    this.ventasService.cancelar(venta.id).subscribe({
      next: () => {
        this.exito.set(`La venta ${venta.folio} fue cancelada correctamente.`);
        this.cancelandoVentaId.set(null);
        this.cargarVentas();
      },
      error: (err) => {
        console.error('Error al cancelar venta', err);
        this.error.set('No se pudo cancelar la venta.');
        this.cancelandoVentaId.set(null);
      }
    });
  }

  obtenerNombreUsuario(venta: Venta): string {
    if (venta.usuario_nombre?.trim()) {
      return venta.usuario_nombre;
    }

    const usuario = this.usuarios().find(u => u.id === venta.usuario_id);
    return usuario ? usuario.nombre : 'Usuario';
  }
}