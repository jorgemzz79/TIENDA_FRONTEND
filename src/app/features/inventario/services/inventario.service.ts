import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../../core/config/api.constants';
import {
  AjusteInventarioCreate,
  EntradaManualCreate,
  ExistenciaProducto,
  MovimientoInventario,
  MovimientoInventarioResult,
  TipoMovimientoInventario
} from '../models/inventario.model';

@Injectable({
  providedIn: 'root'
})
export class InventarioService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_CONFIG.baseUrl}/inventario`;

  obtenerExistencia(productoId: number): Observable<ExistenciaProducto> {
    return this.http.get<ExistenciaProducto>(`${this.baseUrl}/productos/${productoId}/existencia`);
  }

  listarMovimientos(
    productoId: number,
    tipoMovimiento?: TipoMovimientoInventario | '',
    limite = 100
  ): Observable<MovimientoInventario[]> {
    let params = new HttpParams().set('limite', String(limite));

    if (tipoMovimiento) {
      params = params.set('tipo_movimiento', tipoMovimiento);
    }

    return this.http.get<MovimientoInventario[]>(
      `${this.baseUrl}/productos/${productoId}/movimientos`,
      { params }
    );
  }

  registrarEntrada(payload: EntradaManualCreate): Observable<MovimientoInventarioResult> {
    return this.http.post<MovimientoInventarioResult>(`${this.baseUrl}/entradas`, payload);
  }

  registrarAjuste(payload: AjusteInventarioCreate): Observable<MovimientoInventarioResult> {
    return this.http.post<MovimientoInventarioResult>(`${this.baseUrl}/ajustes`, payload);
  }
}
