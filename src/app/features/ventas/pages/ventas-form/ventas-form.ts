import { CommonModule, CurrencyPipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

import { AperturaCaja } from '../../../aperturas-caja/models/apertura-caja.model';
import { AperturasCajaService } from '../../../aperturas-caja/services/aperturas-caja.service';
import { Caja } from '../../../cajas/models/caja.model';
import { CajasService } from '../../../cajas/services/cajas.service';
import { Cliente } from '../../../clientes/models/cliente.model';
import { ClientesService } from '../../../clientes/services/clientes';
import { CuentaCreditoDisponibleVenta } from '../../../cuentas-credito/models/cuenta-credito.model';
import { CuentasCreditoService } from '../../../cuentas-credito/services/cuentas-credito';
import { Producto } from '../../../productos/models/producto.model';
import { ProductosService } from '../../../productos/services/productos.service';
import { VentaCreate, VentaTipoPago } from '../../models/venta.model';
import { VentasService } from '../../services/ventas.service';

interface CarritoVentaItem {
  id: string;
  producto: Producto;
  cantidad: number;
  precio_unitario: number;
  descuento: number;
}

@Component({
  selector: 'app-ventas-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, CurrencyPipe, DecimalPipe],
  templateUrl: './ventas-form.html',
  styleUrl: './ventas-form.scss'
})
export class VentasFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly aperturasCajaService = inject(AperturasCajaService);
  private readonly cajasService = inject(CajasService);
  private readonly productosService = inject(ProductosService);
  private readonly clientesService = inject(ClientesService);
  private readonly cuentasCreditoService = inject(CuentasCreditoService);
  private readonly ventasService = inject(VentasService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly cargandoCaja = signal(false);
  readonly buscandoProductos = signal(false);
  readonly buscandoClientes = signal(false);
  readonly consultandoCredito = signal(false);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly errorProductos = signal('');
  readonly errorClientes = signal('');

  readonly aperturaActiva = signal<AperturaCaja | null>(null);
  readonly caja = signal<Caja | null>(null);
  readonly resultadosProductos = signal<Producto[]>([]);
  readonly resultadosClientes = signal<Cliente[]>([]);
  readonly clienteSeleccionado = signal<Cliente | null>(null);
  readonly creditoDisponible = signal<CuentaCreditoDisponibleVenta | null>(null);
  readonly carrito = signal<CarritoVentaItem[]>([]);
  readonly tipoPagoActual = signal<VentaTipoPago>('EFECTIVO');
  readonly efectivoRecibido = signal(0);

  readonly datosForm = this.fb.group({
    tipo_pago: ['EFECTIVO' as VentaTipoPago, [Validators.required]],
    cliente_busqueda: [''],
    observaciones: [''],
    efectivo_recibido: [0, [Validators.min(0)]]
  });

  readonly busquedaProductoForm = this.fb.group({
    busqueda: ['', [Validators.required, Validators.minLength(2)]]
  });

  readonly subtotal = computed(() =>
    this.redondearImporte(
      this.carrito().reduce((total, item) => total + item.cantidad * item.precio_unitario, 0)
    )
  );

  readonly descuento = computed(() =>
    this.redondearImporte(this.carrito().reduce((total, item) => total + this.descuentoItem(item), 0))
  );

  readonly total = computed(() =>
    this.redondearImporte(this.carrito().reduce((total, item) => total + this.totalItem(item), 0))
  );

  readonly cambio = computed(() => {
    if (!this.esContado()) {
      return 0;
    }

    return Math.max(this.efectivoRecibido() - this.total(), 0);
  });

  readonly faltante = computed(() => {
    if (!this.esContado()) {
      return 0;
    }

    return Math.max(this.total() - this.efectivoRecibido(), 0);
  });

  readonly ventaCreditoBloqueada = computed(() => {
    if (!this.esCredito()) {
      return false;
    }

    const credito = this.creditoDisponible();
    return !credito || !credito.tiene_cuenta_credito || !credito.venta_credito_permitida;
  });

  ngOnInit(): void {
    this.validarCajaActiva();
    this.configurarBusquedaClientes();
    this.configurarTipoPago();
    this.configurarEfectivoRecibido();
  }

  buscarProductos(): void {
    if (this.busquedaProductoForm.invalid) {
      this.busquedaProductoForm.markAllAsTouched();
      return;
    }

    const query = this.busquedaProductoForm.controls.busqueda.value?.trim() ?? '';

    this.buscandoProductos.set(true);
    this.errorProductos.set('');

    this.productosService.buscar(query).subscribe({
      next: (productos) => {
        this.resultadosProductos.set(productos ?? []);
        this.buscandoProductos.set(false);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al buscar productos', err);
        this.resultadosProductos.set([]);
        this.errorProductos.set(this.obtenerMensajeError(err, 'No se pudieron buscar productos.'));
        this.buscandoProductos.set(false);
      }
    });
  }

  limpiarBusquedaProductos(): void {
    this.busquedaProductoForm.reset({ busqueda: '' });
    this.resultadosProductos.set([]);
    this.errorProductos.set('');
  }

  agregarProducto(producto: Producto): void {
    if (!this.productoDisponible(producto)) {
      this.errorProductos.set('El producto no tiene stock disponible para venta.');
      return;
    }

    const itemId = this.itemIdProducto(producto.id);
    const itemExistente = this.carrito().find((item) => item.id === itemId);

    if (itemExistente) {
      this.actualizarItem(itemId, {
        ...itemExistente,
        cantidad: this.normalizarCantidad(itemExistente.cantidad + 1, producto)
      });
      return;
    }

    this.carrito.set([
      ...this.carrito(),
      {
        id: itemId,
        producto,
        cantidad: 1,
        precio_unitario: this.toNumber(producto.precio_venta),
        descuento: 0
      }
    ]);

    this.errorProductos.set('');
  }

  cambiarCantidad(itemId: string, event: Event): void {
    const item = this.carrito().find((carritoItem) => carritoItem.id === itemId);

    if (!item) {
      return;
    }

    const input = event.target as HTMLInputElement;
    this.actualizarItem(itemId, {
      ...item,
      cantidad: this.normalizarCantidad(Number(input.value), item.producto)
    });
  }

  cambiarDescuento(itemId: string, event: Event): void {
    const item = this.carrito().find((carritoItem) => carritoItem.id === itemId);

    if (!item) {
      return;
    }

    const input = event.target as HTMLInputElement;
    const descuento = Math.max(this.toNumber(input.value), 0);

    this.actualizarItem(itemId, {
      ...item,
      descuento: Math.min(descuento, this.subtotalItem(item))
    });
  }

  eliminarItem(itemId: string): void {
    this.carrito.set(this.carrito().filter((item) => item.id !== itemId));
  }

  seleccionarCliente(cliente: Cliente): void {
    this.clienteSeleccionado.set(cliente);
    this.datosForm.patchValue({
      cliente_busqueda: this.nombreCompletoCliente(cliente)
    });
    this.resultadosClientes.set([]);
    this.errorClientes.set('');
    this.creditoDisponible.set(null);

    if (this.esCredito()) {
      this.consultarCreditoDisponible(cliente.id);
    }
  }

  limpiarCliente(): void {
    this.clienteSeleccionado.set(null);
    this.creditoDisponible.set(null);
    this.resultadosClientes.set([]);
    this.errorClientes.set('');
    this.datosForm.patchValue({ cliente_busqueda: '' });
  }

  guardar(): void {
    if (!this.aperturaActiva()) {
      this.error.set('Debe existir una caja abierta para crear la venta.');
      return;
    }

    if (!this.clienteSeleccionado()) {
      this.error.set('Debe seleccionar un cliente.');
      return;
    }

    if (!this.carrito().length) {
      this.error.set('Debe agregar al menos un producto al carrito.');
      return;
    }

    if (this.total() <= 0) {
      this.error.set('El total de la venta debe ser mayor a cero.');
      return;
    }

    if (this.esContado() && this.faltante() > 0) {
      this.error.set('El efectivo recibido no cubre el total de la venta.');
      return;
    }

    if (this.esCredito() && !this.validarVentaCredito()) {
      return;
    }

    const raw = this.datosForm.getRawValue();
    const payload: VentaCreate = {
      cliente_compra_id: this.clienteSeleccionado()?.id ?? null,
      cuenta_credito_id: this.esCredito() ? this.creditoDisponible()?.cuenta_credito_id ?? null : null,
      tipo_pago: raw.tipo_pago ?? 'EFECTIVO',
      total: this.total(),
      detalles: this.carrito().map((item) => ({
        producto_id: item.producto.id,
        descripcion: item.producto.nombre,
        cantidad: this.redondearCantidad(item.cantidad),
        precio_unitario: this.redondearImporte(item.precio_unitario),
        descuento: this.redondearImporte(this.descuentoItem(item))
      })),
      observaciones: raw.observaciones?.trim() || '',
      notas: ''
    };

    this.guardando.set(true);
    this.error.set('');

    this.ventasService.crear(payload).subscribe({
      next: (response) => {
        this.guardando.set(false);
        this.router.navigate(['/ventas', response.id]);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al crear venta', err);
        this.error.set(this.obtenerMensajeError(err, 'No se pudo crear la venta.'));
        this.guardando.set(false);
      }
    });
  }

  esContado(): boolean {
    return this.tipoPagoActual() === 'EFECTIVO';
  }

  esCredito(): boolean {
    return this.tipoPagoActual() === 'CREDITO';
  }

  productoDisponible(producto: Producto): boolean {
    return producto.permite_venta_sin_stock || this.toNumber(producto.stock_actual) > 0;
  }

  subtotalItem(item: CarritoVentaItem): number {
    return this.redondearImporte(item.cantidad * item.precio_unitario);
  }

  descuentoItem(item: CarritoVentaItem): number {
    return Math.min(this.toNumber(item.descuento), this.subtotalItem(item));
  }

  totalItem(item: CarritoVentaItem): number {
    return this.redondearImporte(Math.max(this.subtotalItem(item) - this.descuentoItem(item), 0));
  }

  nombreCompletoCliente(cliente: Cliente | null | undefined): string {
    if (!cliente) {
      return '';
    }

    return [cliente.nombres, cliente.apellido_paterno, cliente.apellido_materno]
      .filter(Boolean)
      .join(' ');
  }

  private validarCajaActiva(): void {
    this.cargandoCaja.set(true);
    this.error.set('');

    this.aperturasCajaService.obtenerMiActiva().subscribe({
      next: (apertura) => {
        this.aperturaActiva.set(apertura);
        this.cargarCaja(apertura.caja_id);
        this.cargandoCaja.set(false);
        this.seleccionarPublicoGeneral();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al validar apertura activa', err);
        this.aperturaActiva.set(null);
        this.error.set(
          err.status === 404
            ? 'Debe abrir caja antes de capturar ventas.'
            : this.obtenerMensajeError(err, 'No se pudo validar la caja activa.')
        );
        this.cargandoCaja.set(false);
      }
    });
  }

  private cargarCaja(cajaId: number): void {
    this.cajasService.obtener(cajaId).subscribe({
      next: (caja) => this.caja.set(caja),
      error: (err: HttpErrorResponse) => {
        console.error('Error al obtener caja de la apertura', err);
        this.caja.set(null);
      }
    });
  }

  private configurarBusquedaClientes(): void {
    this.datosForm.controls.cliente_busqueda.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((valor) => {
        const termino = (valor ?? '').trim();

        if (!termino || termino.length < 2) {
          this.resultadosClientes.set([]);
          return;
        }

        if (
          this.clienteSeleccionado() &&
          termino === this.nombreCompletoCliente(this.clienteSeleccionado())
        ) {
          return;
        }

        this.buscandoClientes.set(true);
        this.errorClientes.set('');

        this.clientesService.buscar(termino).subscribe({
          next: (clientes) => {
            this.resultadosClientes.set(clientes ?? []);
            this.buscandoClientes.set(false);
          },
          error: (err: HttpErrorResponse) => {
            console.error('Error al buscar clientes', err);
            this.resultadosClientes.set([]);
            this.errorClientes.set(this.obtenerMensajeError(err, 'No se pudieron buscar clientes.'));
            this.buscandoClientes.set(false);
          }
        });
      });
  }

  private configurarTipoPago(): void {
    this.datosForm.controls.tipo_pago.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((tipoPago) => {
        this.tipoPagoActual.set(tipoPago ?? 'EFECTIVO');
        this.error.set('');

        if (tipoPago !== 'CREDITO') {
          this.creditoDisponible.set(null);
          return;
        }

        const cliente = this.clienteSeleccionado();

        if (!cliente) {
          this.error.set('Debe seleccionar un cliente para vender a credito.');
          return;
        }

        this.consultarCreditoDisponible(cliente.id);
      });
  }

  private configurarEfectivoRecibido(): void {
    this.datosForm.controls.efectivo_recibido.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((valor) => {
        const efectivo = this.toNumber(valor);

        if (efectivo < 0) {
          this.datosForm.controls.efectivo_recibido.setValue(0, { emitEvent: false });
          this.efectivoRecibido.set(0);
          return;
        }

        this.efectivoRecibido.set(efectivo);
      });
  }

  private consultarCreditoDisponible(clienteId: number): void {
    this.consultandoCredito.set(true);
    this.creditoDisponible.set(null);

    this.cuentasCreditoService.consultarDisponibleParaVenta(clienteId).subscribe({
      next: (credito) => {
        this.creditoDisponible.set(credito);
        this.consultandoCredito.set(false);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al consultar credito disponible', err);
        this.creditoDisponible.set(null);
        this.error.set(this.obtenerMensajeError(err, 'No se pudo consultar el credito del cliente.'));
        this.consultandoCredito.set(false);
      }
    });
  }

  private validarVentaCredito(): boolean {
    const credito = this.creditoDisponible();

    if (!credito || !credito.tiene_cuenta_credito || !credito.cuenta_credito_id) {
      this.error.set('El cliente no tiene cuenta de credito disponible.');
      return false;
    }

    if (!credito.venta_credito_permitida) {
      this.error.set(
        credito.motivo_no_permitida || 'La venta a credito no esta permitida para este cliente.'
      );
      return false;
    }

    if (this.total() > this.toNumber(credito.credito_disponible)) {
      this.error.set('La venta excede el credito disponible del cliente.');
      return false;
    }

    return true;
  }

  private seleccionarPublicoGeneral(): void {
    this.clientesService.buscar('Publico General').subscribe({
      next: (clientes) => {
        const publicoGeneral = (clientes ?? []).find(
          (cliente) => this.normalizarTexto(this.nombreCompletoCliente(cliente)) === 'publico general'
        );

        if (publicoGeneral) {
          this.seleccionarCliente(publicoGeneral);
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al buscar cliente Publico General', err);
      }
    });
  }

  private actualizarItem(itemId: string, itemActualizado: CarritoVentaItem): void {
    this.carrito.set(this.carrito().map((item) => (item.id === itemId ? itemActualizado : item)));
  }

  private normalizarCantidad(cantidad: number, producto: Producto): number {
    const cantidadValida = Number.isFinite(cantidad) && cantidad > 0 ? cantidad : 1;

    if (!producto.controla_inventario || producto.permite_venta_sin_stock) {
      return cantidadValida;
    }

    const stock = this.toNumber(producto.stock_actual);
    return Math.min(cantidadValida, stock || 1);
  }

  private itemIdProducto(productoId: number): string {
    return `producto-${productoId}`;
  }

  private normalizarTexto(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
  }

  private redondearCantidad(value: number): number {
    return Math.round(value * 1000) / 1000;
  }

  private redondearImporte(value: number): number {
    return Math.round(value * 100) / 100;
  }

  private toNumber(value: unknown): number {
    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? numericValue : 0;
  }

  private obtenerMensajeError(err: HttpErrorResponse, mensajeDefault: string): string {
    const backendError = err.error;

    if (typeof backendError === 'string' && backendError.trim()) {
      return backendError;
    }

    if (backendError && typeof backendError === 'object') {
      if ('detail' in backendError && typeof backendError.detail === 'string') {
        return backendError.detail;
      }

      if ('message' in backendError && typeof backendError.message === 'string') {
        return backendError.message;
      }
    }

    return mensajeDefault;
  }
}
