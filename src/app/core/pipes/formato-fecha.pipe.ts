import { Pipe, PipeTransform, inject } from '@angular/core';

import {
  FormatoFechaService,
  FormatoFechaTipo,
  FormatoFechaValor
} from '../services/formato-fecha.service';

@Pipe({
  name: 'formatoFecha',
  standalone: true
})
export class FormatoFechaPipe implements PipeTransform {
  private readonly formatoFechaService = inject(FormatoFechaService);

  transform(valor: FormatoFechaValor, tipo: FormatoFechaTipo = 'fechaHora'): string {
    return this.formatoFechaService.formatear(valor, tipo);
  }
}
