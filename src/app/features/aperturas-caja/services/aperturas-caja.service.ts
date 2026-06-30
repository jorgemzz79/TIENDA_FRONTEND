import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../../core/config/api.constants';
import {
  AperturaCaja,
  AperturaCajaAbrirRequest,
  AperturaCajaCerrarRequest,
  AperturaCajaDetalle,
  AperturaCajaListadoResponse
} from '../models/apertura-caja.model';

@Injectable({
  providedIn: 'root'
})
export class AperturasCajaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_CONFIG.baseUrl}/aperturas-caja`;

  abrir(payload: AperturaCajaAbrirRequest): Observable<AperturaCaja> {
    return this.http.post<AperturaCaja>(`${this.baseUrl}/abrir`, payload);
  }

  obtenerAbiertaPorCaja(cajaId: number): Observable<AperturaCaja> {
    return this.http.get<AperturaCaja>(`${this.baseUrl}/abierta/caja/${cajaId}`);
  }

  obtenerMiActiva(): Observable<AperturaCaja> {
    return this.http.get<AperturaCaja>(`${this.baseUrl}/mi-activa`);
  }

  listarActivas(): Observable<AperturaCaja[]> {
    return this.http.get<AperturaCaja[]>(`${this.baseUrl}/activas`);
  }

  cerrar(aperturaId: number, payload: AperturaCajaCerrarRequest): Observable<AperturaCaja> {
    return this.http.post<AperturaCaja>(`${this.baseUrl}/${aperturaId}/cerrar`, payload);
  }

  obtenerDetalle(aperturaId: number): Observable<AperturaCajaDetalle> {
    return this.http.get<AperturaCajaDetalle>(`${this.baseUrl}/${aperturaId}/detalle`);
  }

  listarCortes(filtros?: {
    estatus?: string;
    caja_id?: number | null;
    usuario_id?: number | null;
    fecha_inicio?: string | null;
    fecha_fin?: string | null;
  }): Observable<AperturaCajaListadoResponse> {
    let params = new HttpParams();

    if (filtros?.estatus) {
      params = params.set('estatus', filtros.estatus);
    }

    if (filtros?.caja_id) {
      params = params.set('caja_id', filtros.caja_id);
    }

    if (filtros?.usuario_id) {
      params = params.set('usuario_id', filtros.usuario_id);
    }

    if (filtros?.fecha_inicio) {
      params = params.set('fecha_inicio', filtros.fecha_inicio);
    }

    if (filtros?.fecha_fin) {
      params = params.set('fecha_fin', filtros.fecha_fin);
    }

    return this.http.get<AperturaCajaListadoResponse>(this.baseUrl, { params });
  }
}