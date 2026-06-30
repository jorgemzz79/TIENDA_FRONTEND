import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { UsuarioCreate, UsuarioUpdate } from '../../models/usuario.model';
import { UsuariosService } from '../../services/usuarios.service';

@Component({
  selector: 'app-usuarios-form',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './usuarios-form.html',
  styleUrl: './usuarios-form.scss'
})
export class UsuariosFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly usuariosService = inject(UsuariosService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  usuarioId = signal<number | null>(null);
  guardando = signal(false);
  cargando = signal(false);
  error = signal('');

  esEdicion = computed(() => this.usuarioId() !== null);

  form = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(150)]],
    username: ['', [Validators.required, Validators.maxLength(100)]],
    password: ['']
  });

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');

    if (idParam) {
      this.usuarioId.set(Number(idParam));
      this.cargarUsuario(Number(idParam));
      this.form.get('username')?.disable();
      this.form.get('password')?.clearValidators();
      this.form.get('password')?.updateValueAndValidity();
    } else {
      this.form.get('password')?.setValidators([Validators.required, Validators.minLength(4)]);
      this.form.get('password')?.updateValueAndValidity();
    }
  }

  cargarUsuario(usuarioId: number): void {
    this.cargando.set(true);
    this.error.set('');

    this.usuariosService.obtener(usuarioId).subscribe({
      next: (usuario) => {
        this.form.patchValue({
          nombre: usuario.nombre,
          username: usuario.username
        });
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al cargar usuario:', err);
        this.error.set('No se pudo cargar el usuario.');
        this.cargando.set(false);
      }
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.error.set('');

    if (this.esEdicion()) {
      const payload: UsuarioUpdate = {
        rol_id: 1,
        nombre: this.form.getRawValue().nombre ?? ''
      };

      this.usuariosService.actualizar(this.usuarioId()!, payload).subscribe({
        next: () => {
          this.guardando.set(false);
          this.router.navigate(['/usuarios']);
        },
        error: (err) => {
          console.error('Error al actualizar usuario:', err);
          this.error.set('No se pudo actualizar el usuario.');
          this.guardando.set(false);
        }
      });

      return;
    }

    const payload: UsuarioCreate = {
      rol_id: 1,
      nombre: this.form.getRawValue().nombre ?? '',
      username: this.form.getRawValue().username ?? '',
      password: this.form.getRawValue().password ?? ''
    };

    this.usuariosService.crear(payload).subscribe({
      next: () => {
        this.guardando.set(false);
        this.router.navigate(['/usuarios']);
      },
      error: (err) => {
        console.error('Error al crear usuario:', err);
        this.error.set('No se pudo crear el usuario.');
        this.guardando.set(false);
      }
    });
  }

  cancelar(): void {
    this.router.navigate(['/usuarios']);
  }
}