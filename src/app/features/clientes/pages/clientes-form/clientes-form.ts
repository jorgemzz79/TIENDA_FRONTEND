import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import {
  Cliente,
  ClienteCreateDto,
  ClienteEstatus,
  ClienteUpdateDto
} from '../../models/cliente.model';
import { ClientesService } from '../../services/clientes';

@Component({
  selector: 'app-clientes-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './clientes-form.html',
  styleUrl: './clientes-form.scss'
})
export class ClientesForm implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly clientesService = inject(ClientesService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly cargando = signal<boolean>(false);
  readonly guardando = signal<boolean>(false);
  readonly error = signal<string>('');
  readonly cliente = signal<Cliente | null>(null);

  readonly clienteId = computed(() => {
    const id = this.route.snapshot.paramMap.get('id');
    return id ? Number(id) : null;
  });

  readonly esEdicion = computed(() => this.clienteId() !== null);

  readonly form = this.fb.group({
    nombres: ['', [Validators.required, Validators.maxLength(150)]],
    apellido_paterno: ['', [Validators.required, Validators.maxLength(100)]],
    apellido_materno: ['', [Validators.required, Validators.maxLength(100)]],
    telefono: ['', [Validators.required, Validators.maxLength(30)]],
    telefono_alterno: ['', [Validators.maxLength(30)]],
    direccion: ['', [Validators.maxLength(255)]],
    referencia_domicilio: ['', [Validators.maxLength(255)]],
    ciudad: ['', [Validators.maxLength(100)]],
    notas: ['', [Validators.maxLength(500)]],
    estatus: ['ACTIVO' as ClienteEstatus, [Validators.required]]
  });

  ngOnInit(): void {
    if (this.esEdicion()) {
      this.cargarCliente();
    }
  }

  cargarCliente(): void {
    const id = this.clienteId();

    if (!id) {
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    this.clientesService.obtener(id).subscribe({
      next: (response) => {
        this.cliente.set(response);

        this.form.patchValue({
          nombres: response.nombres,
          apellido_paterno: response.apellido_paterno,
          apellido_materno: response.apellido_materno,
          telefono: response.telefono,
          telefono_alterno: response.telefono_alterno ?? '',
          direccion: response.direccion ?? '',
          referencia_domicilio: response.referencia_domicilio ?? '',
          ciudad: response.ciudad ?? '',
          notas: response.notas ?? '',
          estatus: response.estatus
        });

        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al obtener cliente', err);
        this.error.set('No se pudo cargar la información del cliente.');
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
      nombres: raw.nombres?.trim() ?? '',
      apellido_paterno: raw.apellido_paterno?.trim() ?? '',
      apellido_materno: raw.apellido_materno?.trim() ?? '',
      telefono: raw.telefono?.trim() ?? '',
      telefono_alterno: raw.telefono_alterno?.trim() || '',
      direccion: raw.direccion?.trim() || '',
      referencia_domicilio: raw.referencia_domicilio?.trim() || '',
      ciudad: raw.ciudad?.trim() || '',
      notas: raw.notas?.trim() || '',
      estatus: (raw.estatus ?? 'ACTIVO') as ClienteEstatus
    };

    if (this.esEdicion()) {
      const clienteId = this.clienteId() as number;

      const payload: ClienteUpdateDto = {
        ...payloadBase
      };

      this.clientesService.actualizar(clienteId, payload).subscribe({
        next: () => {
          this.guardando.set(false);
          this.router.navigate(['/clientes']);
        },
        error: (err) => {
          console.error('Error al actualizar cliente', err);
          this.error.set('No se pudo actualizar el cliente.');
          this.guardando.set(false);
        }
      });

      return;
    }

    const payload: ClienteCreateDto = {
      ...payloadBase
    };

    this.clientesService.crear(payload).subscribe({
      next: () => {
        this.guardando.set(false);
        this.router.navigate(['/clientes']);
      },
      error: (err) => {
        console.error('Error al crear cliente', err);
        this.error.set('No se pudo crear el cliente.');
        this.guardando.set(false);
      }
    });
  }

  get nombres() {
    return this.form.controls.nombres;
  }

  get apellidoPaterno() {
    return this.form.controls.apellido_paterno;
  }

  get apellidoMaterno() {
    return this.form.controls.apellido_materno;
  }

  get telefono() {
    return this.form.controls.telefono;
  }
}