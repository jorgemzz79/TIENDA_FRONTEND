import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../../core/config/api.constants';
import {
  Categoria,
  CategoriaCreate,
  CategoriaDeleteResponse,
  CategoriaUpdate
} from '../models/categoria.model';

@Injectable({
  providedIn: 'root'
})
export class CategoriasService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_CONFIG.baseUrl}/categorias`;

  listar(): Observable<Categoria[]> {
    return this.http.get<Categoria[]>(`${this.baseUrl}/`);
  }

  obtener(categoriaId: number): Observable<Categoria> {
    return this.http.get<Categoria>(`${this.baseUrl}/${categoriaId}`);
  }

  crear(payload: CategoriaCreate): Observable<Categoria> {
    return this.http.post<Categoria>(`${this.baseUrl}/`, payload);
  }

  actualizar(categoriaId: number, payload: CategoriaUpdate): Observable<Categoria> {
    return this.http.put<Categoria>(`${this.baseUrl}/${categoriaId}`, payload);
  }

  eliminar(categoriaId: number): Observable<CategoriaDeleteResponse> {
    return this.http.delete<CategoriaDeleteResponse>(`${this.baseUrl}/${categoriaId}`);
  }
}
