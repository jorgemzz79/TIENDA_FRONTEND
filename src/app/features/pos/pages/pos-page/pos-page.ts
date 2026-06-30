import { CommonModule, CurrencyPipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  finalize,
  of,
  switchMap,
  tap,
} from 'rxjs';

import { AppAlertComponent } from '../../../../core/components/app-alert/app-alert';
import { FormatoFechaPipe } from '../../../../core/pipes/formato-fecha.pipe';
import { HttpErrorMessageService } from '../../../../core/services/http-error-message.service';
import {
  AperturaCaja,
  AperturaCajaDetalle,
} from '../../../aperturas-caja/models/apertura-caja.model';
import { AperturasCajaService } from '../../../aperturas-caja/services/aperturas-caja.service';
import { Caja } from '../../../cajas/models/caja.model';
import { CajasService } from '../../../cajas/services/cajas.service';
import { Cliente } from '../../../clientes/models/cliente.model';
import { ClientesService } from '../../../clientes/services/clientes';
import { CuentaCreditoDisponibleVenta } from '../../../cuentas-credito/models/cuenta-credito.model';
import { CuentasCreditoService } from '../../../cuentas-credito/services/cuentas-credito';
import { Producto } from '../../../productos/models/producto.model';
import { ProductosService } from '../../../productos/services/productos.service';
import { VentaCreate } from '../../../ventas/models/venta.model';
import { VentasService } from '../../../ventas/services/ventas.service';
import { PosCarritoItem, PosTipoPago, PosVentaPreparada } from '../../models/pos.model';

@Component({
  selector: 'app-pos-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    CurrencyPipe,
    DecimalPipe,
    AppAlertComponent,
    FormatoFechaPipe,
  ],
  templateUrl: './pos-page.html',
  styleUrl: './pos-page.scss',
})
export class PosPageComponent implements OnInit, OnDestroy {
  @ViewChild('busquedaProductoInput') private busquedaProductoInput?: ElementRef<HTMLInputElement>;

  private readonly busquedaMinima = 3;
  private readonly descripcionVentaLibreDefault = 'Producto genérico';
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly aperturasCajaService = inject(AperturasCajaService);
  private readonly cajasService = inject(CajasService);
  private readonly productosService = inject(ProductosService);
  private readonly clientesService = inject(ClientesService);
  private readonly cuentasCreditoService = inject(CuentasCreditoService);
  private readonly ventasService = inject(VentasService);
  private readonly httpErrorMessageService = inject(HttpErrorMessageService);
  private readonly busquedaProductos$ = new Subject<string>();
  private readonly busquedaClientes$ = new Subject<string>();
  private readonly alertaTimers = new Map<string, ReturnType<typeof setTimeout>>();

  readonly cargandoCaja = signal(false);
  readonly buscandoProductos = signal(false);
  readonly buscandoClientes = signal(false);
  readonly consultandoCredito = signal(false);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly exito = signal('');
  readonly errorProductos = signal('');
  readonly errorClientes = signal('');
  readonly errorVentaLibre = signal('');

  readonly aperturaActiva = signal<AperturaCaja | null>(null);
  readonly aperturaDetalle = signal<AperturaCajaDetalle | null>(null);
  readonly caja = signal<Caja | null>(null);
  readonly resultadosProductos = signal<Producto[]>([]);
  readonly resultadosClientes = signal<Cliente[]>([]);
  readonly clienteSeleccionado = signal<Cliente | null>(null);
  readonly creditoDisponible = signal<CuentaCreditoDisponibleVenta | null>(null);
  readonly carrito = signal<PosCarritoItem[]>([]);
  readonly tipoPago = signal<PosTipoPago>('EFECTIVO');
  readonly mostrandoVentaLibre = signal(false);
  readonly efectivoRecibido = signal(0);

  busquedaProducto = '';
  busquedaCliente = '';

  readonly ventaLibreForm = this.fb.group({
    descripcion: [
      this.descripcionVentaLibreDefault,
      [Validators.required, Validators.minLength(2)],
    ],
    cantidad: [1, [Validators.required, Validators.min(0.001)]],
    precio_unitario: [0, [Validators.required, Validators.min(0.01)]],
    descuento: [0, [Validators.min(0)]],
  });

