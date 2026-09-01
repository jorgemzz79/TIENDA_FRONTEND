import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  ElementRef,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { debounceTime, distinctUntilChanged, filter, map } from 'rxjs';

import { AppAlertComponent } from '../../../../core/components/app-alert/app-alert';
import { ConfirmModalComponent } from '../../../../core/components/confirm-modal/confirm-modal';
import { FORM_MAX_LENGTHS } from '../../../../core/config/form.constants';
import { FormatoFechaPipe } from '../../../../core/pipes/formato-fecha.pipe';
import { HttpErrorMessageService } from '../../../../core/services/http-error-message.service';
import { Producto } from '../../../productos/models/producto.model';
import { ProductosService } from '../../../productos/services/productos.service';
import {
  AjusteInventarioCreate,
  EntradaManualCreate,
  ExistenciaProducto,
  MovimientoInventario,
  MovimientoInventarioResult,
  TipoAjusteInventario,
  TipoMovimientoInventario,
} from '../../models/inventario.model';
import { InventarioService } from '../../services/inventario.service';

type OperacionInventario = 'entrada' | 'ajuste';
type PestanaInventario = 'kardex' | 'entrada' | 'ajuste';
type MotivoInventario =
  'Compra' | 'Inventario inicial' | 'Devolución de cliente' | 'Corrección de inventario' | 'Otro';
type MotivoAjusteInventario =
  | 'Conteo físico'
  | 'Producto dañado'
  | 'Producto caducado'
  | 'Merma'
  | 'Robo'
  | 'Error de captura'
  | 'Corrección administrativa'
  | 'Otro';

@Component({
  selector: 'app-inventario-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    AppAlertComponent,
    ConfirmModalComponent,
    FormatoFechaPipe
  ],
  templateUrl: './inventario-page.html',
  styleUrl: './inventario-page.scss',
})
export class InventarioPageComponent {
  @ViewChild('busquedaProductoInput') private busquedaProductoInput?: ElementRef<HTMLInputElement>;

  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly productosService = inject(ProductosService);
  private readonly inventarioService = inject(InventarioService);
  private readonly httpErrorMessageService = inject(HttpErrorMessageService);
  private alertaExitoTimeout: ReturnType<typeof setTimeout> | null = null;
  private busquedaVersion = 0;

  readonly productos = signal<Producto[]>([]);
  readonly productoSeleccionado = signal<Producto | null>(null);
  readonly existencia = signal<ExistenciaProducto | null>(null);
  readonly movimientos = signal<MovimientoInventario[]>([]);
  readonly buscando = signal(false);
  readonly cargandoInventario = signal(false);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly exito = signal('');
  readonly operacionPendiente = signal<OperacionInventario | null>(null);
  readonly pestanaActiva = signal<PestanaInventario>('kardex');
  readonly motivosEntrada: MotivoInventario[] = [
    'Compra',
    'Inventario inicial',
    'Devolución de cliente',
    'Corrección de inventario',
    'Otro',
  ];
  readonly motivosAjuste: MotivoAjusteInventario[] = [
    'Conteo físico',
    'Producto dañado',
    'Producto caducado',
    'Merma',
    'Robo',
    'Error de captura',
    'Corrección administrativa',
    'Otro',
  ];

  readonly productoIdSeleccionado = computed(() => this.productoSeleccionado()?.id ?? null);
  readonly tieneProductoSeleccionado = computed(() => !!this.productoSeleccionado());

  readonly mensajeConfirmacion = computed(() => {
    const producto = this.productoSeleccionado();
    const operacion = this.operacionPendiente();

    if (!producto || !operacion) {
      return '';
    }

    const cantidad =
      operacion === 'entrada'
        ? Number(this.entradaForm.controls.cantidad.value)
        : Number(this.ajusteForm.controls.cantidad.value);

    if (operacion === 'entrada') {
      return `Registrar entrada manual de ${cantidad} unidad(es) para "${producto.nombre}"?`;
    }

    const tipoAjuste = this.ajusteForm.controls.tipo_ajuste.value ?? 'ENTRADA';
    return `Registrar ajuste ${tipoAjuste} de ${cantidad} unidad(es) para "${producto.nombre}"?`;
  });

