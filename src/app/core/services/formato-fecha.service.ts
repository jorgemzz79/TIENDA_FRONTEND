import { formatDate } from '@angular/common';
import { Injectable } from '@angular/core';

export type FormatoFechaTipo = 'fecha' | 'fechaHora';
export type FormatoFechaValor = string | number | Date | null | undefined;

@Injectable({
  providedIn: 'root'
})
export class FormatoFechaService {
  private readonly locale = 'en-US';
  readonly formatoFecha = 'dd/MM/yyyy';
  readonly formatoFechaHora = 'dd/MM/yyyy HH:mm';

  formatear(valor: FormatoFechaValor, tipo: FormatoFechaTipo = 'fechaHora'): string {
    if (!valor) {
      return '';
    }

    const formato = tipo === 'fecha' ? this.formatoFecha : this.formatoFechaHora;

    try {
      return formatDate(valor, formato, this.locale);
    } catch (error) {
      console.error('No se pudo formatear la fecha.', { valor, formato, error });
      return 'Fecha inválida';
    }
  }
}
