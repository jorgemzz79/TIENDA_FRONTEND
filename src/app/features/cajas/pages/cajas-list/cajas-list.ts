import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { Caja } from '../../models/caja.model';
import { CajasService } from '../../services/cajas.service';
import { FormatoFechaPipe } from '../../../../core/pipes/formato-fecha.pipe';

@Component({
  selector: 'app-cajas-list',
  standalone: true,
  imports: [CommonModule, FormatoFechaPipe],
  templateUrl: './cajas-list.html',
  styleUrl: './cajas-list.scss'
})
export class CajasListComponent implements OnInit {
  private readonly cajasService = inject(CajasService);
  private readonly router = inject(Router);

  readonly cajas = signal<Caja[]>([]);
  readonly cargando = signal(false);
  readonly cambiandoEstatusId = signal<number | null>(null);
  readonly error = signal('');
  readonly exito = signal('');

  ngOnInit(): void {
    this.cargarCajas();
  }

  cargarCajas(): void {
    this.cargando.set(true);
    this.error.set('');
    this.exito.set('');

    this.cajasService.listar().subscribe({
      next: (response) => {
        this.cajas.set(response);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al cargar cajas', err);
        this.error.set('No se pudieron cargar las cajas.');
        this.cargando.set(false);
      }
    });
  }

  irANueva(): void {
    this.router.navigate(['/cajas/nueva']);
  }

  irAEditar(cajaId: number): void {
    this.router.navigate(['/cajas', cajaId, 'editar']);
  }

  cambiarEstatus(caja: Caja): void {
    const nuevoEstatus: 'ACTIVA' | 'INACTIVA' =
      caja.estatus === 'ACTIVA' ? 'INACTIVA' : 'ACTIVA';

    this.cambiandoEstatusId.set(caja.id);
    this.error.set('');
    this.exito.set('');

    this.cajasService.cambiarEstatus(caja.id, { estatus: nuevoEstatus }).subscribe({
      next: () => {
        this.exito.set(`La caja "${caja.nombre}" ahora está ${nuevoEstatus}.`);
        this.cambiandoEstatusId.set(null);
        this.cargarCajas();
      },
      error: (err) => {
        console.error('Error al cambiar estatus', err);
        this.error.set('No se pudo cambiar el estatus de la caja.');
        this.cambiandoEstatusId.set(null);
      }
    });
  }
}
