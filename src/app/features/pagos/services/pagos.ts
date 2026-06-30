import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../../core/config/api.constants';
import {
  Pago,
  PagoCancelarResponse,
  PagoCreate
} from '../models/pago.model';

@Injectable({
  providedIn: 'root'
})
export class PagosService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_CONFIG.baseUrl}/pagos`;

  crear(payload: PagoCreate): Observable<Pago> {
    return this.http.post<Pago>(`${this.baseUrl}/`, payload);
  }

  cancelar(pagoId: number): Observable<PagoCancelarResponse> {
    return this.http.put<PagoCancelarResponse>(
      `${this.baseUrl}/${pagoId}/cancelar`,
      {}
    );
  }
}