import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../../core/config/api.constants';
import {
  Producto,
  ProductoCreate,
  ProductoDeleteResponse,
  ProductoUpdate
} from '../models/producto.model';

@Injectable({
  providedIn: 'root'
})
export class ProductosService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_CONFIG.baseUrl}/productos`;

  listar(): Observable<Producto[]> {
    return this.http.get<Producto[]>(`${this.baseUrl}/`);
  }

  buscar(query: string): Observable<Producto[]> {
    const params = new HttpParams().set('q', query);
    return this.http.get<Producto[]>(`${this.baseUrl}/buscar`, { params });
  }

  obtener(productoId: number): Observable<Producto> {
    return this.http.get<Producto>(`${this.baseUrl}/${productoId}`);
  }

  crear(payload: ProductoCreate): Observable<Producto> {
    return this.http.post<Producto>(`${this.baseUrl}/`, payload);
  }

  actualizar(productoId: number, payload: ProductoUpdate): Observable<Producto> {
    return this.http.put<Producto>(`${this.baseUrl}/${productoId}`, payload);
  }

  eliminar(productoId: number): Observable<ProductoDeleteResponse> {
    return this.http.delete<ProductoDeleteResponse>(`${this.baseUrl}/${productoId}`);
  }
}
