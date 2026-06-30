import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { Cliente } from '../../models/cliente.model';
import { ClientesService } from '../../services/clientes';
import { FormatoFechaPipe } from '../../../../core/pipes/formato-fecha.pipe';

@Component({
  selector: 'app-clientes-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, FormatoFechaPipe],
  templateUrl: './clientes-page.html',
  styleUrl: './clientes-page.scss'
})
export class ClientesPage implements OnInit {
  private readonly clientesService = inject(ClientesService);
  private readonly router = inject(Router);

  readonly clientes = signal<Cliente[]>([]);
  readonly cargando = signal<boolean>(false);
  readonly error = signal<string>('');

  busqueda = '';

  ngOnInit(): void {
    this.cargarClientes();
  }

  cargarClientes(): void {
    this.cargando.set(true);
    this.error.set('');

    this.clientesService.listar().subscribe({
      next: (response) => {
        this.clientes.set(response);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al cargar clientes', err);
        this.error.set('No se pudieron cargar los clientes.');
        this.cargando.set(false);
      }
    });
  }

  buscarClientes(): void {
    const q = this.busqueda.trim();

    if (q.length === 0) {
      this.cargarClientes();
      return;
    }

    if (q.length < 2) {
      this.error.set('La búsqueda debe tener al menos 2 caracteres.');
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    this.clientesService.buscar(q).subscribe({
      next: (response) => {
        this.clientes.set(response);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al buscar clientes', err);
        this.error.set('No se pudieron buscar los clientes.');
        this.cargando.set(false);
      }
    });
  }

  limpiarBusqueda(): void {
    this.busqueda = '';
    this.cargarClientes();
  }

  irAEditar(clienteId: number): void {
    this.router.navigate(['/clientes', clienteId, 'editar']);
  }
}
