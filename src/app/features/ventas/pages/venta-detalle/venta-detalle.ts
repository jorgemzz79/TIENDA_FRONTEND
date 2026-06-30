import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { FormatoFechaPipe } from '../../../../core/pipes/formato-fecha.pipe';
import { FormatoFechaService } from '../../../../core/services/formato-fecha.service';
import { Venta } from '../../models/venta.model';
import { VentasService } from '../../services/ventas.service';


import {
  PrintService,
  PrintTicketPayload
} from '../../services/print.service';

@Component({
  selector: 'app-venta-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink, FormatoFechaPipe],
  templateUrl: './venta-detalle.html',
  styleUrl: './venta-detalle.scss'
})
export class VentaDetalleComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly ventasService = inject(VentasService);
  private readonly printService = inject(PrintService);
  private readonly formatoFechaService = inject(FormatoFechaService);

  readonly venta = signal<Venta | null>(null);
  readonly cargando = signal(false);
  readonly error = signal('');

  readonly imprimiendo = signal(false);
  readonly errorImpresion = signal('');
  readonly exitoImpresion = signal('');

  private readonly impresora = 'POS-80C';

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      return;
    }

    this.cargarVenta(id);
  }

  cargarVenta(ventaId: number): void {
    this.cargando.set(true);
    this.error.set('');

    this.ventasService.obtener(ventaId).subscribe({
      next: (response) => {
        this.venta.set(response);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al obtener venta', err);
        this.error.set('No se pudo cargar la venta.');
        this.cargando.set(false);
      }
    });
  }

  imprimirTicket(): void {
    const ventaActual = this.venta();

    if (!ventaActual) {
      return;
    }

    this.imprimiendo.set(true);
    this.errorImpresion.set('');
    this.exitoImpresion.set('');

    const payload = this.construirPayloadImpresion(ventaActual);

    this.printService.imprimirTicket(payload).subscribe({
      next: () => {
        this.imprimiendo.set(false);
        this.exitoImpresion.set('Ticket enviado correctamente a impresión.');
      },
      error: (err) => {
        console.error('Error al imprimir ticket', err);

        const mensaje =
          err?.error?.detail ||
          err?.error?.message ||
          err?.message ||
          'No se pudo imprimir el ticket.';

        this.errorImpresion.set(mensaje);
        this.imprimiendo.set(false);
      }
    });
  }

  private construirPayloadImpresion(venta: Venta): PrintTicketPayload {
    return {
      impresora: this.impresora,
      folio: venta.folio,
      fecha: this.formatoFechaService.formatear(venta.fecha_venta),
      caja: String(venta.apertura_caja_id ?? ''),
      vendedor: venta.usuario_nombre || 'Usuario',
      cliente: venta.cliente_nombre || 'PUBLICO GENERAL',
      tipo_pago: venta.tipo_pago,
      subtotal: Number(venta.subtotal ?? 0),
      descuento: Number(venta.descuento ?? 0),
      total: Number(venta.total ?? 0),
      efectivo_recibido: Number(venta.efectivo_recibido ?? 0),
      cambio: Number(venta.cambio ?? 0),
      productos: [
        {
          descripcion: `Venta ${venta.folio}`,
          importe: Number(venta.total ?? 0)
        }
      ],
      qr: `https://www.facebook.com/SixtyFashion/?locale=es_LA`
    };
  }

}
