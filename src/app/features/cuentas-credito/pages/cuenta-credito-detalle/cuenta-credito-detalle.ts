import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { FormatoFechaPipe } from '../../../../core/pipes/formato-fecha.pipe';
import { FormatoFechaService } from '../../../../core/services/formato-fecha.service';
import { CuentaCreditoAutorizadosComponent } from '../cuenta-credito-autorizados/cuenta-credito-autorizados';
import {
  CuentaCreditoMovimientosResponse,
  CuentaCreditoSaldo
} from '../../models/cuenta-credito.model';
import { CuentasCreditoService } from '../../services/cuentas-credito';
import { PrintService } from '../../services/print.service';

@Component({
  selector: 'app-cuenta-credito-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink, CuentaCreditoAutorizadosComponent, FormatoFechaPipe],
  templateUrl: './cuenta-credito-detalle.html',
  styleUrl: './cuenta-credito-detalle.scss'
})
export class CuentaCreditoDetalleComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly cuentasCreditoService = inject(CuentasCreditoService);
  private readonly printService = inject(PrintService);
  private readonly formatoFechaService = inject(FormatoFechaService);

  readonly saldo = signal<CuentaCreditoSaldo | null>(null);
  readonly movimientos = signal<CuentaCreditoMovimientosResponse | null>(null);
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly exitoAbono = signal(false);

  readonly imprimiendo = signal(false);
  readonly errorImpresion = signal('');
  readonly exitoImpresion = signal('');

  private readonly impresora = 'POS-80C';

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) return;

    const abonoOk = this.route.snapshot.queryParamMap.get('abono');
    this.exitoAbono.set(abonoOk === 'ok');

    this.cargarDetalle(id);
  }

  cargarDetalle(cuentaId: number): void {
    this.cargando.set(true);
    this.error.set('');

    this.cuentasCreditoService.obtenerSaldo(cuentaId).subscribe({
      next: (saldoResp) => {
        this.saldo.set(saldoResp);

        this.cuentasCreditoService.obtenerMovimientos(cuentaId).subscribe({
          next: (movResp) => {
            this.movimientos.set(movResp);
            this.cargando.set(false);
          },
          error: (err) => {
            console.error('Error al cargar movimientos', err);
            this.error.set('No se pudieron cargar los movimientos.');
            this.cargando.set(false);
          }
        });
      },
      error: (err) => {
        console.error('Error al cargar saldo', err);
        this.error.set('No se pudo cargar el detalle de la cuenta.');
        this.cargando.set(false);
      }
    });
  }

  imprimirEstadoCuenta(): void {
    const saldoActual = this.saldo();
    const movimientosActuales = this.movimientos();

    if (!saldoActual || !movimientosActuales) {
      return;
    }

    this.imprimiendo.set(true);
    this.errorImpresion.set('');
    this.exitoImpresion.set('');

    const payload = this.construirPayloadEstadoCuenta(
      saldoActual,
      movimientosActuales
    );

    this.printService.imprimirEstadosCuenta(payload).subscribe({
      next: () => {
        this.imprimiendo.set(false);
        this.exitoImpresion.set('Estado de cuenta enviado a impresión.');
      },
      error: (err) => {
        console.error('Error al imprimir estado de cuenta', err);

        const mensaje =
          err?.error?.detail ||
          err?.error?.message ||
          err?.message ||
          'No se pudo imprimir el estado de cuenta.';

        this.errorImpresion.set(mensaje);
        this.imprimiendo.set(false);
      }
    });
  }

  private construirPayloadEstadoCuenta(
    saldo: CuentaCreditoSaldo,
    movimientos: CuentaCreditoMovimientosResponse
  ) {
    return {
      impresora: this.impresora,
      folio_pago: `EST-${saldo.cuenta_id}`,
      fecha_pago: this.formatoFechaService.formatear(new Date()),
      cliente_pago: saldo.titular,
      titular: saldo.titular,
      cuenta_folio: saldo.folio,
      metodo_pago: 'N/A',
      monto_abono: 0,
      saldo_actual: Number(saldo.saldo_actual ?? 0),
      credito_disponible: Number(saldo.credito_disponible ?? 0),
      total_cargos: Number(saldo.total_cargos ?? 0),
      total_abonos: Number(saldo.total_abonos ?? 0),
      movimientos: (movimientos.movimientos ?? []).map((movimiento) => ({
        fecha: this.formatoFechaService.formatear(movimiento.fecha_movimiento),
        concepto: movimiento.tipo_movimiento,
        referencia: movimiento.referencia || '',
        cliente: movimiento.cliente_nombre || '',
        cargo: Number(movimiento.cargo ?? 0),
        abono: Number(movimiento.abono ?? 0),
        saldo: Number(movimiento.saldo_resultante ?? 0)
      }))
    };
  }

}
