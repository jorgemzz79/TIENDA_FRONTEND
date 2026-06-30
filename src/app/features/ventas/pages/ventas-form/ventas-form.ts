import { CommonModule, CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  debounceTime,
  distinctUntilChanged
} from 'rxjs/operators';

import { Cliente } from '../../../clientes/models/cliente.model';
import { ClientesService } from '../../../clientes/services/clientes';
import { CuentasCreditoService } from '../../../cuentas-credito/services/cuentas-credito';
import { CuentaCreditoDisponibleVenta } from '../../../cuentas-credito/models/cuenta-credito.model';
import { VentaCreate, VentaTipoPago } from '../../models/venta.model';
import { VentasService } from '../../services/ventas.service';

type ProductoSugerido =
  | 'Pantalón'
  | 'Pantalonera'
  | 'Blusa'
  | 'Camisa'
  | 'Ropa interior'
  | 'Vestido'
  | 'Bolsas'
  | 'Otros accesorios';

@Component({
  selector: 'app-ventas-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, CurrencyPipe],
  templateUrl: './ventas-form.html',
  styleUrl: './ventas-form.scss'
})
export class VentasFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly ventasService = inject(VentasService);
  private readonly clientesService = inject(ClientesService);
  private readonly cuentasCreditoService = inject(CuentasCreditoService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly buscandoClientes = signal(false);
  readonly consultandoCredito = signal(false);
  readonly error = signal('');

  readonly resultadosClientes = signal<Cliente[]>([]);
  readonly clienteSeleccionado = signal<Cliente | null>(null);
  readonly creditoDisponible = signal<CuentaCreditoDisponibleVenta | null>(null);

  readonly cambio = signal(0);
  readonly faltante = signal(0);

  readonly productosSugeridos: ProductoSugerido[] = [
    'Pantalón',
    'Pantalonera',
    'Blusa',
    'Camisa',
    'Ropa interior',
    'Vestido',
    'Bolsas',
    'Otros accesorios'
  ];

  readonly productosSeleccionados = signal<ProductoSugerido[]>([]);

  readonly form = this.fb.group({
    tipo_pago: ['EFECTIVO' as VentaTipoPago, [Validators.required]],

    cliente_busqueda: [''],
    cliente_compra_id: [null as number | null],
    cuenta_credito_id: [null as number | null],

    total: [0, [Validators.required, Validators.min(0.01)]],
    efectivo_recibido: [0],
    observaciones: [''],
    notas: ['']
  });

  ngOnInit(): void {
    this.configurarBusquedaClientes();
    this.configurarTipoPago();
    this.configurarCalculoCambio();
  }

  private configurarBusquedaClientes(): void {
    this.form.controls.cliente_busqueda.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((valor) => {
        const termino = (valor ?? '').trim();

        if (!termino || termino.length < 2) {
          this.resultadosClientes.set([]);
          return;
        }

        if (
          this.clienteSeleccionado() &&
          termino === this.nombreCompletoCliente(this.clienteSeleccionado())
        ) {
          return;
        }

        this.buscandoClientes.set(true);

        this.clientesService.buscar(termino).subscribe({
          next: (clientes) => {
            this.resultadosClientes.set(clientes ?? []);
            this.buscandoClientes.set(false);
          },
          error: (err) => {
            console.error('Error al buscar clientes', err);
            this.resultadosClientes.set([]);
            this.buscandoClientes.set(false);
          }
        });
      });
  }

  private configurarTipoPago(): void {
    this.form.controls.tipo_pago.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((tipo) => {
        if (tipo === 'CREDITO') {
          this.form.controls.efectivo_recibido.setValue(0, { emitEvent: true });

          const cliente = this.clienteSeleccionado();
          if (cliente) {
            this.consultarCreditoDisponible(cliente.id);
          }
        } else {
          this.creditoDisponible.set(null);
          this.form.controls.cuenta_credito_id.setValue(null, { emitEvent: false });
        }

        this.recalcularCambio();
      });
  }

  private configurarCalculoCambio(): void {
    this.form.controls.total.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.recalcularCambio());

    this.form.controls.efectivo_recibido.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.recalcularCambio());

    this.recalcularCambio();
  }

  private recalcularCambio(): void {
    const tipoPago = this.form.controls.tipo_pago.value;
    const total = this.toNumber(this.form.controls.total.value);
    const efectivo = this.toNumber(this.form.controls.efectivo_recibido.value);

    if (tipoPago !== 'EFECTIVO') {
      this.cambio.set(0);
      this.faltante.set(0);
      return;
    }

    const cambioCalculado = efectivo - total;
    const faltanteCalculado = total - efectivo;

    this.cambio.set(cambioCalculado > 0 ? cambioCalculado : 0);
    this.faltante.set(faltanteCalculado > 0 ? faltanteCalculado : 0);
  }

  seleccionarCliente(cliente: Cliente): void {
    this.clienteSeleccionado.set(cliente);

    this.form.patchValue({
      cliente_compra_id: cliente.id,
      cliente_busqueda: this.nombreCompletoCliente(cliente),
      cuenta_credito_id: null
    });

    this.resultadosClientes.set([]);
    this.creditoDisponible.set(null);
    this.error.set('');

    if (this.esCredito()) {
      this.consultarCreditoDisponible(cliente.id);
    }
  }

  limpiarCliente(): void {
    this.clienteSeleccionado.set(null);
    this.creditoDisponible.set(null);
    this.resultadosClientes.set([]);

    this.form.patchValue({
      cliente_busqueda: '',
      cliente_compra_id: null,
      cuenta_credito_id: null
    });
  }

  private consultarCreditoDisponible(clienteId: number): void {
    this.consultandoCredito.set(true);
    this.creditoDisponible.set(null);
    this.form.controls.cuenta_credito_id.setValue(null, { emitEvent: false });

    this.cuentasCreditoService.consultarDisponibleParaVenta(clienteId).subscribe({
      next: (response) => {
        this.creditoDisponible.set(response);

        if (response.tiene_cuenta_credito && response.cuenta_credito_id) {
          this.form.controls.cuenta_credito_id.setValue(
            response.cuenta_credito_id,
            { emitEvent: false }
          );
        }

        this.consultandoCredito.set(false);
      },
      error: (err) => {
        console.error('Error al consultar crédito disponible', err);
        this.creditoDisponible.set(null);
        this.form.controls.cuenta_credito_id.setValue(null, { emitEvent: false });
        this.error.set(
          this.obtenerMensajeError(err, 'No se pudo consultar el crédito del cliente.')
        );
        this.consultandoCredito.set(false);
      }
    });
  }

  toggleProducto(producto: ProductoSugerido, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const actuales = [...this.productosSeleccionados()];
    const existe = actuales.includes(producto);

    let nuevos: ProductoSugerido[];

    if (checked && !existe) {
      nuevos = [...actuales, producto];
    } else if (!checked && existe) {
      nuevos = actuales.filter((item) => item !== producto);
    } else {
      nuevos = actuales;
    }

    this.productosSeleccionados.set(nuevos);
    this.actualizarObservacionesDesdeProductos();
  }

  productoMarcado(producto: ProductoSugerido): boolean {
    return this.productosSeleccionados().includes(producto);
  }

  private actualizarObservacionesDesdeProductos(): void {
    const productos = this.productosSeleccionados();

    const texto = productos.length
      ? `Compra de: ${productos.join(', ')}`
      : '';

    this.form.controls.observaciones.setValue(texto);
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const tipoPago = this.form.controls.tipo_pago.value;

    if (!this.clienteSeleccionado()) {
      this.error.set('Debe seleccionar un cliente.');
      return;
    }

    if (tipoPago === 'EFECTIVO' && this.faltante() > 0) {
      this.error.set('El efectivo recibido no cubre el total de la venta.');
      return;
    }

    if (tipoPago === 'CREDITO') {
      const credito = this.creditoDisponible();

      if (!credito) {
        this.error.set('No se ha podido consultar el crédito del cliente.');
        return;
      }

      if (!credito.tiene_cuenta_credito || !credito.cuenta_credito_id) {
        this.error.set('El cliente no tiene cuenta de crédito disponible.');
        return;
      }

      if (!credito.venta_credito_permitida) {
        this.error.set(
          credito.motivo_no_permitida || 'La venta a crédito no está permitida para este cliente.'
        );
        return;
      }
    }

    this.guardando.set(true);
    this.error.set('');

    const raw = this.form.getRawValue();

    const payload: VentaCreate = {
      cliente_compra_id: raw.cliente_compra_id ? Number(raw.cliente_compra_id) : null,
      cuenta_credito_id: raw.cuenta_credito_id ? Number(raw.cuenta_credito_id) : null,
      tipo_pago: raw.tipo_pago ?? 'EFECTIVO',
      total: Number(raw.total),
      observaciones: raw.observaciones?.trim() || '',
      notas: raw.notas?.trim() || ''
    };

    this.ventasService.crear(payload).subscribe({
      next: (response) => {
        this.guardando.set(false);
        this.router.navigate(['/ventas', response.id]);
      },
      error: (err) => {
        console.error('Error al crear venta', err);
        this.error.set(
          this.obtenerMensajeError(err, 'No se pudo crear la venta.')
        );
        this.guardando.set(false);
      }
    });
  }

  esCredito(): boolean {
    return this.form.controls.tipo_pago.value === 'CREDITO';
  }

  esEfectivo(): boolean {
    return this.form.controls.tipo_pago.value === 'EFECTIVO';
  }

  nombreCompletoCliente(cliente: Cliente | null | undefined): string {
    if (!cliente) {
      return '';
    }

    return [
      cliente.nombres,
      cliente.apellido_paterno,
      cliente.apellido_materno
    ]
      .filter(Boolean)
      .join(' ');
  }

  private toNumber(value: unknown): number {
    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? numericValue : 0;
  }

  private obtenerMensajeError(err: unknown, mensajeDefault: string): string {
    console.error('Error completo capturado:', err);

    if (err instanceof HttpErrorResponse) {
      const backendError = err.error;

      if (typeof backendError === 'string' && backendError.trim()) {
        return backendError;
      }

      if (backendError && typeof backendError === 'object') {
        if ('detail' in backendError) {
          const detail = (backendError as { detail?: unknown }).detail;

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

        if (
          'message' in backendError &&
          typeof (backendError as { message?: unknown }).message === 'string' &&
          (backendError as { message: string }).message.trim()
        ) {
          return (backendError as { message: string }).message;
        }

        if (
          'error' in backendError &&
          typeof (backendError as { error?: unknown }).error === 'string' &&
          (backendError as { error: string }).error.trim()
        ) {
          return (backendError as { error: string }).error;
        }
      }

      if (typeof err.message === 'string' && err.message.trim()) {
        return err.message;
      }
    }

    return mensajeDefault;
  }

  get total() {
    return this.form.controls.total;
  }
}