  readonly pantallaBloqueada = computed(() => !this.cargandoCaja() && !this.aperturaActiva());

  readonly nombreCajaActiva = computed(() => {
    const apertura = this.aperturaActiva();
    const detalle = this.aperturaDetalle();
    const caja = this.caja();

    return caja?.nombre || detalle?.caja_nombre || (apertura ? `CAJA ${apertura.caja_id}` : '');
  });

  readonly usuarioApertura = computed(() => {
    const detalle = this.aperturaDetalle();
    const apertura = this.aperturaActiva();

    return (
      detalle?.usuario_apertura_nombre ||
      (apertura ? `Usuario #${apertura.usuario_apertura_id}` : '-')
    );
  });

  readonly subtotal = computed(() =>
    this.carrito().reduce((total, item) => total + item.cantidad * item.precio_unitario, 0),
  );

  readonly descuentoAplicado = computed(() =>
    this.carrito().reduce((total, item) => total + this.descuentoItem(item), 0),
  );

  readonly total = computed(() =>
    this.redondearImporte(this.carrito().reduce((total, item) => total + this.totalItem(item), 0)),
  );

  readonly cambio = computed(() => {
    if (this.tipoPago() !== 'EFECTIVO') {
      return 0;
    }

    return Math.max(this.efectivoRecibido() - this.total(), 0);
  });

  readonly faltante = computed(() => {
    if (this.tipoPago() !== 'EFECTIVO') {
      return 0;
    }

    return Math.max(this.total() - this.efectivoRecibido(), 0);
  });

  readonly ventaCreditoBloqueada = computed(() => {
    if (this.tipoPago() !== 'CREDITO') {
      return false;
    }

    const credito = this.creditoDisponible();
    return !credito || !credito.tiene_cuenta_credito || !credito.venta_credito_permitida;
  });

  readonly ventaPreparada = computed<PosVentaPreparada | null>(() => {
    const apertura = this.aperturaActiva();

    if (!apertura) {
      return null;
    }

    return {
      apertura_caja_id: apertura.id,
      cliente_compra_id: this.clienteSeleccionado()?.id ?? null,
      cuenta_credito_id:
        this.tipoPago() === 'CREDITO'
          ? (this.creditoDisponible()?.cuenta_credito_id ?? null)
          : null,
      tipo_pago: this.tipoPago(),
      subtotal: this.redondearImporte(this.subtotal()),
      descuento: this.redondearImporte(this.descuentoAplicado()),
      total: this.redondearImporte(this.total()),
      detalles: this.carrito().map((item) => ({
        producto_id: item.producto?.id ?? null,
        descripcion: item.descripcion,
        cantidad: this.redondearCantidad(item.cantidad),
        precio_unitario: this.redondearImporte(item.precio_unitario),
        descuento: this.redondearImporte(this.descuentoItem(item)),
      })),
      observaciones: '',
      notas: '',
    };
  });

  ngOnInit(): void {
    this.validarCajaActiva();
    this.configurarBusquedaProductos();
    this.configurarBusquedaClientes();
  }

  ngOnDestroy(): void {
    this.alertaTimers.forEach((timer) => clearTimeout(timer));
  }

  validarCajaActiva(): void {
    this.cargandoCaja.set(true);
    this.error.set('');

    this.aperturasCajaService.obtenerMiActiva().subscribe({
      next: (apertura) => {
        this.aperturaActiva.set(apertura);
        this.cargandoCaja.set(false);
        this.cargarDatosCaja(apertura);
        this.seleccionarPublicoGeneral();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al validar apertura activa para POS', err);
        this.aperturaActiva.set(null);
        this.mostrarError(this.obtenerMensajeCaja(err), true);
        this.cargandoCaja.set(false);
      },
    });
  }

  buscarProductos(): void {
    const query = this.busquedaProducto.trim();
    this.ejecutarBusquedaProductos(query, true);
  }

