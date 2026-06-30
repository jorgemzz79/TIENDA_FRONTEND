import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../../core/config/api.constants';
import { Marca, MarcaCreate, MarcaDeleteResponse, MarcaUpdate } from '../models/marca.model';

@Injectable({
  providedIn: 'root'
})
export class MarcasService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_CONFIG.baseUrl}/marcas`;

  listar(): Observable<Marca[]> {
    return this.http.get<Marca[]>(`${this.baseUrl}/`);
  }

  obtener(marcaId: number): Observable<Marca> {
    return this.http.get<Marca>(`${this.baseUrl}/${marcaId}`);
  }

  crear(payload: MarcaCreate): Observable<Marca> {
    return this.http.post<Marca>(`${this.baseUrl}/`, payload);
  }

  actualizar(marcaId: number, payload: MarcaUpdate): Observable<Marca> {
    return this.http.put<Marca>(`${this.baseUrl}/${marcaId}`, payload);
  }

  eliminar(marcaId: number): Observable<MarcaDeleteResponse> {
    return this.http.delete<MarcaDeleteResponse>(`${this.baseUrl}/${marcaId}`);
  }
}
