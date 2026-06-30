import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface PrintTicketProducto {
  descripcion: string;
  importe: number;
}

export interface PrintTicketPayload {
  impresora: string;
  folio: string;
  fecha: string;
  caja: string;
  vendedor: string;
  cliente: string;
  tipo_pago: string;
  subtotal: number;
  descuento: number;
  total: number;
  efectivo_recibido: number;
  cambio: number;
  productos: PrintTicketProducto[];
  qr?: string;
}

export interface EstadosCuentaMovimientoPayload {
  fecha: string;
  concepto: string;
  referencia: string;
  cliente: string;
  cargo: number;
  abono: number;
  saldo: number;
}

export interface EstadosCuentaPayload {
  impresora: string;
  folio_pago: string;
  fecha_pago: string;
  cliente_pago: string;
  titular: string;
  cuenta_folio: string;
  metodo_pago: string;
  monto_abono: number;
  saldo_actual: number;
  credito_disponible: number;
  total_cargos: number;
  total_abonos: number;
  movimientos: EstadosCuentaMovimientoPayload[];
}

@Injectable({
  providedIn: 'root'
})
export class PrintService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://127.0.0.1:9100/api/impresion';

  imprimirTicket(payload: PrintTicketPayload): Observable<any> {
    return this.http.post(`${this.baseUrl}/imprimir-ticket`, payload);
  }

  imprimirPrueba(impresora: string, mensaje: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/imprimir-prueba`, {
      impresora,
      mensaje
    });
  }

  imprimirEstadosCuenta(payload: EstadosCuentaPayload): Observable<any> {
    return this.http.post(`${this.baseUrl}/imprimir-estados-cuenta`, payload);
  }
}