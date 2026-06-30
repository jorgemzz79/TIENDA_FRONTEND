import { CommonModule, CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';

import { FormatoFechaPipe } from '../../../../core/pipes/formato-fecha.pipe';
import { HttpErrorMessageService } from '../../../../core/services/http-error-message.service';
import { AperturaCaja } from '../../../aperturas-caja/models/apertura-caja.model';
import { AperturasCajaService } from '../../../aperturas-caja/services/aperturas-caja.service';
import {
  CuentaCreditoMovimientosResponse,
  CuentaCreditoSaldo
} from '../../../cuentas-credito/models/cuenta-credito.model';
import { CuentasCreditoService } from '../../../cuentas-credito/services/cuentas-credito';
import { MetodoPago } from '../../models/metodo-pago.model';
import { PagoCreate } from '../../models/pago.model';
import { MetodosPagoService } from '../../services/metodos-pago';
import { PagosService } from '../../services/pagos';

@Component({
  selector: 'app-pagos-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, CurrencyPipe, FormatoFechaPipe],
  templateUrl: './pagos-list.html',
  styleUrl: './pagos-list.scss'
})
export class PagosListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly cuentasCreditoService = inject(CuentasCreditoService);
  private readonly pagosService = inject(PagosService);
  private readonly aperturasCajaService = inject(AperturasCajaService);
  private readonly metodosPagoService = inject(MetodosPagoService);
  private readonly httpErrorMessageService = inject(HttpErrorMessageService);
  private readonly destroyRef = inject(DestroyRef);

  readonly buscando = signal(false);
  readonly cargandoSaldo = signal(false);
  readonly cargandoMovimientos = signal(false);
  readonly cargandoMetodosPago = signal(false);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly exito = signal('');

  readonly resultados = signal<CuentaCreditoSaldo[]>([]);
  readonly cuentaSeleccionada = signal<CuentaCreditoSaldo | null>(null);
  readonly movimientos = signal<CuentaCreditoMovimientosResponse | null>(null);
  readonly metodosPago = signal<MetodoPago[]>([]);

  readonly saldoActual = computed(() => this.obtenerNumero(this.cuentaSeleccionada()?.saldo_actual));
  readonly montoAbonado = computed(() => this.obtenerNumero(this.form.controls.monto.value));
  readonly saldoDespuesAbono = computed(() =>
    Math.max(this.saldoActual() - this.montoAbonado(), 0)
  );

  readonly form = this.fb.group({
    busqueda: [''],
    metodo_pago_id: [null as number | null, [Validators.required]],
    monto: [0, [Validators.required, Validators.min(0.01)]],
    observaciones: ['']
  });

  ngOnInit(): void {
    this.configurarBusqueda();
    this.cargarMetodosPago();
  }

  seleccionarCuenta(cuenta: CuentaCreditoSaldo): void {
    this.cuentaSeleccionada.set(cuenta);
    this.exito.set('');
    this.error.set('');
    this.recargarSaldo(cuenta.cuenta_id);
    this.recargarMovimientos(cuenta.cuenta_id);
  }

  guardar(): void {
    if (!this.cuentaSeleccionada()) {
      this.error.set('Debe seleccionar una cuenta de crédito.');
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const metodo = this.obtenerMetodoSeleccionado();

    if (!metodo) {
      this.error.set('Debe seleccionar un método de pago válido.');
      return;
    }

    this.guardando.set(true);
    this.error.set('');
    this.exito.set('');

    this.aperturasCajaService.obtenerMiActiva().subscribe({
      next: (apertura) => this.registrarAbono(apertura),
      error: (err) => {
        console.error('No se encontró apertura de caja activa', err);

        if (metodo.aplica_en_caja) {
          this.error.set('Debe abrir una caja para registrar este abono en efectivo.');
          this.guardando.set(false);
          return;
        }

        this.registrarAbono(null);
      }
    });
  }

  formatearEstatus(estatus: string | null | undefined): string {
    return estatus || '-';
  }

  obtenerClaseEstatus(estatus: string | null | undefined): string {
    if (estatus === 'ACTIVA') {
      return 'text-bg-success';
    }

    if (estatus === 'SUSPENDIDA') {
      return 'text-bg-warning';
    }

    if (estatus === 'CERRADA') {
      return 'text-bg-secondary';
    }

    return 'text-bg-light text-dark';
  }

  get metodoPagoId() {
    return this.form.controls.metodo_pago_id;
  }

  get monto() {
    return this.form.controls.monto;
  }

  private configurarBusqueda(): void {
    this.form.controls.busqueda.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((valor) => {
        const termino = (valor ?? '').trim();

        this.exito.set('');

        if (termino.length < 2) {
          this.resultados.set([]);
          this.buscando.set(false);
          return;
        }

        this.buscarCuentas(termino);
      });
  }

  private buscarCuentas(termino: string): void {
    this.buscando.set(true);
    this.error.set('');

    this.cuentasCreditoService.listarSaldos({ q: termino }).subscribe({
      next: (response) => {
        this.resultados.set(response.items ?? []);
        this.buscando.set(false);
      },
      error: (err) => {
        console.error('Error al buscar cuentas de crédito', err);
        this.resultados.set([]);
        this.error.set(this.obtenerMensajeError(err, 'No se pudieron buscar cuentas de crédito.'));
        this.buscando.set(false);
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
        this.error.set(this.obtenerMensajeError(err, 'No se pudieron cargar los métodos de pago.'));
        this.cargandoMetodosPago.set(false);
      }
    });
  }

  private recargarSaldo(cuentaId: number): void {
    this.cargandoSaldo.set(true);

    this.cuentasCreditoService.obtenerSaldo(cuentaId).subscribe({
      next: (response) => {
        this.cuentaSeleccionada.set(response);
        this.actualizarCuentaEnResultados(response);
        this.cargandoSaldo.set(false);
      },
      error: (err) => {
        console.error('Error al cargar saldo de cuenta de crédito', err);
        this.error.set(this.obtenerMensajeError(err, 'No se pudo cargar el saldo de la cuenta.'));
        this.cargandoSaldo.set(false);
      }
    });
  }

  private recargarMovimientos(cuentaId: number): void {
    this.cargandoMovimientos.set(true);
    this.movimientos.set(null);

    this.cuentasCreditoService.obtenerMovimientos(cuentaId).subscribe({
      next: (response) => {
        this.movimientos.set(response);
        this.cargandoMovimientos.set(false);
      },
      error: (err) => {
        console.error('Error al cargar movimientos de cuenta de crédito', err);
        this.error.set(this.obtenerMensajeError(err, 'No se pudieron cargar los movimientos.'));
        this.cargandoMovimientos.set(false);
      }
    });
  }

  private registrarAbono(apertura: AperturaCaja | null): void {
    const cuenta = this.cuentaSeleccionada();

    if (!cuenta) {
      this.error.set('Debe seleccionar una cuenta de crédito.');
      this.guardando.set(false);
      return;
    }

    const metodo = this.obtenerMetodoSeleccionado();

    if (!metodo) {
      this.error.set('Debe seleccionar un método de pago válido.');
      this.guardando.set(false);
      return;
    }

    const raw = this.form.getRawValue();
    const payload: PagoCreate = {
      apertura_caja_id: metodo.aplica_en_caja ? apertura?.id ?? null : null,
      cuenta_credito_id: cuenta.cuenta_id,
      cliente_pago_id: cuenta.titular_cliente_id,
      metodo_pago_id: Number(raw.metodo_pago_id),
      monto: Number(raw.monto),
      observaciones: raw.observaciones?.trim() || ''
    };

    this.pagosService.crear(payload).subscribe({
      next: () => {
        this.exito.set('Abono registrado correctamente.');
        this.form.patchValue({
          monto: 0,
          observaciones: ''
        });
        this.form.controls.monto.markAsPristine();
        this.form.controls.monto.markAsUntouched();
        this.form.controls.observaciones.markAsPristine();
        this.form.controls.observaciones.markAsUntouched();
        this.recargarSaldo(cuenta.cuenta_id);
        this.recargarMovimientos(cuenta.cuenta_id);
        this.guardando.set(false);
      },
      error: (err) => {
        console.error('Error al registrar abono', err);
        this.error.set(this.obtenerMensajeError(err, 'No se pudo registrar el abono.'));
        this.guardando.set(false);
      }
    });
  }

  private obtenerMetodoSeleccionado(): MetodoPago | null {
    const metodoPagoId = Number(this.form.controls.metodo_pago_id.value);
    return this.metodosPago().find((item) => item.id === metodoPagoId) ?? null;
  }

  private actualizarCuentaEnResultados(cuenta: CuentaCreditoSaldo): void {
    this.resultados.update((cuentas) =>
      cuentas.map((item) => (item.cuenta_id === cuenta.cuenta_id ? cuenta : item))
    );
  }

  private obtenerNumero(valor: string | number | null | undefined): number {
    const numero = Number(valor ?? 0);
    return Number.isFinite(numero) ? numero : 0;
  }

  private obtenerMensajeError(err: unknown, mensajeDefault: string): string {
    if (err instanceof HttpErrorResponse) {
      return this.httpErrorMessageService.obtenerMensaje(err, mensajeDefault);
    }

    return mensajeDefault;
  }
}
