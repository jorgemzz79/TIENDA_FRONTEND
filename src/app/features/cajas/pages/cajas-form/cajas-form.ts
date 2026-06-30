import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import {
  Caja,
  CajaCreate,
  CajaUpdate
} from '../../models/caja.model';
import { CajasService } from '../../services/cajas.service';

@Component({
  selector: 'app-cajas-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './cajas-form.html',
  styleUrl: './cajas-form.scss'
})
export class CajasFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly cajasService = inject(CajasService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly caja = signal<Caja | null>(null);

  readonly cajaId = computed(() => {
    const id = this.route.snapshot.paramMap.get('id');
    return id ? Number(id) : null;
  });

  readonly esEdicion = computed(() => this.cajaId() !== null);

  readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    descripcion: ['', [Validators.maxLength(255)]]
  });

  ngOnInit(): void {
    if (this.esEdicion()) {
      this.cargarCaja();
    }
  }

  cargarCaja(): void {
    const id = this.cajaId();

    if (!id) {
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    this.cajasService.obtener(id).subscribe({
      next: (response) => {
        this.caja.set(response);

        this.form.patchValue({
          nombre: response.nombre,
          descripcion: response.descripcion ?? ''
        });

        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al obtener caja', err);
        this.error.set(
          this.obtenerMensajeError(err, 'No se pudo cargar la información de la caja.')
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
      descripcion: raw.descripcion?.trim() || ''
    };

    if (this.esEdicion()) {
      const payload: CajaUpdate = {
        ...payloadBase
      };

      this.cajasService.actualizar(this.cajaId() as number, payload).subscribe({
        next: () => {
          this.guardando.set(false);
          this.router.navigate(['/cajas']);
        },
        error: (err) => {
          console.error('Error al actualizar caja', err);
          this.error.set(
            this.obtenerMensajeError(err, 'No se pudo actualizar la caja.')
          );
          this.guardando.set(false);
        }
      });

      return;
    }

    const payload: CajaCreate = {
      ...payloadBase
    };

    this.cajasService.crear(payload).subscribe({
      next: () => {
        this.guardando.set(false);
        this.router.navigate(['/cajas']);
      },
      error: (err) => {
        console.error('Error al crear caja', err);
        this.error.set(
          this.obtenerMensajeError(err, 'No se pudo crear la caja.')
        );
        this.guardando.set(false);
      }
    });
  }

  private obtenerMensajeError(err: unknown, mensajeDefault: string): string {
    if (err instanceof HttpErrorResponse) {
      const backendError = err.error;

      if (typeof backendError === 'string' && backendError.trim()) {
        return backendError;
      }

      if (
        backendError &&
        typeof backendError === 'object' &&
        'detail' in backendError
      ) {
        const detail = backendError.detail;

        if (typeof detail === 'string' && detail.trim()) {
          return detail;
        }

        if (Array.isArray(detail)) {
          return detail
            .map((item: any) => {
              if (typeof item === 'string') {
                return item;
              }

              if (item?.msg) {
                return item.msg;
              }

              return JSON.stringify(item);
            })
            .join(', ');
        }
      }

      if (err.message?.trim()) {
        return err.message;
      }
    }

    return mensajeDefault;
  }

  get nombre() {
    return this.form.controls.nombre;
  }

  get descripcion() {
    return this.form.controls.descripcion;
  }
}