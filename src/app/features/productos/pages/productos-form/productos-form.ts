import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { AppAlertComponent } from '../../../../core/components/app-alert/app-alert';
import { FORM_MAX_LENGTHS } from '../../../../core/config/form.constants';
import { HttpErrorMessageService } from '../../../../core/services/http-error-message.service';
import { Categoria } from '../../../categorias/models/categoria.model';
import { CategoriasService } from '../../../categorias/services/categorias.service';
import { Marca } from '../../../marcas/models/marca.model';
import { MarcasService } from '../../../marcas/services/marcas.service';
import { UnidadMedida } from '../../../unidades-medida/models/unidad-medida.model';
import { UnidadesMedidaService } from '../../../unidades-medida/services/unidades-medida.service';
import {
  Producto,
  ProductoCreate,
  ProductoEstatus,
  ProductoUpdate
} from '../../models/producto.model';
import { ProductosService } from '../../services/productos.service';

@Component({
  selector: 'app-productos-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, AppAlertComponent],
  templateUrl: './productos-form.html',
  styleUrl: './productos-form.scss'
})
export class ProductosFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly productosService = inject(ProductosService);
  private readonly categoriasService = inject(CategoriasService);
  private readonly marcasService = inject(MarcasService);
  private readonly unidadesMedidaService = inject(UnidadesMedidaService);
  private readonly httpErrorMessageService = inject(HttpErrorMessageService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly producto = signal<Producto | null>(null);
  readonly categorias = signal<Categoria[]>([]);
  readonly marcas = signal<Marca[]>([]);
  readonly unidades = signal<UnidadMedida[]>([]);

  readonly productoId = computed(() => {
    const id = this.route.snapshot.paramMap.get('id');
    return id ? Number(id) : null;
  });

  readonly esEdicion = computed(() => this.productoId() !== null);

  readonly categoriasActivas = computed(() =>
    this.categorias().filter(
      (categoria) =>
        categoria.estatus === 'ACTIVO' || categoria.id === this.producto()?.categoria_id
    )
  );

  readonly marcasActivas = computed(() =>
    this.marcas().filter(
      (marca) => marca.estatus === 'ACTIVA' || marca.id === this.producto()?.marca_id
    )
  );

  readonly unidadesActivas = computed(() =>
    this.unidades().filter(
      (unidad) => unidad.estatus === 'ACTIVA' || unidad.id === this.producto()?.unidad_medida_id
    )
  );

  readonly form = this.fb.group({
    codigo: ['', [Validators.required, Validators.maxLength(FORM_MAX_LENGTHS.productoCodigo)]],
    codigo_barras: ['', [Validators.maxLength(FORM_MAX_LENGTHS.productoCodigoBarras)]],
    nombre: ['', [Validators.required, Validators.maxLength(FORM_MAX_LENGTHS.productoNombre)]],
    descripcion: ['', [Validators.maxLength(FORM_MAX_LENGTHS.descripcion)]],
    categoria_id: [null as number | null, [Validators.required]],
    marca_id: [null as number | null],
    unidad_medida_id: [null as number | null, [Validators.required]],
    precio_venta: [0, [Validators.required, Validators.min(0)]],
    costo_actual: [0, [Validators.required, Validators.min(0)]],
    stock_minimo: [0, [Validators.required, Validators.min(0)]],
    controla_inventario: [true, [Validators.required]],
    permite_venta_sin_stock: [false, [Validators.required]],
    estatus: ['ACTIVO' as ProductoEstatus, [Validators.required]]
  });

  ngOnInit(): void {
    this.cargarDatosIniciales();
  }

  cargarDatosIniciales(): void {
    this.cargando.set(true);
    this.error.set('');

    const productoId = this.productoId();

    if (productoId) {
      forkJoin({
        categorias: this.categoriasService.listar(),
        marcas: this.marcasService.listar(),
        unidades: this.unidadesMedidaService.listar(),
        producto: this.productosService.obtener(productoId)
      }).subscribe({
        next: (response) => {
          this.categorias.set(response.categorias);
          this.marcas.set(response.marcas);
          this.unidades.set(response.unidades);
          this.producto.set(response.producto);
          this.form.patchValue({
            codigo: response.producto.codigo,
            codigo_barras: response.producto.codigo_barras ?? '',
            nombre: response.producto.nombre,
            descripcion: response.producto.descripcion ?? '',
            categoria_id: response.producto.categoria_id,
            marca_id: response.producto.marca_id,
            unidad_medida_id: response.producto.unidad_medida_id,
            precio_venta: Number(response.producto.precio_venta),
            costo_actual: Number(response.producto.costo_actual),
            stock_minimo: Number(response.producto.stock_minimo),
            controla_inventario: response.producto.controla_inventario,
            permite_venta_sin_stock: response.producto.permite_venta_sin_stock,
            estatus: response.producto.estatus
          });

          this.cargando.set(false);
        },
        error: (err: HttpErrorResponse) => this.manejarErrorCarga(err)
      });

      return;
    }

    forkJoin({
      categorias: this.categoriasService.listar(),
      marcas: this.marcasService.listar(),
      unidades: this.unidadesMedidaService.listar()
    }).subscribe({
      next: (response) => {
        this.categorias.set(response.categorias);
        this.marcas.set(response.marcas);
        this.unidades.set(response.unidades);
        this.cargando.set(false);
      },
      error: (err: HttpErrorResponse) => this.manejarErrorCarga(err)
    });
  }

  private manejarErrorCarga(err: HttpErrorResponse): void {
    console.error('Error al cargar datos de producto', err);
    this.error.set(
      this.httpErrorMessageService.obtenerMensaje(
        err,
        'No se pudo cargar la informacion del producto.'
      )
    );
    this.cargando.set(false);
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.error.set('');

    const payload = this.obtenerPayload();

    if (this.esEdicion()) {
      this.productosService.actualizar(this.productoId() as number, payload).subscribe({
        next: () => {
          this.guardando.set(false);
          this.router.navigate(['/productos']);
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error al actualizar producto', err);
          this.error.set(
            this.httpErrorMessageService.obtenerMensaje(err, 'No se pudo actualizar el producto.')
          );
          this.guardando.set(false);
        }
      });

      return;
    }

    this.productosService.crear(payload as ProductoCreate).subscribe({
      next: () => {
        this.guardando.set(false);
        this.router.navigate(['/productos']);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error al crear producto', err);
        this.error.set(
          this.httpErrorMessageService.obtenerMensaje(err, 'No se pudo crear el producto.')
        );
        this.guardando.set(false);
      }
    });
  }

  private obtenerPayload(): ProductoCreate | ProductoUpdate {
    const raw = this.form.getRawValue();

    return {
      codigo: raw.codigo?.trim() ?? '',
      codigo_barras: raw.codigo_barras?.trim() || null,
      nombre: raw.nombre?.trim() ?? '',
      descripcion: raw.descripcion?.trim() || null,
      categoria_id: Number(raw.categoria_id),
      marca_id: raw.marca_id ? Number(raw.marca_id) : null,
      unidad_medida_id: Number(raw.unidad_medida_id),
      precio_venta: Number(raw.precio_venta ?? 0),
      costo_actual: Number(raw.costo_actual ?? 0),
      stock_minimo: Number(raw.stock_minimo ?? 0),
      controla_inventario: Boolean(raw.controla_inventario),
      permite_venta_sin_stock: Boolean(raw.permite_venta_sin_stock),
      estatus: (raw.estatus ?? 'ACTIVO') as ProductoEstatus
    };
  }

  get codigo() {
    return this.form.controls.codigo;
  }

  get codigoBarras() {
    return this.form.controls.codigo_barras;
  }

  get nombre() {
    return this.form.controls.nombre;
  }

  get descripcion() {
    return this.form.controls.descripcion;
  }

  get categoriaId() {
    return this.form.controls.categoria_id;
  }

  get unidadMedidaId() {
    return this.form.controls.unidad_medida_id;
  }

  get precioVenta() {
    return this.form.controls.precio_venta;
  }

  get costoActual() {
    return this.form.controls.costo_actual;
  }

  get stockMinimo() {
    return this.form.controls.stock_minimo;
  }

  get estatus() {
    return this.form.controls.estatus;
  }
}
