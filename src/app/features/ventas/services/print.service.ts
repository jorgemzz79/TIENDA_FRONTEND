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
}