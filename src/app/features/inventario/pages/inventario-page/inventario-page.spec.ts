import { FormBuilder } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { HttpErrorMessageService } from '../../../../core/services/http-error-message.service';
import { Producto } from '../../../productos/models/producto.model';
import { ProductosService } from '../../../productos/services/productos.service';
import { ExistenciaProducto } from '../../models/inventario.model';
import { InventarioService } from '../../services/inventario.service';
import { InventarioPageComponent } from './inventario-page';

describe('InventarioPageComponent cantidades por unidad', () => {
  let component: InventarioPageComponent;
  let inventarioService: {
    obtenerExistencia: ReturnType<typeof vi.fn>;
    listarMovimientos: ReturnType<typeof vi.fn>;
    registrarEntrada: ReturnType<typeof vi.fn>;
    registrarAjuste: ReturnType<typeof vi.fn>;
  };

  const producto: Producto = {
    id: 21,
    codigo: '7501013103274',
    codigo_barras: '7501013103274',
    nombre: 'JUGO JUMEX LATA DURAZNO 335ML',
    descripcion: null,
    categoria_id: 10,
    marca_id: null,
    unidad_medida_id: 1,
    precio_venta: 24,
    costo_actual: 20,
    stock_actual: 0,
    stock_minimo: 0,
    controla_inventario: true,
    permite_venta_sin_stock: false,
    estatus: 'ACTIVO',
    created_at: '',
    updated_at: '',
  };

  const pieza: ExistenciaProducto = {
    producto_id: 21,
    codigo: '7501013103274',
    nombre: producto.nombre,
    controla_inventario: true,
    permite_venta_sin_stock: false,
    stock_actual: 0,
    stock_minimo: 0,
    unidad_medida_id: 1,
    unidad_nombre: 'Pieza',
    unidad_clave: 'PZA',
    permite_decimal: false,
  };

  const decimal: ExistenciaProducto = {
    ...pieza,
    unidad_medida_id: 2,
    unidad_nombre: 'Kilogramo',
    unidad_clave: 'KG',
    permite_decimal: true,
  };

  beforeEach(() => {
    inventarioService = {
      obtenerExistencia: vi.fn().mockReturnValue(of(pieza)),
      listarMovimientos: vi.fn().mockReturnValue(of([])),
      registrarEntrada: vi.fn(),
      registrarAjuste: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        FormBuilder,
        HttpErrorMessageService,
        { provide: ProductosService, useValue: { buscar: vi.fn() } },
        { provide: InventarioService, useValue: inventarioService },
      ],
    });
    component = TestBed.runInInjectionContext(() => new InventarioPageComponent());
  });

  function seleccionar(existencia: ExistenciaProducto): void {
    inventarioService.obtenerExistencia.mockReturnValueOnce(of(existencia));
    component.seleccionarProducto({
      ...producto,
      unidad_medida_id: existencia.unidad_medida_id,
    });
  }

  it('Pieza usa min y step 1 y rechaza fracciones', () => {
    seleccionar(pieza);

    expect(component.cantidadMinima()).toBe(1);
    expect(component.cantidadPaso()).toBe(1);
    component.ajusteForm.controls.cantidad.setValue(0.5);
    expect(component.ajusteForm.controls.cantidad.invalid).toBe(true);
    component.ajusteForm.controls.cantidad.setValue(1);
    expect(component.ajusteForm.controls.cantidad.valid).toBe(true);
    expect(component.mensajeCantidadInvalida())
      .toBe('La unidad Pieza sólo permite cantidades enteras.');
  });

  it('unidad decimal usa min y step 0.001 y acepta 0.5', () => {
    seleccionar(decimal);

    expect(component.cantidadMinima()).toBe(0.001);
    expect(component.cantidadPaso()).toBe(0.001);
    component.ajusteForm.controls.cantidad.setValue(0.5);
    expect(component.ajusteForm.controls.cantidad.valid).toBe(true);
    component.ajusteForm.controls.cantidad.setValue(1.0001);
    expect(component.ajusteForm.controls.cantidad.invalid).toBe(true);
  });

  it('actualiza validators al cambiar Pieza a decimal', () => {
    seleccionar(pieza);
    component.ajusteForm.controls.cantidad.setValue(0.5);
    expect(component.ajusteForm.controls.cantidad.invalid).toBe(true);

    seleccionar(decimal);
    component.ajusteForm.controls.cantidad.setValue(0.5);
    expect(component.ajusteForm.controls.cantidad.valid).toBe(true);
    expect(component.cantidadPaso()).toBe(0.001);
  });

  it('actualiza validators al cambiar decimal a Pieza y limpia cantidad', () => {
    seleccionar(decimal);
    component.ajusteForm.controls.cantidad.setValue(0.5);
    expect(component.ajusteForm.controls.cantidad.valid).toBe(true);

    seleccionar(pieza);
    expect(component.ajusteForm.controls.cantidad.value).toBe(1);
    component.ajusteForm.controls.cantidad.setValue(0.5);
    expect(component.ajusteForm.controls.cantidad.invalid).toBe(true);
    expect(component.cantidadPaso()).toBe(1);
  });

  it('no prepara ni envía POST con cantidad inválida', () => {
    seleccionar(pieza);
    component.cambiarPestana('ajuste');
    component.ajusteForm.controls.cantidad.setValue(0.5);

    component.solicitarAjuste();
    component.registrarAjuste();

    expect(component.operacionPendiente()).toBeNull();
    expect(inventarioService.registrarAjuste).not.toHaveBeenCalled();
  });
});