  readonly busquedaForm = this.fb.group({
    q: ['', [Validators.required, Validators.minLength(3)]],
  });

  readonly filtroForm = this.fb.group({
    tipo_movimiento: ['' as TipoMovimientoInventario | ''],
    limite: [100, [Validators.required, Validators.min(1), Validators.max(500)]],
  });

  readonly entradaForm = this.fb.group({
    cantidad: [1, [Validators.required, Validators.min(0.001)]],
    motivo: ['Compra' as MotivoInventario, [Validators.required]],
    motivo_otro: [
      '',
      [Validators.required, Validators.maxLength(FORM_MAX_LENGTHS.inventarioConcepto)],
    ],
    observaciones: ['', [Validators.maxLength(FORM_MAX_LENGTHS.inventarioObservaciones)]],
  });

  readonly ajusteForm = this.fb.group({
    tipo_ajuste: ['ENTRADA' as TipoAjusteInventario, [Validators.required]],
    cantidad: [1, [Validators.required, Validators.min(0.001)]],
    motivo: ['Conteo físico' as MotivoAjusteInventario, [Validators.required]],
    motivo_otro: [
      '',
      [Validators.required, Validators.maxLength(FORM_MAX_LENGTHS.inventarioConcepto)],
    ],
    observaciones: ['', [Validators.maxLength(FORM_MAX_LENGTHS.inventarioObservaciones)]],
  });

  constructor() {
    this.busquedaForm.controls.q.valueChanges
      .pipe(
        map((value) => value?.trim() ?? ''),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((query) => {
        this.busquedaVersion += 1;
        if (this.productoSeleccionado()) {
          this.limpiarProductoSeleccionado();
          this.error.set('Seleccione un producto para administrar su inventario.');
          this.exito.set('');
        }
        this.productos.set([]);

        if (query.length < 3) {
          this.buscando.set(false);
          return;
        }
      });

    this.busquedaForm.controls.q.valueChanges
      .pipe(
        map((value) => value?.trim() ?? ''),
        debounceTime(350),
        distinctUntilChanged(),
        filter((query) => query.length >= 3),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((query) => this.buscarProductos(query));

    this.entradaForm.controls.motivo.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((motivo) => this.actualizarValidadorMotivoOtro('entrada', motivo));

    this.ajusteForm.controls.motivo.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((motivo) => this.actualizarValidadorMotivoOtro('ajuste', motivo));

    this.actualizarValidadorMotivoOtro('entrada', this.entradaForm.controls.motivo.value);
    this.actualizarValidadorMotivoOtro('ajuste', this.ajusteForm.controls.motivo.value);

    this.destroyRef.onDestroy(() => {
      if (this.alertaExitoTimeout) {
        clearTimeout(this.alertaExitoTimeout);
      }
    });
  }

  buscarProductos(queryManual?: string): void {
    if (this.busquedaForm.invalid) {
      this.busquedaForm.markAllAsTouched();
      return;
    }

    const query = queryManual ?? this.busquedaForm.controls.q.value?.trim() ?? '';
    const versionActual = ++this.busquedaVersion;

    this.buscando.set(true);
    this.error.set('');
    this.exito.set('');

    this.productosService.buscar(query).subscribe({
      next: (response) => {
        if (versionActual !== this.busquedaVersion) {
          return;
        }

        if (response.length === 1) {
          this.productos.set([]);
          this.seleccionarProducto(response[0]);
        } else {
          this.productos.set(response);
        }

        this.buscando.set(false);
      },
      error: (err: HttpErrorResponse) => {
        if (versionActual !== this.busquedaVersion) {
          return;
        }

        console.error('Error al buscar productos para inventario', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudieron buscar productos.'),
        );
        this.buscando.set(false);
      },
    });
  }

  seleccionarProducto(producto: Producto): void {
    this.productoSeleccionado.set(producto);
    this.productos.set([]);
    this.busquedaForm.patchValue({ q: producto.nombre }, { emitEvent: false });
    this.existencia.set(null);
    this.movimientos.set([]);
    this.pestanaActiva.set('kardex');
    this.enfocarBuscador(true);
    this.cargarInventarioProducto(producto.id);
  }

  cargarInventarioProducto(productoId = this.productoIdSeleccionado()): void {
    if (!productoId) {
      return;
    }

    this.cargandoInventario.set(true);
    this.error.set('');

    this.inventarioService.obtenerExistencia(productoId).subscribe({
      next: (response) => {
        this.existencia.set(response);
        this.actualizarValidadoresCantidad(response);
        this.cargarMovimientosProducto(productoId);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al obtener existencia de producto', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudo obtener la existencia.'),
        );
        this.cargandoInventario.set(false);
      },
    });
  }

