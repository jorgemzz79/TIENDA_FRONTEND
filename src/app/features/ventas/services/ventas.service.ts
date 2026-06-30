import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../../core/config/api.constants';
import {
  Venta,
  VentaCancelarResponse,
  VentaCreate
} from '../models/venta.model';

@Injectable({
  providedIn: 'root'
})
export class VentasService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_CONFIG.baseUrl}/ventas`;

  listar(): Observable<Venta[]> {
    return this.http.get<Venta[]>(`${this.baseUrl}/`);
  }

  obtener(ventaId: number): Observable<Venta> {
    return this.http.get<Venta>(`${this.baseUrl}/${ventaId}`);
  }

  crear(payload: VentaCreate): Observable<Venta> {
    return this.http.post<Venta>(`${this.baseUrl}/`, payload);
  }

  cancelar(ventaId: number): Observable<VentaCancelarResponse> {
    return this.http.put<VentaCancelarResponse>(
      `${this.baseUrl}/${ventaId}/cancelar`,
      {}
    );
  }

  listarPorApertura(aperturaId: number, usuarioId?: number | null): Observable<Venta[]> {
    let params = new HttpParams();

    if (usuarioId !== undefined && usuarioId !== null) {
      params = params.set('usuario_id', usuarioId);
    }

    return this.http.get<Venta[]>(
      `${this.baseUrl}/apertura/${aperturaId}`,
      { params }
    );
  }
}