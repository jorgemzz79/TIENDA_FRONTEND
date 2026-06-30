import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { FormatoFechaPipe } from '../../../../core/pipes/formato-fecha.pipe';
import { CuentaCreditoSaldo } from '../../models/cuenta-credito.model';
import { CuentasCreditoService } from '../../services/cuentas-credito';

@Component({
  selector: 'app-cuentas-credito-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, FormatoFechaPipe],
  templateUrl: './cuentas-credito-page.html',
  styleUrl: './cuentas-credito-page.scss'
})
export class CuentasCreditoPageComponent implements OnInit {

  expandedCuentaId: number | null = null;

toggleExpand(cuentaId: number): void {
  this.expandedCuentaId = this.expandedCuentaId === cuentaId ? null : cuentaId;
}

  private readonly cuentasCreditoService = inject(CuentasCreditoService);
  private readonly router = inject(Router);

  readonly cuentas = signal<CuentaCreditoSaldo[]>([]);
  readonly cargando = signal(false);
  readonly error = signal('');

  busqueda = '';
  folio = '';
  estatus = '';
  soloConSaldo = false;

  ngOnInit(): void {
    this.cargarSaldos();
  }

  cargarSaldos(): void {
    this.cargando.set(true);
    this.error.set('');

    this.cuentasCreditoService.listarSaldos({
      q: this.busqueda || undefined,
      folio: this.folio || undefined,
      estatus: this.estatus || undefined,
      solo_con_saldo: this.soloConSaldo
    }).subscribe({
      next: (response) => {
        this.cuentas.set(response.items);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al cargar saldos', err);
        this.error.set('No se pudieron cargar las cuentas de crédito.');
        this.cargando.set(false);
      }
    });
  }

  limpiarFiltros(): void {
    this.busqueda = '';
    this.folio = '';
    this.estatus = '';
    this.soloConSaldo = false;
    this.cargarSaldos();
  }

  irANueva(): void {
    this.router.navigate(['/cuentas-credito/nueva']);
  }

  irAEditar(cuentaId: number): void {
    this.router.navigate(['/cuentas-credito', cuentaId, 'editar']);
  }

  irADetalle(cuentaId: number): void {
    this.router.navigate(['/cuentas-credito', cuentaId]);
  }
}