  cargarMovimientosProducto(productoId = this.productoIdSeleccionado()): void {
    if (!productoId) {
      this.error.set('Seleccione un producto para consultar su kardex.');
      return;
    }

    if (this.filtroForm.invalid) {
      this.filtroForm.markAllAsTouched();
      return;
    }

    const raw = this.filtroForm.getRawValue();

    this.inventarioService
      .listarMovimientos(productoId, raw.tipo_movimiento ?? '', Number(raw.limite ?? 100))
      .subscribe({
        next: (response) => {
          this.movimientos.set(response);
          this.cargandoInventario.set(false);
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error al cargar movimientos de inventario', err);
          this.error.set(
            this.httpErrorMessageService.obtenerMensaje(
              err,
              'No se pudieron cargar los movimientos.',
            ),
          );
          this.cargandoInventario.set(false);
        },
      });
  }

  solicitarEntrada(): void {
    if (!this.productoIdSeleccionado()) {
      this.error.set('Seleccione un producto antes de registrar una entrada.');
      return;
    }

    if (this.entradaForm.invalid) {
      this.entradaForm.markAllAsTouched();
      return;
    }

    this.operacionPendiente.set('entrada');
  }

  solicitarAjuste(): void {
    if (!this.productoIdSeleccionado()) {
      this.error.set('Seleccione un producto antes de registrar un ajuste.');
      return;
    }

    if (this.ajusteForm.invalid) {
      this.ajusteForm.markAllAsTouched();
      return;
    }

    this.operacionPendiente.set('ajuste');
  }

  cancelarOperacion(): void {
    if (this.guardando()) {
      return;
    }

    this.operacionPendiente.set(null);
  }

  confirmarOperacion(): void {
    const operacion = this.operacionPendiente();

    if (operacion === 'entrada') {
      this.registrarEntrada();
      return;
    }

    if (operacion === 'ajuste') {
      this.registrarAjuste();
    }
  }

  registrarEntrada(): void {
    const productoId = this.productoIdSeleccionado();

    if (!productoId || this.entradaForm.invalid) {
      this.entradaForm.markAllAsTouched();
      return;
    }

    const raw = this.entradaForm.getRawValue();
    const payload: EntradaManualCreate = {
      producto_id: productoId,
      cantidad: Number(raw.cantidad),
      concepto: this.obtenerConceptoEntrada(),
      observaciones: raw.observaciones?.trim() || null,
    };

    this.guardando.set(true);
    this.error.set('');
    this.exito.set('');

    this.inventarioService.registrarEntrada(payload).subscribe({
      next: (response) => this.finalizarMovimiento(response, 'Entrada registrada correctamente.'),
      error: (err: HttpErrorResponse) => {
        console.error('Error al registrar entrada de inventario', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudo registrar la entrada.'),
        );
        this.guardando.set(false);
        this.operacionPendiente.set(null);
      },
    });
  }

  registrarAjuste(): void {
    const productoId = this.productoIdSeleccionado();

    if (!productoId || this.ajusteForm.invalid) {
      this.ajusteForm.markAllAsTouched();
      return;
    }

    const raw = this.ajusteForm.getRawValue();
    const payload: AjusteInventarioCreate = {
      producto_id: productoId,
      tipo_ajuste: (raw.tipo_ajuste ?? 'ENTRADA') as TipoAjusteInventario,
      cantidad: Number(raw.cantidad),
      concepto: this.obtenerConceptoAjuste(),
      observaciones: raw.observaciones?.trim() || null,
    };

    this.guardando.set(true);
    this.error.set('');
    this.exito.set('');

    this.inventarioService.registrarAjuste(payload).subscribe({
      next: (response) => this.finalizarMovimiento(response, 'Ajuste registrado correctamente.'),
      error: (err: HttpErrorResponse) => {
        console.error('Error al registrar ajuste de inventario', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudo registrar el ajuste.'),
        );
        this.guardando.set(false);
        this.operacionPendiente.set(null);
      },
    });
  }

