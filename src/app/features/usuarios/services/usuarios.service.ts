import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../../core/config/api.constants';
import {
  Usuario,
  UsuarioCambioEstatus,
  UsuarioCambioPassword,
  UsuarioCreate,
  UsuarioUpdate
} from '../models/usuario.model';

@Injectable({
  providedIn: 'root'
})
export class UsuariosService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_CONFIG.baseUrl}/usuarios`;

  listar(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(`${this.baseUrl}/`);
  }

  obtener(usuarioId: number): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.baseUrl}/${usuarioId}`);
  }

  crear(payload: UsuarioCreate): Observable<Usuario> {
    return this.http.post<Usuario>(`${this.baseUrl}/`, payload);
  }

  actualizar(usuarioId: number, payload: UsuarioUpdate): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.baseUrl}/${usuarioId}`, payload);
  }

  cambiarEstatus(usuarioId: number, payload: UsuarioCambioEstatus): Observable<Usuario> {
    return this.http.patch<Usuario>(`${this.baseUrl}/${usuarioId}/estatus`, payload);
  }

  cambiarPassword(usuarioId: number, payload: UsuarioCambioPassword): Observable<string> {
    return this.http.patch(`${this.baseUrl}/${usuarioId}/password`, payload, {
      responseType: 'text'
    });
  }
}