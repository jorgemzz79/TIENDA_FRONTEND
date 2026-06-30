import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AppAlertComponent } from '../../../../core/components/app-alert/app-alert';
import { FORM_MAX_LENGTHS } from '../../../../core/config/form.constants';
import { HttpErrorMessageService } from '../../../../core/services/http-error-message.service';
import {
  Categoria,
  CategoriaCreate,
  CategoriaEstatus,
  CategoriaUpdate
} from '../../models/categoria.model';
import { CategoriasService } from '../../services/categorias.service';

@Component({
  selector: 'app-categorias-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, AppAlertComponent],
  templateUrl: './categorias-form.html',
  styleUrl: './categorias-form.scss'
})
export class CategoriasFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly categoriasService = inject(CategoriasService);
  private readonly httpErrorMessageService = inject(HttpErrorMessageService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly categoria = signal<Categoria | null>(null);

  readonly categoriaId = computed(() => {
    const id = this.route.snapshot.paramMap.get('id');
    return id ? Number(id) : null;
  });

  readonly esEdicion = computed(() => this.categoriaId() !== null);

  readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(FORM_MAX_LENGTHS.nombre)]],
    descripcion: ['', [Validators.maxLength(FORM_MAX_LENGTHS.descripcion)]],
    estatus: ['ACTIVO' as CategoriaEstatus, [Validators.required]]
  });

  ngOnInit(): void {
    if (this.esEdicion()) {
      this.cargarCategoria();
    }
  }

  cargarCategoria(): void {
    const id = this.categoriaId();

    if (!id) {
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    this.categoriasService.obtener(id).subscribe({
      next: (response) => {
        this.categoria.set(response);
        this.form.patchValue({
          nombre: response.nombre,
          descripcion: response.descripcion ?? '',
          estatus: response.estatus
        });
        this.cargando.set(false);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al obtener categoría', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudo cargar la categoría.')
        );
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

    const raw = this.form.getRawValue();
    const payloadBase = {
      nombre: raw.nombre?.trim() ?? '',
      descripcion: raw.descripcion?.trim() || '',
      estatus: (raw.estatus ?? 'ACTIVO') as CategoriaEstatus
    };

    if (this.esEdicion()) {
      const payload: CategoriaUpdate = {
        ...payloadBase
      };

      this.categoriasService.actualizar(this.categoriaId() as number, payload).subscribe({
        next: () => {
          this.guardando.set(false);
          this.router.navigate(['/categorias']);
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error al actualizar categoría', err);
          this.error.set(
            this.httpErrorMessageService.obtenerMensaje(err, 'No se pudo actualizar la categoría.')
          );
          this.guardando.set(false);
        }
      });

      return;
    }

    const payload: CategoriaCreate = {
      ...payloadBase
    };

    this.categoriasService.crear(payload).subscribe({
      next: () => {
        this.guardando.set(false);
        this.router.navigate(['/categorias']);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al crear categoría', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudo crear la categoría.')
        );
        this.guardando.set(false);
      }
    });
  }

  get nombre() {
    return this.form.controls.nombre;
  }

  get descripcion() {
    return this.form.controls.descripcion;
  }

  get estatus() {
    return this.form.controls.estatus;
  }
}
