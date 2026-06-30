import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';

import { Usuario } from '../../models/usuario.model';
import { UsuariosService } from '../../services/usuarios.service';
import { FormatoFechaPipe } from '../../../../core/pipes/formato-fecha.pipe';

@Component({
  selector: 'app-usuarios-list',
  imports: [CommonModule, FormatoFechaPipe],
  templateUrl: './usuarios-list.html',
  styleUrl: './usuarios-list.scss'
})
export class UsuariosListComponent implements OnInit {
  private readonly usuariosService = inject(UsuariosService);
  private readonly router = inject(Router);

  usuarios: Usuario[] = [];
  cargando = false;
  error = '';

  ngOnInit(): void {
    this.cargarUsuarios();
  }

  cargarUsuarios(): void {
    this.cargando = true;
    this.error = '';

    this.usuariosService.listar().subscribe({
      next: (data) => {
        this.usuarios = data;
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar usuarios:', err);
        this.error = 'No se pudieron cargar los usuarios.';
        this.cargando = false;
      }
    });
  }

  irNuevo(): void {
    this.router.navigate(['/usuarios/nuevo']);
  }

  editar(usuarioId: number): void {
    this.router.navigate(['/usuarios', usuarioId, 'editar']);
  }

  cambiarEstatus(usuario: Usuario): void {
    const nuevoEstatus = usuario.estatus === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    this.usuariosService.cambiarEstatus(usuario.id, { estatus: nuevoEstatus }).subscribe({
      next: () => {
        this.cargarUsuarios();
      },
      error: (err) => {
        console.error('Error al cambiar estatus:', err);
        alert('No se pudo cambiar el estatus.');
      }
    });
  }
}