  agregarProductoDesdeBusqueda(event: Event): void {
    event.preventDefault();

    const query = this.busquedaProducto.trim();

    if (query.length < this.busquedaMinima) {
      this.resultadosProductos.set([]);
      this.buscandoProductos.set(false);
      this.mostrarAlertaTemporal(
        'errorProductos',
        'La busqueda debe tener al menos 3 caracteres.',
      );
      return;
    }

    this.buscandoProductos.set(true);
    this.errorProductos.set('');

    this.productosService.buscar(query).subscribe({
      next: (productos) => {
        this.procesarProductosParaEnter(query, productos ?? []);
        this.buscandoProductos.set(false);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al buscar productos para POS', err);
        this.resultadosProductos.set([]);
        this.mostrarAlertaTemporal(
          'errorProductos',
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudieron buscar productos.'),
        );
        this.buscandoProductos.set(false);
      },
    });
  }

  buscarProductosMientrasEscribe(): void {
    this.busquedaProductos$.next(this.busquedaProducto);
  }

  limpiarBusquedaProductos(): void {
    this.busquedaProducto = '';
    this.busquedaProductos$.next('');
    this.resultadosProductos.set([]);
    this.errorProductos.set('');
  }

  enfocarBusquedaProductos(): void {
    setTimeout(() => this.busquedaProductoInput?.nativeElement.focus());
  }

  seleccionarTexto(event: FocusEvent): void {
    const input = event.target as HTMLInputElement;
    setTimeout(() => input.select());
  }

  private ejecutarBusquedaProductos(query: string, mostrarValidacion: boolean): void {
    if (query.length < this.busquedaMinima) {
      this.resultadosProductos.set([]);
      this.buscandoProductos.set(false);

      if (mostrarValidacion && query.length > 0) {
        this.mostrarAlertaTemporal(
          'errorProductos',
          'La busqueda debe tener al menos 3 caracteres.',
        );
      } else {
        this.errorProductos.set('');
      }

      return;
    }

    this.buscandoProductos.set(true);
    this.errorProductos.set('');

    this.productosService.buscar(query).subscribe({
      next: (productos) => {
        this.resultadosProductos.set(productos ?? []);
        this.buscandoProductos.set(false);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al buscar productos para POS', err);
        this.resultadosProductos.set([]);
        this.mostrarAlertaTemporal(
          'errorProductos',
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudieron buscar productos.'),
        );
        this.buscandoProductos.set(false);
      },
    });
  }

  buscarClientes(): void {
    const query = this.busquedaCliente.trim();
    this.ejecutarBusquedaClientes(query, true);
  }

  buscarClientesMientrasEscribe(): void {
    this.busquedaClientes$.next(this.busquedaCliente);
  }

  seleccionarCliente(cliente: Cliente): void {
    this.clienteSeleccionado.set(cliente);
    this.busquedaCliente = this.nombreCompletoCliente(cliente);
    this.resultadosClientes.set([]);
    this.errorClientes.set('');
    this.creditoDisponible.set(null);

    if (this.tipoPago() === 'CREDITO') {
      this.consultarCreditoDisponible(cliente.id);
    }
  }

  limpiarCliente(): void {
    this.clienteSeleccionado.set(null);
    this.busquedaCliente = '';
    this.resultadosClientes.set([]);
    this.errorClientes.set('');
    this.creditoDisponible.set(null);
  }

  cambiarTipoPago(tipoPago: PosTipoPago): void {
    this.tipoPago.set(tipoPago);
    this.error.set('');
    this.exito.set('');

    if (tipoPago === 'EFECTIVO') {
      this.creditoDisponible.set(null);
      return;
    }

    const cliente = this.clienteSeleccionado();
    if (!cliente) {
      this.mostrarError('Debe seleccionar un cliente para consultar credito.');
      return;
    }

    this.consultarCreditoDisponible(cliente.id);
  }

  agregarProducto(producto: Producto): void {
    if (!this.productoDisponible(producto)) {
      this.mostrarAlertaTemporal(
        'errorProductos',
        'El producto no tiene stock disponible para venta.',
      );
      return;
    }

    const itemId = this.itemIdProducto(producto.id);
    const items = this.carrito();
    const existente = items.find((item) => item.id === itemId);

    if (existente) {
      const nuevaCantidad = this.normalizarCantidad(existente.cantidad + 1, producto);
      this.actualizarItem(itemId, { ...existente, cantidad: nuevaCantidad });
      this.limpiarBusquedaProductos();
      this.enfocarBusquedaProductos();
      return;
    }

    this.carrito.set([
      ...items,
      {
        id: itemId,
        tipo: 'PRODUCTO',
        producto,
        descripcion: producto.nombre,
        cantidad: 1,
        precio_unitario: this.toNumber(producto.precio_venta),
        descuento: 0,
      },
    ]);
    this.errorProductos.set('');
    this.exito.set('');
    this.limpiarBusquedaProductos();
    this.enfocarBusquedaProductos();
  }