  finalizarMovimiento(response: MovimientoInventarioResult, mensajeDefault: string): void {
    const operacion = this.operacionPendiente();

    this.exito.set('message' in response ? response.message : mensajeDefault);
    this.guardando.set(false);
    this.operacionPendiente.set(null);
    this.limpiarFormularioOperacion(operacion);
    this.pestanaActiva.set('kardex');
    this.programarLimpiezaExito();
    this.cargarInventarioProducto();
  }

  limpiarBusqueda(): void {
    this.busquedaForm.reset({ q: '' });
    this.productos.set([]);
    this.limpiarProductoSeleccionado();
    this.error.set('');
    this.exito.set('');
    this.enfocarBuscador();
  }

  cambiarPestana(pestana: PestanaInventario): void {
    if (!this.productoIdSeleccionado()) {
      this.error.set('Seleccione un producto para administrar su inventario.');
      return;
    }

    this.error.set('');
    this.pestanaActiva.set(pestana);
  }

  obtenerClaseTipoMovimiento(movimiento: MovimientoInventario): string {
    if (movimiento.tipo_movimiento.startsWith('CANCELACION')) {
      return 'bg-info text-dark';
    }

    if (movimiento.tipo_movimiento.startsWith('AJUSTE')) {
      return 'bg-warning text-dark';
    }

    if (movimiento.tipo_movimiento === 'ENTRADA') {
      return 'bg-success';
    }

    if (movimiento.tipo_movimiento === 'SALIDA') {
      return 'bg-danger';
    }

    return 'bg-secondary';
  }

  obtenerResponsablePrincipal(movimiento: MovimientoInventario): string {
    return movimiento.usuario_nombre?.trim() || String(movimiento.usuario_id);
  }

  obtenerResponsableRol(movimiento: MovimientoInventario): string {
    return movimiento.usuario_rol?.trim() || '';
  }

  obtenerResponsableUsername(movimiento: MovimientoInventario): string {
    return movimiento.usuario_username?.trim() || '';
  }

  obtenerOrigenMovimiento(movimiento: MovimientoInventario): string {
    return (
      movimiento.origen_movimiento?.trim() ||
      movimiento.referencia_tipo?.trim() ||
      movimiento.tipo_movimiento
    );
  }

  obtenerSignoCantidad(movimiento: MovimientoInventario): string {
    return this.esSalidaInventario(movimiento) ? '-' : '+';
  }

  obtenerCantidadAbsoluta(movimiento: MovimientoInventario): number {
    return Math.abs(Number(movimiento.cantidad));
  }

  obtenerClaseCantidad(movimiento: MovimientoInventario): string {
    return this.esSalidaInventario(movimiento) ? 'text-danger' : 'text-success';
  }

  cantidadMinima(): number {
    return this.existencia()?.permite_decimal ? 0.001 : 1;
  }

  cantidadPaso(): number {
    return this.existencia()?.permite_decimal ? 0.001 : 1;
  }

  mensajeCantidadInvalida(): string {
    const unidad = this.existencia()?.unidad_nombre ?? 'seleccionada';
    if (!this.existencia()?.permite_decimal) {
      return `La unidad ${unidad} sólo permite cantidades enteras.`;
    }
    return 'La cantidad debe ser positiva y tener máximo 3 decimales.';
  }

  private limpiarProductoSeleccionado(): void {
    this.productoSeleccionado.set(null);
    this.existencia.set(null);
    this.movimientos.set([]);
    this.operacionPendiente.set(null);
    this.pestanaActiva.set('kardex');
  }

  private actualizarValidadoresCantidad(existencia: ExistenciaProducto): void {
    const validadores = existencia.permite_decimal
      ? [Validators.required, Validators.min(0.001), this.maximoTresDecimales]
      : [Validators.required, Validators.min(1), this.enteroPositivo];

    for (const control of [
      this.entradaForm.controls.cantidad,
      this.ajusteForm.controls.cantidad,
    ]) {
      control.setValidators(validadores);
      control.setValue(1);
      control.updateValueAndValidity();
    }
  }

