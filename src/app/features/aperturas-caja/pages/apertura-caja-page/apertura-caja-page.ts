import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

import { AuthService } from '../../../../core/services/auth.service';
import { FormatoFechaPipe } from '../../../../core/pipes/formato-fecha.pipe';
import { AperturasCajaService } from '../../services/aperturas-caja.service';
import {
  AperturaCaja,
  AperturaCajaDetalle,
  AperturaCajaListadoItem
} from '../../models/apertura-caja.model';

import { CajasService } from '../../../cajas/services/cajas.service';
import { Caja } from '../../../cajas/models/caja.model';
import { VentasService } from '../../../ventas/services/ventas.service';
import { Venta } from '../../../ventas/models/venta.model';
import { CuentaCreditoSaldo } from '../../../cuentas-credito/models/cuenta-credito.model';
import { CuentasCreditoService } from '../../../cuentas-credito/services/cuentas-credito';
import { MetodoPago } from '../../../pagos/models/metodo-pago.model';
import { PagoCreate } from '../../../pagos/models/pago.model';
import { MetodosPagoService } from '../../../pagos/services/metodos-pago';
import { PagosService } from '../../../pagos/services/pagos';

@Component({
  selector: 'app-apertura-caja-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormatoFechaPipe],
  templateUrl: './apertura-caja-page.html',
  styleUrl: './apertura-caja-page.scss'
})
export class AperturaCajaPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly aperturasCajaService = inject(AperturasCajaService);
  private readonly cajasService = inject(CajasService);
  private readonly ventasService = inject(VentasService);
  private readonly cuentasCreditoService = inject(CuentasCreditoService);
  private readonly metodosPagoService = inject(MetodosPagoService);
  private readonly pagosService = inject(PagosService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly cajas = signal<Caja[]>([]);
  readonly aperturasActivas = signal<AperturaCaja[]>([]);
  readonly cortes = signal<AperturaCajaListadoItem[]>([]);
  readonly aperturaActiva = signal<AperturaCaja | null>(null);
  readonly detalleApertura = signal<AperturaCajaDetalle | null>(null);
  readonly ventasTurno = signal<Venta[]>([]);
  readonly resultadosCuentas = signal<CuentaCreditoSaldo[]>([]);
  readonly cuentaSeleccionada = signal<CuentaCreditoSaldo | null>(null);
  readonly metodosPago = signal<MetodoPago[]>([]);

  readonly cargandoCatalogos = signal(false);
  readonly cargandoApertura = signal(false);
  readonly cargandoDetalle = signal(false);
  readonly cargandoVentas = signal(false);
  readonly cargandoCortes = signal(false);
  readonly cargandoMetodosPago = signal(false);
  readonly buscandoCuentas = signal(false);
  readonly cargandoSaldoCuenta = signal(false);
  readonly guardandoAbono = signal(false);
  readonly procesando = signal(false);
  readonly error = signal('');
  readonly errorVentas = signal('');
  readonly errorAbono = signal('');
  readonly mensaje = signal('');
  readonly tabActiva = signal<'sesiones' | 'historial'>('sesiones');
  readonly mostrandoCierre = signal(false);
  readonly mostrandoAbono = signal(false);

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

  readonly formFiltros = this.fb.group({
    estatus: [''],
    caja_id: [null as number | null],
    usuario_id: [null as number | null],
    fecha_inicio: [''],
    fecha_fin: ['']
  });

  readonly formAbono = this.fb.group({
    cuenta_busqueda: [''],
    cuenta_credito_id: [null as number | null, [Validators.required]],
    cliente_pago_id: [null as number | null, [Validators.required]],
    metodo_pago_id: [null as number | null, [Validators.required]],
    monto: [0, [Validators.required, Validators.min(0.01)]],
    observaciones: ['']
  });

  readonly montoEsperadoSeleccionado = computed(() =>
    Number(this.detalleApertura()?.resumen.monto_esperado_caja ?? 0)
  );

  ngOnInit(): void {
    this.configurarBusquedaCuentas();
    this.cargarPantalla();
  }

  private configurarBusquedaCuentas(): void {
    this.formAbono.controls.cuenta_busqueda.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((valor) => {
        const termino = (valor ?? '').trim();

        if (!this.mostrandoAbono()) {
          return;
        }

        if (!termino || termino.length < 2) {
          this.resultadosCuentas.set([]);
          return;
        }

        const cuenta = this.cuentaSeleccionada();
        if (cuenta && termino === this.obtenerEtiquetaCuenta(cuenta)) {
          return;
        }

        this.buscarCuentasCredito(termino);
      });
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
    this.errorVentas.set('');
    this.detalleApertura.set(null);
    this.ventasTurno.set([]);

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
          this.ventasTurno.set([]);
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
        this.ventasTurno.set([]);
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
    this.errorVentas.set('');
    this.ventasTurno.set([]);

    this.aperturasCajaService.obtenerDetalle(aperturaId).subscribe({
      next: (response) => {
        this.detalleApertura.set(response);
        this.cargandoDetalle.set(false);
        this.cargarVentasTurno(aperturaId);
      },
      error: (err) => {
        console.error('Error al cargar detalle de apertura:', err);
        this.detalleApertura.set(null);
        this.ventasTurno.set([]);
        this.cargandoDetalle.set(false);
        this.error.set(this.obtenerMensajeError(err, 'No se pudo cargar el detalle de la apertura.'));
      }
    });
  }

  cargarVentasTurno(aperturaId: number): void {
    this.cargandoVentas.set(true);
    this.errorVentas.set('');

    this.ventasService.listarPorApertura(aperturaId).subscribe({
      next: (response) => {
        this.ventasTurno.set(response ?? []);
        this.cargandoVentas.set(false);
      },
      error: (err) => {
        console.error('Error al cargar ventas del turno:', err);
        this.ventasTurno.set([]);
        this.cargandoVentas.set(false);
        this.errorVentas.set(this.obtenerMensajeError(err, 'No se pudieron cargar las ventas del turno.'));
      }
    });
  }

  cargarCortes(): void {
    this.cargandoCortes.set(true);

    const raw = this.formFiltros.getRawValue();
    const filtros = {
      estatus: raw.estatus || undefined,
      caja_id: raw.caja_id ? Number(raw.caja_id) : null,
      usuario_id: raw.usuario_id ? Number(raw.usuario_id) : null,
      fecha_inicio: raw.fecha_inicio || null,
      fecha_fin: raw.fecha_fin || null
    };

    this.aperturasCajaService.listarCortes(filtros).subscribe({
      next: (response) => {
        this.cortes.set(response.items ?? []);
        this.cargandoCortes.set(false);
      },
      error: (err) => {
        console.error('Error al cargar cortes:', err);
        this.cortes.set([]);
        this.cargandoCortes.set(false);
        this.error.set(this.obtenerMensajeError(err, 'No se pudo cargar el historial de caja.'));
      }
    });
  }

  aplicarFiltrosHistorial(): void {
    this.cargarCortes();
  }

  limpiarFiltrosHistorial(): void {
    this.formFiltros.reset({
      estatus: '',
      caja_id: null,
      usuario_id: null,
      fecha_inicio: '',
      fecha_fin: ''
    });
    this.cargarCortes();
  }

  abrirPanelAbono(): void {
    const apertura = this.aperturaActiva();
    const detalle = this.detalleApertura();

    if (!apertura || !detalle || detalle.estatus === 'CERRADA') {
      this.error.set('Debe existir una sesion de caja abierta para registrar abonos.');
      return;
    }

    this.error.set('');
    this.errorAbono.set('');
    this.mensaje.set('');
    this.resultadosCuentas.set([]);
    this.cuentaSeleccionada.set(null);
    this.formAbono.reset({
      cuenta_busqueda: '',
      cuenta_credito_id: null,
      cliente_pago_id: null,
      metodo_pago_id: this.metodosPago()[0]?.id ?? null,
      monto: 0,
      observaciones: ''
    });
    this.mostrandoAbono.set(true);

    if (!this.metodosPago().length) {
      this.cargarMetodosPago();
    }
  }

  cancelarAbono(): void {
    if (this.guardandoAbono()) {
      return;
    }

    this.cerrarPanelAbono();
  }

  seleccionarCuenta(cuenta: CuentaCreditoSaldo): void {
    this.cuentaSeleccionada.set(cuenta);
    this.resultadosCuentas.set([]);
    this.errorAbono.set('');

    this.formAbono.patchValue({
      cuenta_busqueda: this.obtenerEtiquetaCuenta(cuenta),
      cuenta_credito_id: cuenta.cuenta_id,
      cliente_pago_id: cuenta.titular_cliente_id
    });

    this.cargarSaldoCuenta(cuenta.cuenta_id);
  }

  limpiarCuentaSeleccionada(): void {
    this.cuentaSeleccionada.set(null);
    this.resultadosCuentas.set([]);
    this.formAbono.patchValue({
      cuenta_busqueda: '',
      cuenta_credito_id: null,
      cliente_pago_id: null
    });
  }

  registrarAbono(): void {
    const apertura = this.aperturaActiva();
    const cuenta = this.cuentaSeleccionada();

    if (!apertura) {
      this.errorAbono.set('Debe existir una sesion de caja abierta.');
      return;
    }

    if (!cuenta) {
      this.errorAbono.set('Debe seleccionar una cuenta de credito.');
      this.formAbono.controls.cuenta_credito_id.markAsTouched();
      return;
    }

    if (this.formAbono.invalid) {
      this.formAbono.markAllAsTouched();
      return;
    }

    const raw = this.formAbono.getRawValue();
    const metodoPagoId = Number(raw.metodo_pago_id);
    const metodo = this.metodosPago().find(item => item.id === metodoPagoId);

    if (!metodo) {
      this.errorAbono.set('Debe seleccionar un metodo de pago valido.');
      return;
    }

    if (metodo.aplica_en_caja && !apertura.id) {
      this.errorAbono.set('El metodo de pago requiere una apertura de caja activa.');
      return;
    }

    this.guardandoAbono.set(true);
    this.errorAbono.set('');

    const payload: PagoCreate = {
      apertura_caja_id: metodo.aplica_en_caja ? apertura.id : null,
      cuenta_credito_id: Number(raw.cuenta_credito_id),
      cliente_pago_id: Number(raw.cliente_pago_id),
      metodo_pago_id: metodoPagoId,
      monto: Number(raw.monto),
      observaciones: raw.observaciones?.trim() || ''
    };

    this.pagosService.crear(payload).subscribe({
      next: () => {
        this.guardandoAbono.set(false);
        this.mensaje.set('El abono fue registrado correctamente.');
        this.cerrarPanelAbono();
        this.cargarDetalle(apertura.id);
      },
      error: (err) => {
        console.error('Error al registrar abono desde caja:', err);
        this.errorAbono.set(this.obtenerMensajeError(err, 'No se pudo registrar el abono.'));
        this.guardandoAbono.set(false);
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
        this.mensaje.set('La caja fue abierta correctamente.');
        this.procesando.set(false);
        this.cargarAperturas();

        if (this.tabActiva() === 'historial') {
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
        this.mostrandoCierre.set(false);
        this.formCerrar.reset({
          monto_final_declarado: 0,
          observaciones_cierre: ''
        });
        this.procesando.set(false);
        this.cargarAperturas();

        if (this.tabActiva() === 'historial') {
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
    this.errorVentas.set('');
    this.mensaje.set('');
    this.aperturaActiva.set(apertura);
    this.cargarDetalle(apertura.id);
  }

  verDetalleCorte(corte: AperturaCajaListadoItem): void {
    this.error.set('');
    this.errorVentas.set('');
    this.mensaje.set('');
    this.cargandoApertura.set(true);
    this.ventasTurno.set([]);

    this.aperturasCajaService.obtenerDetalle(corte.id).subscribe({
      next: (detalle) => {
        this.detalleApertura.set(detalle);
        this.aperturaActiva.set(null);
        this.tabActiva.set('historial');
        this.cargandoApertura.set(false);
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

  obtenerUsuarioApertura(apertura: AperturaCaja): string {
    const detalle = this.detalleApertura();

    if (detalle?.id === apertura.id && detalle.usuario_apertura_nombre?.trim()) {
      return detalle.usuario_apertura_nombre;
    }

    return apertura.usuario_apertura_id ? `Usuario #${apertura.usuario_apertura_id}` : '-';
  }

  obtenerMontoEsperadoApertura(apertura: AperturaCaja): string {
    const detalle = this.detalleApertura();

    if (detalle?.id !== apertura.id) {
      return '-';
    }

    return this.formatearMoneda(detalle.resumen.monto_esperado_caja);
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

  cambiarTab(tab: 'sesiones' | 'historial'): void {
    this.tabActiva.set(tab);
    this.error.set('');
    this.mensaje.set('');

    if (tab === 'historial') {
      this.cargarCortes();
      return;
    }

    this.cargarAperturas();
  }

  abrirPanelCierre(): void {
    const esperado = this.montoEsperadoSeleccionado();

    this.formCerrar.reset({
      monto_final_declarado: esperado,
      observaciones_cierre: ''
    });
    this.mostrandoCierre.set(true);
  }

  cancelarCierre(): void {
    if (this.procesando()) {
      return;
    }

    this.mostrandoCierre.set(false);
    this.formCerrar.reset({
      monto_final_declarado: 0,
      observaciones_cierre: ''
    });
  }

  obtenerDiferenciaCierre(): number {
    const declarado = Number(this.formCerrar.controls.monto_final_declarado.value ?? 0);
    return declarado - this.montoEsperadoSeleccionado();
  }

  obtenerEtiquetaCuenta(cuenta: CuentaCreditoSaldo): string {
    return `${cuenta.folio} - ${cuenta.titular}`;
  }

  private cargarMetodosPago(): void {
    this.cargandoMetodosPago.set(true);

    this.metodosPagoService.listar().subscribe({
      next: (response) => {
        const activos = (response ?? []).filter(metodo => metodo.estatus !== 'INACTIVO');
        this.metodosPago.set(activos);

        if (activos.length && !this.formAbono.controls.metodo_pago_id.value) {
          this.formAbono.controls.metodo_pago_id.setValue(activos[0].id);
        }

        this.cargandoMetodosPago.set(false);
      },
      error: (err) => {
        console.error('Error al cargar metodos de pago:', err);
        this.errorAbono.set(this.obtenerMensajeError(err, 'No se pudieron cargar los metodos de pago.'));
        this.cargandoMetodosPago.set(false);
      }
    });
  }

  private buscarCuentasCredito(termino: string): void {
    this.buscandoCuentas.set(true);

    this.cuentasCreditoService.listarSaldos({
      q: termino,
      solo_con_saldo: true
    }).subscribe({
      next: (response) => {
        this.resultadosCuentas.set(response.items ?? []);
        this.buscandoCuentas.set(false);
      },
      error: (err) => {
        console.error('Error al buscar cuentas de credito:', err);
        this.resultadosCuentas.set([]);
        this.errorAbono.set(this.obtenerMensajeError(err, 'No se pudieron buscar cuentas de credito.'));
        this.buscandoCuentas.set(false);
      }
    });
  }

  private cargarSaldoCuenta(cuentaId: number): void {
    this.cargandoSaldoCuenta.set(true);

    this.cuentasCreditoService.obtenerSaldo(cuentaId).subscribe({
      next: (response) => {
        this.cuentaSeleccionada.set(response);
        this.formAbono.patchValue({
          cuenta_credito_id: response.cuenta_id,
          cliente_pago_id: response.titular_cliente_id
        });
        this.cargandoSaldoCuenta.set(false);
      },
      error: (err) => {
        console.error('Error al cargar saldo de cuenta:', err);
        this.errorAbono.set(this.obtenerMensajeError(err, 'No se pudo cargar el saldo de la cuenta.'));
        this.cargandoSaldoCuenta.set(false);
      }
    });
  }

  private cerrarPanelAbono(): void {
    this.mostrandoAbono.set(false);
    this.errorAbono.set('');
    this.resultadosCuentas.set([]);
    this.cuentaSeleccionada.set(null);
    this.formAbono.reset({
      cuenta_busqueda: '',
      cuenta_credito_id: null,
      cliente_pago_id: null,
      metodo_pago_id: this.metodosPago()[0]?.id ?? null,
      monto: 0,
      observaciones: ''
    });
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

}
