import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AppAlertComponent } from '../../../../core/components/app-alert/app-alert';
import { FORM_MAX_LENGTHS } from '../../../../core/config/form.constants';
import { HttpErrorMessageService } from '../../../../core/services/http-error-message.service';
import { Marca, MarcaCreate, MarcaEstatus, MarcaUpdate } from '../../models/marca.model';
import { MarcasService } from '../../services/marcas.service';

@Component({
  selector: 'app-marcas-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, AppAlertComponent],
  templateUrl: './marcas-form.html',
  styleUrl: './marcas-form.scss'
})
export class MarcasFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly marcasService = inject(MarcasService);
  private readonly httpErrorMessageService = inject(HttpErrorMessageService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly marca = signal<Marca | null>(null);

  readonly marcaId = computed(() => {
    const id = this.route.snapshot.paramMap.get('id');
    return id ? Number(id) : null;
  });

  readonly esEdicion = computed(() => this.marcaId() !== null);

  readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(FORM_MAX_LENGTHS.nombre)]],
    descripcion: ['', [Validators.maxLength(FORM_MAX_LENGTHS.descripcion)]],
    estatus: ['ACTIVA' as MarcaEstatus, [Validators.required]]
  });

  ngOnInit(): void {
    if (this.esEdicion()) {
      this.cargarMarca();
    }
  }

  cargarMarca(): void {
    const id = this.marcaId();

    if (!id) {
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    this.marcasService.obtener(id).subscribe({
      next: (response) => {
        this.marca.set(response);
        this.form.patchValue({
          nombre: response.nombre,
          descripcion: response.descripcion ?? '',
          estatus: response.estatus
        });
        this.cargando.set(false);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al obtener marca', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudo cargar la marca.')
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
      estatus: (raw.estatus ?? 'ACTIVA') as MarcaEstatus
    };

    if (this.esEdicion()) {
      const payload: MarcaUpdate = {
        ...payloadBase
      };

      this.marcasService.actualizar(this.marcaId() as number, payload).subscribe({
        next: () => {
          this.guardando.set(false);
          this.router.navigate(['/marcas']);
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error al actualizar marca', err);
          this.error.set(
            this.httpErrorMessageService.obtenerMensaje(err, 'No se pudo actualizar la marca.')
          );
          this.guardando.set(false);
        }
      });

      return;
    }

    const payload: MarcaCreate = {
      ...payloadBase
    };

    this.marcasService.crear(payload).subscribe({
      next: () => {
        this.guardando.set(false);
        this.router.navigate(['/marcas']);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al crear marca', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudo crear la marca.')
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