  mostrarVentaLibre(): void {
    this.mostrandoVentaLibre.set(true);
    this.errorVentaLibre.set('');
  }

  cancelarVentaLibre(): void {
    this.mostrandoVentaLibre.set(false);
    this.errorVentaLibre.set('');
    this.restablecerVentaLibreForm();
  }

  agregarVentaLibre(): void {
    if (this.ventaLibreForm.invalid) {
      this.ventaLibreForm.markAllAsTouched();
      return;
    }

    const raw = this.ventaLibreForm.getRawValue();
    const cantidad = this.toNumber(raw.cantidad);
    const precioUnitario = this.toNumber(raw.precio_unitario);
    const descuento = this.toNumber(raw.descuento);
    const subtotal = cantidad * precioUnitario;

    if (descuento > subtotal) {
      this.mostrarAlertaTemporal(
        'errorVentaLibre',
        'El descuento no puede ser mayor al subtotal de la partida.',
      );
      return;
    }

    this.carrito.set([
      ...this.carrito(),
      {
        id: `libre-${Date.now()}`,
        tipo: 'LIBRE',
        producto: null,
        descripcion: raw.descripcion?.trim() ?? '',
        cantidad,
        precio_unitario: precioUnitario,
        descuento,
      },
    ]);

    this.cancelarVentaLibre();
    this.exito.set('');
  }

  cambiarCantidad(itemId: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    const item = this.carrito().find((carritoItem) => carritoItem.id === itemId);

    if (!item) {
      return;
    }

    const cantidad = item.producto
      ? this.normalizarCantidad(Number(input.value), item.producto)
      : this.normalizarCantidadLibre(Number(input.value));

    this.actualizarItem(itemId, { ...item, cantidad });
  }

  ajustarCantidad(itemId: string, delta: number): void {
    const item = this.carrito().find((carritoItem) => carritoItem.id === itemId);

    if (!item) {
      return;
    }

    const cantidadBase = this.toNumber(item.cantidad);
    const cantidadSolicitada = Math.max(cantidadBase + delta, 1);
    const cantidad = item.producto
      ? this.normalizarCantidad(cantidadSolicitada, item.producto)
      : this.normalizarCantidadLibre(cantidadSolicitada);

    this.actualizarItem(itemId, { ...item, cantidad });
  }

  eliminarItem(itemId: string): void {
    this.carrito.set(this.carrito().filter((item) => item.id !== itemId));
  }

  cambiarEfectivoRecibido(event: Event): void {
    const input = event.target as HTMLInputElement;
    const efectivo = Math.max(this.toNumber(input.value), 0);
    this.efectivoRecibido.set(efectivo);

    if (efectivo !== this.toNumber(input.value)) {
      input.value = String(efectivo);
    }
  }

