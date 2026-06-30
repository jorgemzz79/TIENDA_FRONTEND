import {
  Component,
  OnInit,
  computed,
  inject,
  signal,
  ElementRef,
  ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

import { AuthService } from '../../../../core/services/auth.service';
import { AperturasCajaService } from '../../services/aperturas-caja.service';
import {
  AperturaCaja,
  AperturaCajaDetalle,
  AperturaCajaListadoItem
} from '../../models/apertura-caja.model';

import { CajasService } from '../../../cajas/services/cajas.service';
import { Caja } from '../../../cajas/models/caja.model';

@Component({
  selector: 'app-apertura-caja-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './apertura-caja-page.html',
  styleUrl: './apertura-caja-page.scss'
})
export class AperturaCajaPageComponent implements OnInit {
  @ViewChild('detallePanel') detallePanel?: ElementRef<HTMLDivElement>;

  private readonly fb = inject(FormBuilder);
  private readonly aperturasCajaService = inject(AperturasCajaService);
  private readonly cajasService = inject(CajasService);
  private readonly authService = inject(AuthService);

  readonly cajas = signal<Caja[]>([]);
  readonly aperturasActivas = signal<AperturaCaja[]>([]);
  readonly cortes = signal<AperturaCajaListadoItem[]>([]);
  readonly aperturaActiva = signal<AperturaCaja | null>(null);
  readonly detalleApertura = signal<AperturaCajaDetalle | null>(null);

  readonly cargandoCatalogos = signal(false);
  readonly cargandoApertura = signal(false);
  readonly cargandoDetalle = signal(false);
  readonly cargandoCortes = signal(false);
  readonly procesando = signal(false);
  readonly error = signal('');
  readonly mensaje = signal('');

  readonly currentUser = this.authService.currentUser;
  readonly isAdmin = this.authService.isAdmin;

  readonly displayName = computed(() => {
    const user = this.currentUser();
    if (!user) {
      return '';
    }
    return user.nombre?.trim() || user.username;
  });

  readonly formAbrir = this.fb.group({
    caja_id: [null as number | null, [Validators.required]],
    monto_inicial: [0, [Validators.required, Validators.min(0)]],
    observaciones_apertura: ['']
  });

  readonly formCerrar = this.fb.group({
    monto_final_declarado: [0, [Validators.required, Validators.min(0)]],
    observaciones_cierre: ['']
  });

  ngOnInit(): void {
    this.cargarPantalla();
  }

  cargarPantalla(): void {
    this.cargandoCatalogos.set(true);
    this.error.set('');
    this.mensaje.set('');

    this.cajasService.listar().subscribe({
      next: (cajasResponse) => {
        const cajasActivas = cajasResponse.filter(caja => caja.estatus === 'ACTIVA');
        this.cajas.set(cajasActivas);
        this.cargandoCatalogos.set(false);
        this.cargarAperturas();

        if (this.isAdmin()) {
          this.cargarCortes();
        }
      },
      error: (err) => {
        console.error('Error al cargar cajas:', err);
        this.error.set(this.obtenerMensajeError(err, 'No se pudieron cargar las cajas.'));
        this.cargandoCatalogos.set(false);
      }
    });
  }

  cargarAperturas(): void {
    this.cargandoApertura.set(true);
    this.error.set('');
    this.detalleApertura.set(null);

    if (this.isAdmin()) {
      this.aperturasCajaService.listarActivas().subscribe({
        next: (response) => {
          const activas = response ?? [];
          this.aperturasActivas.set(activas);
          this.aperturaActiva.set(activas.length ? activas[0] : null);
          this.cargandoApertura.set(false);

          if (activas.length) {
            this.cargarDetalle(activas[0].id);
          }
        },
        error: (err) => {
          console.error('Error al cargar aperturas activas:', err);
          this.aperturasActivas.set([]);
          this.aperturaActiva.set(null);
          this.detalleApertura.set(null);
          this.error.set(this.obtenerMensajeError(err, 'No se pudieron cargar las aperturas activas.'));
          this.cargandoApertura.set(false);
        }
      });

      return;
    }

    this.aperturasCajaService.obtenerMiActiva().subscribe({
      next: (response) => {
        this.aperturaActiva.set(response);
        this.aperturasActivas.set(response ? [response] : []);
        this.cargandoApertura.set(false);

        if (response) {
          this.cargarDetalle(response.id);
        }
      },
      error: (err) => {
        this.aperturaActiva.set(null);
        this.aperturasActivas.set([]);
        this.detalleApertura.set(null);
        this.cargandoApertura.set(false);

        if (err instanceof HttpErrorResponse && err.status === 404) {
          return;
        }

        console.error('Error al consultar apertura activa:', err);
        this.error.set(this.obtenerMensajeError(err, 'No se pudo consultar la apertura activa.'));
      }
    });
  }

  cargarDetalle(aperturaId: number): void {
    this.cargandoDetalle.set(true);

    this.aperturasCajaService.obtenerDetalle(aperturaId).subscribe({
      next: (response) => {
        this.detalleApertura.set(response);
        this.cargandoDetalle.set(false);
      },
      error: (err) => {
        console.error('Error al cargar detalle de apertura:', err);
        this.detalleApertura.set(null);
        this.cargandoDetalle.set(false);
        this.error.set(this.obtenerMensajeError(err, 'No se pudo cargar el detalle de la apertura.'));
      }
    });
  }

  cargarCortes(): void {
    this.cargandoCortes.set(true);

    this.aperturasCajaService.listarCortes().subscribe({
      next: (response) => {
        this.cortes.set(response.items ?? []);
        this.cargandoCortes.set(false);
      },
      error: (err) => {
        console.error('Error al cargar cortes:', err);
        this.cortes.set([]);
        this.cargandoCortes.set(false);
      }
    });
  }

  abrirCaja(): void {
    if (this.formAbrir.invalid) {
      this.formAbrir.markAllAsTouched();
      return;
    }

    this.procesando.set(true);
    this.error.set('');
    this.mensaje.set('');

    const raw = this.formAbrir.getRawValue();

    const payload = {
      caja_id: Number(raw.caja_id),
      monto_inicial: Number(raw.monto_inicial),
      observaciones_apertura: raw.observaciones_apertura?.trim() ?? ''
    };

    this.aperturasCajaService.abrir(payload).subscribe({
      next: (response) => {
        this.aperturaActiva.set(response);
        this.aperturasActivas.set(response ? [response] : []);
        this.mensaje.set('La caja fue abierta correctamente.');
        this.procesando.set(false);
        this.cargarDetalle(response.id);

        if (this.isAdmin()) {
          this.cargarCortes();
        }
      },
      error: (err) => {
        console.error('Error al abrir caja:', err);
        this.error.set(this.obtenerMensajeError(err, 'No se pudo abrir la caja.'));
        this.procesando.set(false);
      }
    });
  }

  cerrarCaja(): void {
    const apertura = this.aperturaActiva();

    if (!apertura) {
      this.error.set('No hay una apertura activa para cerrar.');
      return;
    }

    if (this.formCerrar.invalid) {
      this.formCerrar.markAllAsTouched();
      return;
    }

    this.procesando.set(true);
    this.error.set('');
    this.mensaje.set('');

    const raw = this.formCerrar.getRawValue();

    const payload = {
      monto_final_declarado: Number(raw.monto_final_declarado),
      observaciones_cierre: raw.observaciones_cierre?.trim() ?? ''
    };

    this.aperturasCajaService.cerrar(apertura.id, payload).subscribe({
      next: () => {
        this.mensaje.set('La caja fue cerrada correctamente.');
        this.procesando.set(false);
        this.cargarAperturas();

        if (this.isAdmin()) {
          this.cargarCortes();
        }
      },
      error: (err) => {
        console.error('Error al cerrar caja:', err);
        this.error.set(this.obtenerMensajeError(err, 'No se pudo cerrar la caja.'));
        this.procesando.set(false);
      }
    });
  }

  seleccionarApertura(apertura: AperturaCaja): void {
    this.error.set('');
    this.mensaje.set('');
    this.cargandoApertura.set(true);

    this.aperturasCajaService.obtenerDetalle(apertura.id).subscribe({
      next: (detalle) => {
        this.detalleApertura.set(detalle);
        this.aperturaActiva.set(detalle.estatus !== 'CERRADA' ? apertura : null);
        this.cargandoApertura.set(false);
        this.desplazarADetalle();
      },
      error: (err) => {
        this.cargandoApertura.set(false);
        this.error.set(this.obtenerMensajeError(err, 'No se pudo cargar la apertura.'));
      }
    });
  }

  verDetalleCorte(corte: AperturaCajaListadoItem): void {
    this.error.set('');
    this.mensaje.set('');
    this.cargandoApertura.set(true);

    this.aperturasCajaService.obtenerDetalle(corte.id).subscribe({
      next: (detalle) => {
        this.detalleApertura.set(detalle);
        this.aperturaActiva.set(null);
        this.cargandoApertura.set(false);
        this.desplazarADetalle();
      },
      error: (err) => {
        this.cargandoApertura.set(false);
        this.error.set(this.obtenerMensajeError(err, 'No se pudo cargar el detalle del corte.'));
      }
    });
  }

  obtenerNombreCaja(cajaId: number): string {
    const caja = this.cajas().find(item => item.id === cajaId);
    return caja ? caja.nombre : `Caja #${cajaId}`;
  }

  formatearMoneda(valor: string | number | null | undefined): string {
    const numero = Number(valor ?? 0);

    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(Number.isNaN(numero) ? 0 : numero);
  }

  private obtenerMensajeError(err: unknown, mensajeDefault: string): string {
    if (err instanceof HttpErrorResponse) {
      const backendError = err.error;

      if (typeof backendError === 'string' && backendError.trim()) {
        return backendError;
      }

      if (backendError && typeof backendError === 'object' && 'detail' in backendError) {
        const detail = (backendError as any).detail;

        if (typeof detail === 'string' && detail.trim()) {
          return detail;
        }

        if (Array.isArray(detail)) {
          return detail
            .map((item: any) => {
              if (typeof item === 'string') {
                return item;
              }

              if (item?.msg) {
                return item.msg;
              }

              return JSON.stringify(item);
            })
            .join(', ');
        }
      }

      if (err.message?.trim()) {
        return err.message;
      }
    }

    return mensajeDefault;
  }

  private desplazarADetalle(): void {
    setTimeout(() => {
      this.detallePanel?.nativeElement.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }, 100);
  }
}