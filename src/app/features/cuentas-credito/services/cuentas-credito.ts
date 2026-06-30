import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../../core/config/api.constants';
import {
  CuentaCredito,
  CuentaCreditoCreateDto,
  CuentaCreditoDisponibleVenta,
  CuentaCreditoMovimientosResponse,
  CuentaCreditoSaldo,
  CuentaCreditoSaldoListResponse,
  CuentaCreditoUpdateDto
} from '../models/cuenta-credito.model';

@Injectable({
  providedIn: 'root'
})
export class CuentasCreditoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_CONFIG.baseUrl}/cuentas-credito`;

  listar(): Observable<CuentaCredito[]> {
    return this.http.get<CuentaCredito[]>(`${this.baseUrl}/`);
  }

  obtener(cuentaId: number): Observable<CuentaCredito> {
    return this.http.get<CuentaCredito>(`${this.baseUrl}/${cuentaId}`);
  }

  crear(payload: CuentaCreditoCreateDto): Observable<CuentaCredito> {
    return this.http.post<CuentaCredito>(`${this.baseUrl}/`, payload);
  }

  actualizar(
    cuentaId: number,
    payload: CuentaCreditoUpdateDto
  ): Observable<CuentaCredito> {
    return this.http.put<CuentaCredito>(`${this.baseUrl}/${cuentaId}`, payload);
  }

  listarSaldos(filters?: {
    q?: string;
    folio?: string;
    estatus?: string;
    solo_con_saldo?: boolean;
  }): Observable<CuentaCreditoSaldoListResponse> {
    let params = new HttpParams();

    if (filters?.q) {
      params = params.set('q', filters.q);
    }

    if (filters?.folio) {
      params = params.set('folio', filters.folio);
    }

    if (filters?.estatus) {
      params = params.set('estatus', filters.estatus);
    }

    if (filters?.solo_con_saldo !== undefined) {
      params = params.set('solo_con_saldo', filters.solo_con_saldo);
    }

    return this.http.get<CuentaCreditoSaldoListResponse>(
      `${this.baseUrl}/saldos`,
      { params }
    );
  }

  obtenerSaldo(cuentaId: number): Observable<CuentaCreditoSaldo> {
    return this.http.get<CuentaCreditoSaldo>(
      `${this.baseUrl}/${cuentaId}/saldo`
    );
  }

  obtenerMovimientos(
    cuentaId: number
  ): Observable<CuentaCreditoMovimientosResponse> {
    return this.http.get<CuentaCreditoMovimientosResponse>(
      `${this.baseUrl}/${cuentaId}/movimientos`
    );
  }

  consultarDisponibleParaVenta(
    clienteId: number
  ): Observable<CuentaCreditoDisponibleVenta> {
    return this.http.get<CuentaCreditoDisponibleVenta>(
      `${this.baseUrl}/clientes/${clienteId}/disponible-para-venta`
    );
  }
}