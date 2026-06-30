import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

import { MetodoPago } from '../models/metodo-pago.model';

@Injectable({
  providedIn: 'root'
})
export class MetodosPagoService {
  private readonly metodosPago: MetodoPago[] = [
    {
      id: 1,
      clave: 'EFECTIVO',
      nombre: 'Efectivo',
      aplica_en_caja: true,
      estatus: 'ACTIVO'
    },
    {
      id: 2,
      clave: 'TRANSFERENCIA',
      nombre: 'Transferencia',
      aplica_en_caja: true,
      estatus: 'ACTIVO'
    },
    {
      id: 3,
      clave: 'DEPOSITO',
      nombre: 'Depósito',
      aplica_en_caja: true,
      estatus: 'ACTIVO'
    },
    {
      id: 4,
      clave: 'OTRO',
      nombre: 'Otro',
      aplica_en_caja: true,
      estatus: 'ACTIVO'
    }
  ];

  listar(): Observable<MetodoPago[]> {
    return of(this.metodosPago);
  }

  obtenerPorId(id: number): Observable<MetodoPago | undefined> {
    return of(this.metodosPago.find((item) => item.id === id));
  }
}