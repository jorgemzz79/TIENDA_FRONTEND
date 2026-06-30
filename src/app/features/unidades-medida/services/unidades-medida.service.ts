import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../../core/config/api.constants';
import {
  UnidadMedida,
  UnidadMedidaCreate,
  UnidadMedidaDeleteResponse,
  UnidadMedidaUpdate
} from '../models/unidad-medida.model';

@Injectable({
  providedIn: 'root'
})
export class UnidadesMedidaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_CONFIG.baseUrl}/unidades-medida`;

  listar(): Observable<UnidadMedida[]> {
    return this.http.get<UnidadMedida[]>(`${this.baseUrl}/`);
  }

  obtener(unidadId: number): Observable<UnidadMedida> {
    return this.http.get<UnidadMedida>(`${this.baseUrl}/${unidadId}`);
  }

  crear(payload: UnidadMedidaCreate): Observable<UnidadMedida> {
    return this.http.post<UnidadMedida>(`${this.baseUrl}/`, payload);
  }

  actualizar(unidadId: number, payload: UnidadMedidaUpdate): Observable<UnidadMedida> {
    return this.http.put<UnidadMedida>(`${this.baseUrl}/${unidadId}`, payload);
  }

  eliminar(unidadId: number): Observable<UnidadMedidaDeleteResponse> {
    return this.http.delete<UnidadMedidaDeleteResponse>(`${this.baseUrl}/${unidadId}`);
  }
}