  cobrar(): void {
    const ventaPreparada = this.ventaPreparada();

    if (!ventaPreparada) {
      this.mostrarError('Debe existir una apertura de caja activa.', true);
      return;
    }

    if (!ventaPreparada.cliente_compra_id) {
      this.mostrarError('Debe seleccionar un cliente.');
      return;
    }

    if (!ventaPreparada.detalles.length) {
      this.mostrarError('Debe agregar al menos una partida al carrito.');
      return;
    }

    if (ventaPreparada.total <= 0) {
      this.mostrarError('El total de la venta debe ser mayor a cero.');
      return;
    }

    if (this.tipoPago() === 'EFECTIVO' && this.faltante() > 0) {
      this.mostrarError('El efectivo recibido no cubre el total de la venta.');
      return;
    }

    if (this.tipoPago() === 'CREDITO') {
      const credito = this.creditoDisponible();

      if (!credito || !credito.tiene_cuenta_credito || !credito.cuenta_credito_id) {
        this.mostrarError('El cliente no tiene cuenta de credito disponible.');
        return;
      }

      if (!credito.venta_credito_permitida) {
        this.mostrarError(
          credito.motivo_no_permitida || 'La venta a credito no esta permitida para este cliente.',
        );
        return;
      }

      if (ventaPreparada.total > this.toNumber(credito.credito_disponible)) {
        this.mostrarError('La venta excede el credito disponible del cliente.');
        return;
      }
    }

    const payload: VentaCreate = {
      cliente_compra_id: ventaPreparada.cliente_compra_id,
      cuenta_credito_id: ventaPreparada.cuenta_credito_id,
      tipo_pago: ventaPreparada.tipo_pago,
      total: ventaPreparada.total,
      detalles: ventaPreparada.detalles,
      observaciones: ventaPreparada.observaciones,
      notas: ventaPreparada.notas,
    };

    this.guardando.set(true);
    this.error.set('');
    this.exito.set('');

    this.ventasService.crear(payload).subscribe({
      next: (venta) => {
        this.guardando.set(false);
        this.mostrarAlertaTemporal(
          'exito',
          `Venta registrada correctamente. Folio: ${venta.folio}`,
        );
        this.limpiarDespuesDeVenta();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al registrar venta desde POS', err);
        this.mostrarError(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudo registrar la venta.'),
        );
        this.guardando.set(false);
      },
    });
  }

  nombreCompletoCliente(cliente: Cliente | null): string {
    if (!cliente) {
      return '';
    }

    return [cliente.nombres, cliente.apellido_paterno, cliente.apellido_materno]
      .filter(Boolean)
      .join(' ');
  }

  productoDisponible(producto: Producto): boolean {
    return producto.permite_venta_sin_stock || this.toNumber(producto.stock_actual) > 0;
  }

  subtotalItem(item: PosCarritoItem): number {
    return this.redondearImporte(item.cantidad * item.precio_unitario);
  }

  descuentoItem(item: PosCarritoItem): number {
    return Math.min(this.toNumber(item.descuento), this.subtotalItem(item));
  }

  totalItem(item: PosCarritoItem): number {
    return this.redondearImporte(Math.max(this.subtotalItem(item) - this.descuentoItem(item), 0));
  }

  private seleccionarPublicoGeneral(): void {
    this.clientesService.buscar('00000000').subscribe({
      next: (clientes) => {
        const publicoGeneral = this.encontrarClientePublicoGeneral(clientes ?? []);

        if (publicoGeneral) {
          this.seleccionarCliente(publicoGeneral);
          return;
        }

        this.seleccionarPublicoGeneralPorNombre();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al buscar cliente Publico General para POS', err);
        this.seleccionarPublicoGeneralPorNombre();
      },
    });
  }

  private procesarProductosParaEnter(query: string, productos: Producto[]): void {
    const productoExacto = this.encontrarProductoPorCodigoExacto(query, productos);

    if (productoExacto) {
      this.agregarProducto(productoExacto);
      return;
    }

    if (productos.length === 1) {
      this.agregarProducto(productos[0]);
      return;
    }

    this.resultadosProductos.set(productos);
  }

  private encontrarProductoPorCodigoExacto(query: string, productos: Producto[]): Producto | null {
    const codigoBuscado = this.normalizarCodigoProducto(query);

    return (
      productos.find(
        (producto) => this.normalizarCodigoProducto(producto.codigo_barras) === codigoBuscado,
      ) ??
      productos.find((producto) => this.normalizarCodigoProducto(producto.codigo) === codigoBuscado) ??
      null
    );
  }

  private seleccionarPublicoGeneralPorNombre(): void {
    this.clientesService.buscar('VENTAS AL PUBLICO EN GENERAL').subscribe({
      next: (clientes) => {
        const publicoGeneral = this.encontrarClientePublicoGeneral(clientes ?? []);

        if (publicoGeneral) {
          this.seleccionarCliente(publicoGeneral);
          return;
        }

        this.seleccionarPublicoGeneralAnterior();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al buscar cliente Publico General para POS', err);
        this.seleccionarPublicoGeneralAnterior();
      },
    });
  }

