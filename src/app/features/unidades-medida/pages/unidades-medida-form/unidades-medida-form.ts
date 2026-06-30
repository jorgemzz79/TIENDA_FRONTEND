import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AppAlertComponent } from '../../../../core/components/app-alert/app-alert';
import { FORM_MAX_LENGTHS } from '../../../../core/config/form.constants';
import { HttpErrorMessageService } from '../../../../core/services/http-error-message.service';
import {
  UnidadMedida,
  UnidadMedidaCreate,
  UnidadMedidaEstatus,
  UnidadMedidaUpdate
} from '../../models/unidad-medida.model';
import { UnidadesMedidaService } from '../../services/unidades-medida.service';

@Component({
  selector: 'app-unidades-medida-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, AppAlertComponent],
  templateUrl: './unidades-medida-form.html',
  styleUrl: './unidades-medida-form.scss'
})
export class UnidadesMedidaFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly unidadesMedidaService = inject(UnidadesMedidaService);
  private readonly httpErrorMessageService = inject(HttpErrorMessageService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly unidad = signal<UnidadMedida | null>(null);

  readonly unidadId = computed(() => {
    const id = this.route.snapshot.paramMap.get('id');
    return id ? Number(id) : null;
  });

  readonly esEdicion = computed(() => this.unidadId() !== null);

  readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(FORM_MAX_LENGTHS.unidadMedidaNombre)]],
    clave: ['', [Validators.required, Validators.maxLength(FORM_MAX_LENGTHS.clave)]],
    permite_decimal: [false, [Validators.required]],
    estatus: ['ACTIVA' as UnidadMedidaEstatus, [Validators.required]]
  });

  ngOnInit(): void {
    if (this.esEdicion()) {
      this.cargarUnidad();
    }
  }

  cargarUnidad(): void {
    const id = this.unidadId();

    if (!id) {
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    this.unidadesMedidaService.obtener(id).subscribe({
      next: (response) => {
        this.unidad.set(response);
        this.form.patchValue({
          nombre: response.nombre,
          clave: response.clave,
          permite_decimal: response.permite_decimal,
          estatus: response.estatus
        });
        this.cargando.set(false);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al obtener unidad de medida', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudo cargar la unidad de medida.')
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
      clave: raw.clave?.trim() ?? '',
      permite_decimal: Boolean(raw.permite_decimal),
      estatus: (raw.estatus ?? 'ACTIVA') as UnidadMedidaEstatus
    };

    if (this.esEdicion()) {
      const payload: UnidadMedidaUpdate = {
        ...payloadBase
      };

      this.unidadesMedidaService.actualizar(this.unidadId() as number, payload).subscribe({
        next: () => {
          this.guardando.set(false);
          this.router.navigate(['/unidades-medida']);
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error al actualizar unidad de medida', err);
          this.error.set(
            this.httpErrorMessageService.obtenerMensaje(
              err,
              'No se pudo actualizar la unidad de medida.'
            )
          );
          this.guardando.set(false);
        }
      });

      return;
    }

    const payload: UnidadMedidaCreate = {
      ...payloadBase
    };

    this.unidadesMedidaService.crear(payload).subscribe({
      next: () => {
        this.guardando.set(false);
        this.router.navigate(['/unidades-medida']);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al crear unidad de medida', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudo crear la unidad de medida.')
        );
        this.guardando.set(false);
      }
    });
  }

  get nombre() {
    return this.form.controls.nombre;
  }

  get clave() {
    return this.form.controls.clave;
  }

  get permiteDecimal() {
    return this.form.controls.permite_decimal;
  }

  get estatus() {
    return this.form.controls.estatus;
  }
}