  private readonly enteroPositivo = (
    control: AbstractControl<number | null>,
  ): ValidationErrors | null => {
    const cantidad = Number(control.value);
    return Number.isInteger(cantidad) && cantidad > 0
      ? null
      : { cantidadEntera: true };
  };

  private readonly maximoTresDecimales = (
    control: AbstractControl<number | null>,
  ): ValidationErrors | null => {
    const cantidad = Number(control.value);
    if (!Number.isFinite(cantidad) || cantidad <= 0) {
      return { cantidadDecimal: true };
    }
    const mil = cantidad * 1000;
    return Math.abs(mil - Math.round(mil)) < Number.EPSILON * 1000
      ? null
      : { cantidadDecimal: true };
  };

  private limpiarFormularioOperacion(operacion: OperacionInventario | null): void {
    if (operacion === 'entrada') {
      this.entradaForm.reset({
        cantidad: 1,
        motivo: 'Compra',
        motivo_otro: '',
        observaciones: '',
      });
      return;
    }

    if (operacion === 'ajuste') {
      this.ajusteForm.reset({
        tipo_ajuste: 'ENTRADA',
        cantidad: 1,
        motivo: 'Conteo físico',
        motivo_otro: '',
        observaciones: '',
      });
    }
  }

  private obtenerConceptoEntrada(): string {
    const raw = this.entradaForm.getRawValue();
    return raw.motivo === 'Otro' ? raw.motivo_otro?.trim() || 'Otro' : (raw.motivo ?? 'Compra');
  }

  private obtenerConceptoAjuste(): string {
    const raw = this.ajusteForm.getRawValue();
    return raw.motivo === 'Otro'
      ? raw.motivo_otro?.trim() || 'Otro'
      : (raw.motivo ?? 'Conteo físico');
  }

  private actualizarValidadorMotivoOtro(
    operacion: OperacionInventario,
    motivo: string | null,
  ): void {
    const control =
      operacion === 'entrada'
        ? this.entradaForm.controls.motivo_otro
        : this.ajusteForm.controls.motivo_otro;

    if (motivo === 'Otro') {
      control.setValidators([
        Validators.required,
        Validators.maxLength(FORM_MAX_LENGTHS.inventarioConcepto),
      ]);
    } else {
      control.setValidators([Validators.maxLength(FORM_MAX_LENGTHS.inventarioConcepto)]);
      control.setValue('', { emitEvent: false });
    }

    control.updateValueAndValidity({ emitEvent: false });
  }

  private esSalidaInventario(movimiento: MovimientoInventario): boolean {
    return movimiento.tipo_movimiento === 'SALIDA' || movimiento.tipo_movimiento.endsWith('_SALIDA');
  }

  private programarLimpiezaExito(): void {
    if (this.alertaExitoTimeout) {
      clearTimeout(this.alertaExitoTimeout);
    }

    this.alertaExitoTimeout = setTimeout(() => {
      this.exito.set('');
      this.alertaExitoTimeout = null;
    }, 4500);
  }

  private enfocarBuscador(seleccionarTexto = false): void {
    setTimeout(() => {
      const input = this.busquedaProductoInput?.nativeElement;

      if (!input) {
        return;
      }

      input.focus();

      if (seleccionarTexto) {
        input.select();
      }
    });
  }

  get q() {
    return this.busquedaForm.controls.q;
  }

  get limite() {
    return this.filtroForm.controls.limite;
  }

  get entradaCantidad() {
    return this.entradaForm.controls.cantidad;
  }

  get entradaConcepto() {
    return this.entradaForm.controls.motivo_otro;
  }

  get entradaMotivo() {
    return this.entradaForm.controls.motivo;
  }

  get entradaObservaciones() {
    return this.entradaForm.controls.observaciones;
  }

  get ajusteCantidad() {
    return this.ajusteForm.controls.cantidad;
  }

  get ajusteConcepto() {
    return this.ajusteForm.controls.motivo_otro;
  }

  get ajusteMotivo() {
    return this.ajusteForm.controls.motivo;
  }

  get ajusteObservaciones() {
    return this.ajusteForm.controls.observaciones;
  }
}
