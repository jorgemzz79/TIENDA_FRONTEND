import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../../core/config/api.constants';
import {
  Caja,
  CajaCreate,
  CajaUpdate,
  CajaCambiarEstatus
} from '../models/caja.model';

@Injectable({
  providedIn: 'root'
})
export class CajasService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_CONFIG.baseUrl}/cajas`;

  listar(): Observable<Caja[]> {
    return this.http.get<Caja[]>(`${this.baseUrl}/`);
  }

  obtener(cajaId: number): Observable<Caja> {
    return this.http.get<Caja>(`${this.baseUrl}/${cajaId}`);
  }

  crear(payload: CajaCreate): Observable<Caja> {
    return this.http.post<Caja>(`${this.baseUrl}/`, payload);
  }

  actualizar(cajaId: number, payload: CajaUpdate): Observable<Caja> {
    return this.http.put<Caja>(`${this.baseUrl}/${cajaId}`, payload);
  }

  cambiarEstatus(cajaId: number, payload: CajaCambiarEstatus): Observable<Caja> {
    return this.http.patch<Caja>(`${this.baseUrl}/${cajaId}/estatus`, payload);
  }
}