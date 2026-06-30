import { CommonModule } from '@angular/common';
import { Component, Input, OnInit, inject, signal } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { FormsModule } from '@angular/forms';

import { FormatoFechaPipe } from '../../../../core/pipes/formato-fecha.pipe';
import { Cliente } from '../../../clientes/models/cliente.model';
import { ClientesService } from '../../../clientes/services/clientes';
import {
  CuentaCreditoAutorizado,
  CuentaCreditoAutorizadoEstatus,
  CuentaCreditoAutorizadoCreateDto
} from '../../models/cuenta-credito-autorizado.model';
import { CuentasCreditoAutorizadosService } from '../../services/cuentas-credito-autorizados';

@Component({
  selector: 'app-cuenta-credito-autorizados',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, FormatoFechaPipe],
  templateUrl: './cuenta-credito-autorizados.html',
  styleUrl: './cuenta-credito-autorizados.scss'
})
export class CuentaCreditoAutorizadosComponent implements OnInit {
  @Input({ required: true }) cuentaId!: number;

  private readonly fb = inject(FormBuilder);
  private readonly clientesService = inject(ClientesService);
  private readonly autorizadosService = inject(CuentasCreditoAutorizadosService);

  readonly autorizados = signal<CuentaCreditoAutorizado[]>([]);
  readonly resultadosClientes = signal<Cliente[]>([]);
  readonly clienteSeleccionado = signal<Cliente | null>(null);

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly buscandoClientes = signal(false);

  readonly error = signal('');
  readonly exito = signal('');
  readonly errorBusquedaCliente = signal('');
  readonly sinPermisoAgregar = signal(false);

  busquedaCliente = '';

  readonly form = this.fb.group({
    cliente_id: [null as number | null, [Validators.required]],
    parentesco_o_relacion: ['', [Validators.required, Validators.maxLength(100)]],
    puede_comprar: [true],
    puede_abonar: [true],
    estatus: ['ACTIVO' as CuentaCreditoAutorizadoEstatus, [Validators.required]],
    observaciones: ['']
  });

  ngOnInit(): void {
    this.cargarAutorizados();
  }

  private obtenerMensajeError(error: any, fallback: string): string {
    if (typeof error?.error?.detail === 'string' && error.error.detail.trim()) {
      return error.error.detail.trim();
    }

    if (typeof error?.error?.message === 'string' && error.error.message.trim()) {
      return error.error.message.trim();
    }

    if (typeof error?.message === 'string' && error.message.trim()) {
      return error.message.trim();
    }

    return fallback;
  }

  cargarAutorizados(): void {
    if (!this.cuentaId) {
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    this.autorizadosService.listar(this.cuentaId).subscribe({
      next: (response) => {
        this.autorizados.set(response);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al cargar autorizados', err);
        this.error.set(
          this.obtenerMensajeError(err, 'No se pudieron cargar los autorizados.')
        );
        this.cargando.set(false);
      }
    });
  }

  buscarClientes(): void {
    const q = this.busquedaCliente.trim();

    this.resultadosClientes.set([]);
    this.errorBusquedaCliente.set('');

    if (q.length === 0) {
      return;
    }

    if (q.length < 2) {
      this.errorBusquedaCliente.set('Escriba al menos 2 caracteres para buscar.');
      return;
    }

    this.buscandoClientes.set(true);

    this.clientesService.buscar(q).subscribe({
      next: (response) => {
        this.resultadosClientes.set(response);
        this.buscandoClientes.set(false);
      },
      error: (err) => {
        console.error('Error al buscar clientes', err);
        this.errorBusquedaCliente.set(
          this.obtenerMensajeError(err, 'No se pudo realizar la búsqueda de clientes.')
        );
        this.buscandoClientes.set(false);
      }
    });
  }

  seleccionarCliente(cliente: Cliente): void {
    this.clienteSeleccionado.set(cliente);
    this.form.patchValue({
      cliente_id: cliente.id
    });
    this.resultadosClientes.set([]);
    this.busquedaCliente =
      `${cliente.nombres} ${cliente.apellido_paterno} ${cliente.apellido_materno}`.trim();
    this.errorBusquedaCliente.set('');
  }

  limpiarClienteSeleccionado(): void {
    this.clienteSeleccionado.set(null);
    this.busquedaCliente = '';
    this.resultadosClientes.set([]);
    this.form.patchValue({
      cliente_id: null
    });
  }

  guardar(): void {
    if (this.sinPermisoAgregar()) {
      this.error.set('No tienes permisos para realizar esta acción.');
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.error.set('');
    this.exito.set('');

    const raw = this.form.getRawValue();

    const payload: CuentaCreditoAutorizadoCreateDto = {
      cliente_id: Number(raw.cliente_id),
      parentesco_o_relacion: raw.parentesco_o_relacion?.trim() ?? '',
      puede_comprar: !!raw.puede_comprar,
      puede_abonar: !!raw.puede_abonar,
      estatus: (raw.estatus ?? 'ACTIVO') as CuentaCreditoAutorizadoEstatus,
      observaciones: raw.observaciones?.trim() || ''
    };

    this.autorizadosService.agregar(this.cuentaId, payload).subscribe({
      next: () => {
        this.guardando.set(false);
        this.exito.set('Autorizado agregado correctamente.');

        this.form.reset({
          cliente_id: null,
          parentesco_o_relacion: '',
          puede_comprar: true,
          puede_abonar: true,
          estatus: 'ACTIVO',
          observaciones: ''
        });

        this.busquedaCliente = '';
        this.resultadosClientes.set([]);
        this.clienteSeleccionado.set(null);

        this.cargarAutorizados();
      },
      error: (err) => {
        console.error('Error al agregar autorizado', err);

        if (err?.status === 403) {
          this.sinPermisoAgregar.set(true);
        }

        this.error.set(
          this.obtenerMensajeError(err, 'No se pudo agregar el autorizado.')
        );
        this.guardando.set(false);
      }
    });
  }

  get clienteIdControl() {
    return this.form.controls.cliente_id;
  }

  get parentescoControl() {
    return this.form.controls.parentesco_o_relacion;
  }
}
