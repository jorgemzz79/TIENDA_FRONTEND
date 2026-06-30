import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../../core/config/api.constants';
import {
  CuentaCreditoAutorizado,
  CuentaCreditoAutorizadoCreateDto
} from '../models/cuenta-credito-autorizado.model';

@Injectable({
  providedIn: 'root'
})
export class CuentasCreditoAutorizadosService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_CONFIG.baseUrl}/cuentas-credito`;

  listar(cuentaId: number): Observable<CuentaCreditoAutorizado[]> {
    return this.http.get<CuentaCreditoAutorizado[]>(
      `${this.baseUrl}/${cuentaId}/autorizados`
    );
  }

  agregar(
    cuentaId: number,
    payload: CuentaCreditoAutorizadoCreateDto
  ): Observable<CuentaCreditoAutorizado> {
    return this.http.post<CuentaCreditoAutorizado>(
      `${this.baseUrl}/${cuentaId}/autorizados`,
      payload
    );
  }
}