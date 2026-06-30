import { CommonModule, CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  debounceTime,
  distinctUntilChanged
} from 'rxjs/operators';

import { Cliente } from '../../../clientes/models/cliente.model';
import { ClientesService } from '../../../clientes/services/clientes';
import {
  CuentaCreditoSaldo
} from '../../../cuentas-credito/models/cuenta-credito.model';
import { CuentasCreditoService } from '../../../cuentas-credito/services/cuentas-credito';
import { AperturaCaja } from '../../../aperturas-caja/models/apertura-caja.model';
import { AperturasCajaService } from '../../../aperturas-caja/services/aperturas-caja.service';
import { MetodoPago } from '../../models/metodo-pago.model';
import { PagoCreate } from '../../models/pago.model';
import { MetodosPagoService } from '../../services/metodos-pago';
import { PagosService } from '../../services/pagos';

@Component({
  selector: 'app-pago-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, CurrencyPipe],
  templateUrl: './pago-form.html',
  styleUrl: './pago-form.scss'
})
export class PagoFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly pagosService = inject(PagosService);
  private readonly clientesService = inject(ClientesService);
  private readonly cuentasCreditoService = inject(CuentasCreditoService);
  private readonly aperturasCajaService = inject(AperturasCajaService);
  private readonly metodosPagoService = inject(MetodosPagoService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly buscandoClientes = signal(false);
  readonly cargandoCuenta = signal(false);
  readonly cargandoApertura = signal(false);
  readonly cargandoMetodosPago = signal(false);
  readonly error = signal('');

  readonly resultadosClientes = signal<Cliente[]>([]);
  readonly clienteSeleccionado = signal<Cliente | null>(null);
  readonly cuentaSaldo = signal<CuentaCreditoSaldo | null>(null);
  readonly aperturaActiva = signal<AperturaCaja | null>(null);
  readonly metodosPago = signal<MetodoPago[]>([]);

  readonly cuentaId = signal<number | null>(null);

  readonly form = this.fb.group({
    cliente_busqueda: [''],
    cliente_pago_id: [null as number | null, [Validators.required]],
    metodo_pago_id: [null as number | null, [Validators.required]],
    monto: [0, [Validators.required, Validators.min(0.01)]],
    observaciones: ['']
  });

  ngOnInit(): void {
    const cuentaIdParam = Number(this.route.snapshot.queryParamMap.get('cuenta_id'));

    if (!cuentaIdParam || Number.isNaN(cuentaIdParam)) {
      this.error.set('No se recibió una cuenta de crédito válida.');
      return;
    }

    this.cuentaId.set(cuentaIdParam);

    this.configurarBusquedaClientes();
    this.cargarCuenta(cuentaIdParam);
    this.cargarAperturaActiva();
    this.cargarMetodosPago();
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

  private cargarCuenta(cuentaId: number): void {
    this.cargandoCuenta.set(true);
    this.error.set('');

    this.cuentasCreditoService.obtenerSaldo(cuentaId).subscribe({
      next: (response) => {
        this.cuentaSaldo.set(response);
        this.cargandoCuenta.set(false);
      },
      error: (err) => {
        console.error('Error al cargar saldo de la cuenta', err);
        this.error.set(
          this.obtenerMensajeError(err, 'No se pudo cargar la cuenta de crédito.')
        );
        this.cargandoCuenta.set(false);
      }
    });
  }

  private cargarAperturaActiva(): void {
    this.cargandoApertura.set(true);

    this.aperturasCajaService.obtenerMiActiva().subscribe({
      next: (response) => {
        this.aperturaActiva.set(response);
        this.cargandoApertura.set(false);
      },
      error: (err) => {
        console.error('No se encontró apertura activa', err);
        this.aperturaActiva.set(null);
        this.cargandoApertura.set(false);
      }
    });
  }

  private cargarMetodosPago(): void {
    this.cargandoMetodosPago.set(true);

    this.metodosPagoService.listar().subscribe({
      next: (response) => {
        this.metodosPago.set(response);

        if (response.length > 0) {
          this.form.controls.metodo_pago_id.setValue(response[0].id);
        }

        this.cargandoMetodosPago.set(false);
      },
      error: (err) => {
        console.error('Error al cargar métodos de pago', err);
        this.error.set(
          this.obtenerMensajeError(err, 'No se pudieron cargar los métodos de pago.')
        );
        this.cargandoMetodosPago.set(false);
      }
    });
  }

  seleccionarCliente(cliente: Cliente): void {
    this.clienteSeleccionado.set(cliente);

    this.form.patchValue({
      cliente_pago_id: cliente.id,
      cliente_busqueda: this.nombreCompletoCliente(cliente)
    });

    this.resultadosClientes.set([]);
    this.error.set('');
  }

  limpiarCliente(): void {
    this.clienteSeleccionado.set(null);
    this.resultadosClientes.set([]);

    this.form.patchValue({
      cliente_busqueda: '',
      cliente_pago_id: null
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const cuentaId = this.cuentaId();
    if (!cuentaId) {
      this.error.set('No se encontró la cuenta de crédito.');
      return;
    }

    const metodoPagoId = Number(this.form.controls.metodo_pago_id.value);
    const metodo = this.metodosPago().find((item) => item.id === metodoPagoId);

    if (!metodo) {
      this.error.set('Debe seleccionar un método de pago válido.');
      return;
    }

    if (metodo.aplica_en_caja && !this.aperturaActiva()) {
      this.error.set('El método de pago seleccionado requiere una apertura de caja activa.');
      return;
    }

    this.guardando.set(true);
    this.error.set('');

    const raw = this.form.getRawValue();

    const payload: PagoCreate = {
      apertura_caja_id: metodo.aplica_en_caja
        ? this.aperturaActiva()?.id ?? null
        : null,
      cuenta_credito_id: cuentaId,
      cliente_pago_id: Number(raw.cliente_pago_id),
      metodo_pago_id: Number(raw.metodo_pago_id),
      monto: Number(raw.monto),
      observaciones: raw.observaciones?.trim() || ''
    };

    this.pagosService.crear(payload).subscribe({
      next: () => {
        this.guardando.set(false);
        this.router.navigate(
          ['/cuentas-credito', cuentaId],
          { queryParams: { abono: 'ok' } }
        );
      },
      error: (err) => {
        console.error('Error al registrar pago', err);
        this.error.set(
          this.obtenerMensajeError(err, 'No se pudo registrar el abono.')
        );
        this.guardando.set(false);
      }
    });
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

  private obtenerMensajeError(err: unknown, mensajeDefault: string): string {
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
      }

      if (typeof err.message === 'string' && err.message.trim()) {
        return err.message;
      }
    }

    return mensajeDefault;
  }

  get monto() {
    return this.form.controls.monto;
  }

  get metodoPagoId() {
    return this.form.controls.metodo_pago_id;
  }

  get clientePagoId() {
    return this.form.controls.cliente_pago_id;
  }
}