import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { Cliente } from '../../../clientes/models/cliente.model';
import { ClientesService } from '../../../clientes/services/clientes';
import {
  CuentaCredito,
  CuentaCreditoCreateDto,
  CuentaCreditoEstatus,
  CuentaCreditoUpdateDto
} from '../../models/cuenta-credito.model';
import { CuentasCreditoService } from '../../services/cuentas-credito';

@Component({
  selector: 'app-cuenta-credito-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './cuenta-credito-form.html',
  styleUrl: './cuenta-credito-form.scss'
})
export class CuentaCreditoFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly cuentasCreditoService = inject(CuentasCreditoService);
  private readonly clientesService = inject(ClientesService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly cuenta = signal<CuentaCredito | null>(null);
  readonly clientes = signal<Cliente[]>([]);

  readonly cuentaId = computed(() => {
    const id = this.route.snapshot.paramMap.get('id');
    return id ? Number(id) : null;
  });

  readonly esEdicion = computed(() => this.cuentaId() !== null);

  readonly form = this.fb.group({
    titular_cliente_id: [null as number | null, [Validators.required]],
    limite_credito: [0, [Validators.required, Validators.min(0)]],
    plazo_dias: [30, [Validators.required, Validators.min(1)]],
    fecha_ultimo_abono: [''],
    observaciones: [''],
    estatus: ['ACTIVA' as CuentaCreditoEstatus, [Validators.required]]
  });

  ngOnInit(): void {
    this.cargarClientes();

    if (this.esEdicion()) {
      this.cargarCuenta();
    }
  }

  private obtenerMensajeError(err: any, mensajePorDefecto: string): string {
    return (
      err?.error?.detail ||
      err?.error?.message ||
      err?.message ||
      mensajePorDefecto
    );
  }

  private obtenerUsuarioLogueadoId(): number {
    const posiblesClaves = ['user', 'usuario', 'auth_user', 'currentUser'];

    for (const clave of posiblesClaves) {
      const valor = localStorage.getItem(clave);
      if (!valor) continue;

      try {
        const parsed = JSON.parse(valor);
        const id = Number(parsed?.id ?? parsed?.usuario_id ?? parsed?.user_id);
        if (!Number.isNaN(id) && id > 0) {
          return id;
        }
      } catch {
        // ignorar
      }
    }

    const idPlano = Number(localStorage.getItem('usuario_id'));
    if (!Number.isNaN(idPlano) && idPlano > 0) {
      return idPlano;
    }

    return 1;
  }

  cargarClientes(): void {
    this.clientesService.listar().subscribe({
      next: (response) => this.clientes.set(response),
      error: (err) => {
        console.error('Error al cargar clientes', err);
        this.error.set(this.obtenerMensajeError(err, 'No se pudieron cargar los clientes.'));
      }
    });
  }

  cargarCuenta(): void {
    const id = this.cuentaId();
    if (!id) return;

    this.cargando.set(true);
    this.error.set('');

    this.cuentasCreditoService.obtener(id).subscribe({
      next: (response) => {
        this.cuenta.set(response);

        this.form.patchValue({
          titular_cliente_id: response.titular_cliente_id,
          limite_credito: Number(response.limite_credito),
          plazo_dias: response.plazo_dias,
          fecha_ultimo_abono: response.fecha_ultimo_abono ?? '',
          observaciones: response.observaciones ?? '',
          estatus: response.estatus as CuentaCreditoEstatus
        });

        this.form.controls.titular_cliente_id.disable();

        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al cargar cuenta', err);
        this.error.set(this.obtenerMensajeError(err, 'No se pudo cargar la cuenta.'));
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

    if (this.esEdicion()) {
      const payload: CuentaCreditoUpdateDto = {
        limite_credito: Number(raw.limite_credito ?? 0),
        plazo_dias: Number(raw.plazo_dias ?? 0),
        fecha_ultimo_abono: raw.fecha_ultimo_abono || null,
        observaciones: raw.observaciones?.trim() || '',
        estatus: (raw.estatus ?? 'ACTIVA') as CuentaCreditoEstatus
      };

      this.cuentasCreditoService.actualizar(this.cuentaId() as number, payload).subscribe({
        next: () => {
          this.guardando.set(false);
          this.router.navigate(['/cuentas-credito']);
        },
        error: (err) => {
          console.error('Error al actualizar cuenta', err);
          this.error.set(this.obtenerMensajeError(err, 'No se pudo actualizar la cuenta.'));
          this.guardando.set(false);
        }
      });

      return;
    }

    const payload: CuentaCreditoCreateDto = {
      titular_cliente_id: Number(raw.titular_cliente_id),
      limite_credito: Number(raw.limite_credito ?? 0),
      plazo_dias: Number(raw.plazo_dias ?? 30),
      fecha_ultimo_abono: raw.fecha_ultimo_abono || null,
      observaciones: raw.observaciones?.trim() || '',
      estatus: (raw.estatus ?? 'ACTIVA') as CuentaCreditoEstatus,
      usuario_autoriza_id: this.obtenerUsuarioLogueadoId()
    };

    this.cuentasCreditoService.crear(payload).subscribe({
      next: () => {
        this.guardando.set(false);
        this.router.navigate(['/cuentas-credito']);
      },
      error: (err) => {
        console.error('Error al crear cuenta', err);
        this.error.set(this.obtenerMensajeError(err, 'No se pudo crear la cuenta.'));
        this.guardando.set(false);
      }
    });
  }

  get titularClienteId() {
    return this.form.controls.titular_cliente_id;
  }

  get limiteCredito() {
    return this.form.controls.limite_credito;
  }

  get plazoDias() {
    return this.form.controls.plazo_dias;
  }
}