  private seleccionarPublicoGeneralAnterior(): void {
    this.clientesService.buscar('Publico General').subscribe({
      next: (clientes) => {
        const publicoGeneral = this.encontrarClientePublicoGeneral(clientes ?? []);

        if (publicoGeneral) {
          this.seleccionarCliente(publicoGeneral);
        }
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al buscar cliente Publico General para POS', err);
      },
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
        console.error('Error al consultar credito disponible para POS', err);
        this.creditoDisponible.set(null);
        this.mostrarError(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudo consultar el credito.'),
        );
        this.consultandoCredito.set(false);
      },
    });
  }

  private limpiarDespuesDeVenta(): void {
    this.carrito.set([]);
    this.limpiarBusquedaProductos();
    this.limpiarCliente();
    this.resultadosClientes.set([]);
    this.errorClientes.set('');
    this.errorProductos.set('');
    this.errorVentaLibre.set('');
    this.tipoPago.set('EFECTIVO');
    this.creditoDisponible.set(null);
    this.efectivoRecibido.set(0);
    this.cancelarVentaLibre();
    this.seleccionarPublicoGeneral();
    this.enfocarBusquedaProductos();
  }

  private actualizarItem(itemId: string, itemActualizado: PosCarritoItem): void {
    this.carrito.set(this.carrito().map((item) => (item.id === itemId ? itemActualizado : item)));
    this.errorProductos.set('');
  }

  private normalizarCantidad(cantidad: number, producto: Producto): number {
    const cantidadValida = this.normalizarCantidadLibre(cantidad);

    if (producto.permite_venta_sin_stock) {
      return cantidadValida;
    }

    const stock = this.toNumber(producto.stock_actual);
    return Math.max(Math.min(cantidadValida, stock || 1), 1);
  }

  private normalizarCantidadLibre(cantidad: number): number {
    return Number.isFinite(cantidad) && cantidad >= 1 ? cantidad : 1;
  }

  private obtenerMensajeCaja(err: HttpErrorResponse): string {
    if (err.status === 404) {
      return 'Debe abrir caja antes de capturar ventas en el POS.';
    }

    return this.httpErrorMessageService.obtenerMensaje(err, 'No se pudo validar la caja activa.');
  }

  private cargarDatosCaja(apertura: AperturaCaja): void {
    this.aperturaDetalle.set(null);
    this.caja.set(null);

    this.aperturasCajaService.obtenerDetalle(apertura.id).subscribe({
      next: (detalle) => this.aperturaDetalle.set(detalle),
      error: (err: HttpErrorResponse) => {
        console.error('Error al obtener detalle de apertura para POS', err);
      },
    });

    this.cajasService.obtener(apertura.caja_id).subscribe({
      next: (caja) => this.caja.set(caja),
      error: (err: HttpErrorResponse) => {
        console.error('Error al obtener caja para POS', err);
      },
    });
  }

  private configurarBusquedaProductos(): void {
    this.busquedaProductos$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        tap((query) => {
          if (query.trim().length < this.busquedaMinima) {
            this.resultadosProductos.set([]);
            this.errorProductos.set('');
          }
        }),
        switchMap((query) => {
          const termino = query.trim();

          if (termino.length < this.busquedaMinima) {
            this.buscandoProductos.set(false);
            return of(null);
          }

          this.buscandoProductos.set(true);
          this.errorProductos.set('');

          return this.productosService.buscar(termino).pipe(
            catchError((err: HttpErrorResponse) => {
              console.error('Error al buscar productos para POS', err);
              this.resultadosProductos.set([]);
              this.mostrarAlertaTemporal(
                'errorProductos',
                this.httpErrorMessageService.obtenerMensaje(
                  err,
                  'No se pudieron buscar productos.',
                ),
              );
              return of(null);
            }),
            finalize(() => this.buscandoProductos.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((productos) => {
        if (productos && this.busquedaProducto.trim().length >= this.busquedaMinima) {
          this.resultadosProductos.set(productos);
        }
      });
  }

  private configurarBusquedaClientes(): void {
    this.busquedaClientes$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        tap((query) => {
          if (query.trim().length < this.busquedaMinima) {
            this.resultadosClientes.set([]);
            this.errorClientes.set('');
          }
        }),
        switchMap((query) => {
          const termino = query.trim();

          if (termino.length < this.busquedaMinima) {
            this.buscandoClientes.set(false);
            return of(null);
          }

          this.buscandoClientes.set(true);
          this.errorClientes.set('');

          return this.clientesService.buscar(termino).pipe(
            catchError((err: HttpErrorResponse) => {
              console.error('Error al buscar clientes para POS', err);
              this.resultadosClientes.set([]);
              this.mostrarAlertaTemporal(
                'errorClientes',
                this.httpErrorMessageService.obtenerMensaje(err, 'No se pudieron buscar clientes.'),
              );
              return of(null);
            }),
            finalize(() => this.buscandoClientes.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((clientes) => {
        if (clientes) {
          this.resultadosClientes.set(clientes);
        }
      });
  }

  private ejecutarBusquedaClientes(query: string, mostrarValidacion: boolean): void {
    if (query.length < this.busquedaMinima) {
      this.resultadosClientes.set([]);
      this.buscandoClientes.set(false);

      if (mostrarValidacion && query.length > 0) {
        this.mostrarAlertaTemporal(
          'errorClientes',
          'La busqueda debe tener al menos 3 caracteres.',
        );
      } else {
        this.errorClientes.set('');
      }

      return;
    }

    this.buscandoClientes.set(true);
    this.errorClientes.set('');

    this.clientesService.buscar(query).subscribe({
      next: (clientes) => {
        this.resultadosClientes.set(clientes ?? []);
        this.buscandoClientes.set(false);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al buscar clientes para POS', err);
        this.resultadosClientes.set([]);
        this.mostrarAlertaTemporal(
          'errorClientes',
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudieron buscar clientes.'),
        );
        this.buscandoClientes.set(false);
      },
    });
  }

  private restablecerVentaLibreForm(): void {
    this.ventaLibreForm.reset({
      descripcion: this.descripcionVentaLibreDefault,
      cantidad: 1,
      precio_unitario: 0,
      descuento: 0,
    });
  }

  private encontrarClientePublicoGeneral(clientes: Cliente[]): Cliente | null {
    return (
      clientes.find(
        (cliente) =>
          cliente.telefono === '00000000' &&
          this.normalizarTexto(this.nombreCompletoCliente(cliente)) ===
            'ventas al publico en general',
      ) ??
      clientes.find(
        (cliente) =>
          this.normalizarTexto(this.nombreCompletoCliente(cliente)) ===
          'ventas al publico en general',
      ) ??
      clientes.find(
        (cliente) =>
          this.normalizarTexto(this.nombreCompletoCliente(cliente)) === 'publico general',
      ) ??
      null
    );
  }

  private mostrarError(mensaje: string, critico = false): void {
    this.error.set(mensaje);

    if (!critico) {
      this.ocultarAlertaDespues('error');
    }
  }

  private mostrarAlertaTemporal(
    tipo: 'exito' | 'errorProductos' | 'errorClientes' | 'errorVentaLibre',
    mensaje: string,
  ): void {
    if (tipo === 'exito') {
      this.exito.set(mensaje);
    }

    if (tipo === 'errorProductos') {
      this.errorProductos.set(mensaje);
    }

    if (tipo === 'errorClientes') {
      this.errorClientes.set(mensaje);
    }

    if (tipo === 'errorVentaLibre') {
      this.errorVentaLibre.set(mensaje);
    }

    this.ocultarAlertaDespues(tipo);
  }

  private ocultarAlertaDespues(
    tipo: 'exito' | 'error' | 'errorProductos' | 'errorClientes' | 'errorVentaLibre',
  ): void {
    const timerExistente = this.alertaTimers.get(tipo);

    if (timerExistente) {
      clearTimeout(timerExistente);
    }

    const timer = setTimeout(() => {
      if (tipo === 'exito') {
        this.exito.set('');
      }

      if (tipo === 'error') {
        this.error.set('');
      }

      if (tipo === 'errorProductos') {
        this.errorProductos.set('');
      }

      if (tipo === 'errorClientes') {
        this.errorClientes.set('');
      }

      if (tipo === 'errorVentaLibre') {
        this.errorVentaLibre.set('');
      }

      this.alertaTimers.delete(tipo);
    }, 4500);

    this.alertaTimers.set(tipo, timer);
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

  private normalizarCodigoProducto(value: string | null): string {
    return (value ?? '').trim().toLowerCase();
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
}
