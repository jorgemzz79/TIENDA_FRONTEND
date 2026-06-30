import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';

export const routes: Routes = [
  {
  path: '',
  redirectTo: 'aperturas-caja',
  pathMatch: 'full'
},

  // =========================
  // AUTH
  // =========================
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/pages/login-page/login-page')
        .then(m => m.LoginPageComponent)
  },

  // =========================
  // USUARIOS
  // =========================
  {
    path: 'usuarios',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/usuarios/pages/usuarios-list/usuarios-list')
        .then(m => m.UsuariosListComponent)
  },
  {
    path: 'usuarios/nuevo',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/usuarios/pages/usuarios-form/usuarios-form')
        .then(m => m.UsuariosFormComponent)
  },
  {
    path: 'usuarios/:id/editar',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/usuarios/pages/usuarios-form/usuarios-form')
        .then(m => m.UsuariosFormComponent)
  },

  // =========================
  // CAJAS
  // =========================
  {
    path: 'cajas',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/cajas/pages/cajas-list/cajas-list')
        .then(m => m.CajasListComponent)
  },
  {
    path: 'cajas/nueva',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/cajas/pages/cajas-form/cajas-form')
        .then(m => m.CajasFormComponent)
  },
  {
    path: 'cajas/:id/editar',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/cajas/pages/cajas-form/cajas-form')
        .then(m => m.CajasFormComponent)
  },

  // =========================
  // CATEGORIAS
  // =========================
  {
    path: 'categorias',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/categorias/pages/categorias-list/categorias-list')
        .then(m => m.CategoriasListComponent)
  },
  {
    path: 'categorias/nueva',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/categorias/pages/categorias-form/categorias-form')
        .then(m => m.CategoriasFormComponent)
  },
  {
    path: 'categorias/:id/editar',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/categorias/pages/categorias-form/categorias-form')
        .then(m => m.CategoriasFormComponent)
  },

  // =========================
  // MARCAS
  // =========================
  {
    path: 'marcas',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/marcas/pages/marcas-list/marcas-list')
        .then(m => m.MarcasListComponent)
  },
  {
    path: 'marcas/nueva',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/marcas/pages/marcas-form/marcas-form')
        .then(m => m.MarcasFormComponent)
  },
  {
    path: 'marcas/:id/editar',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/marcas/pages/marcas-form/marcas-form')
        .then(m => m.MarcasFormComponent)
  },

  // =========================
  // UNIDADES DE MEDIDA
  // =========================
  {
    path: 'unidades-medida',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/unidades-medida/pages/unidades-medida-list/unidades-medida-list')
        .then(m => m.UnidadesMedidaListComponent)
  },
  {
    path: 'unidades-medida/nueva',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/unidades-medida/pages/unidades-medida-form/unidades-medida-form')
        .then(m => m.UnidadesMedidaFormComponent)
  },
  {
    path: 'unidades-medida/:id/editar',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/unidades-medida/pages/unidades-medida-form/unidades-medida-form')
        .then(m => m.UnidadesMedidaFormComponent)
  },

  // =========================
  // PRODUCTOS
  // =========================
  {
    path: 'productos',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/productos/pages/productos-list/productos-list')
        .then(m => m.ProductosListComponent)
  },
  {
    path: 'productos/nuevo',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/productos/pages/productos-form/productos-form')
        .then(m => m.ProductosFormComponent)
  },
  {
    path: 'productos/:id/editar',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/productos/pages/productos-form/productos-form')
        .then(m => m.ProductosFormComponent)
  },

  // =========================
  // INVENTARIO
  // =========================
  {
    path: 'inventario',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/inventario/pages/inventario-page/inventario-page')
        .then(m => m.InventarioPageComponent)
  },

  // =========================
  // APERTURAS DE CAJA
  // =========================
  {
    path: 'aperturas-caja',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/aperturas-caja/pages/apertura-caja-page/apertura-caja-page')
        .then(m => m.AperturaCajaPageComponent)
  },

  // =========================
  // CLIENTES
  // =========================
  {
    path: 'clientes',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/clientes/pages/clientes-page/clientes-page')
        .then(m => m.ClientesPage)
  },
  {
    path: 'clientes/nuevo',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/clientes/pages/clientes-form/clientes-form')
        .then(m => m.ClientesForm)
  },
  {
    path: 'clientes/:id/editar',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/clientes/pages/clientes-form/clientes-form')
        .then(m => m.ClientesForm)
  },

  // =========================
  // CUENTAS DE CRÉDITO
  // =========================
  {
    path: 'cuentas-credito',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/cuentas-credito/pages/cuentas-credito-page/cuentas-credito-page')
        .then(m => m.CuentasCreditoPageComponent)
  },
  {
    path: 'cuentas-credito/nueva',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/cuentas-credito/pages/cuenta-credito-form/cuenta-credito-form')
        .then(m => m.CuentaCreditoFormComponent)
  },
  {
    path: 'cuentas-credito/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/cuentas-credito/pages/cuenta-credito-detalle/cuenta-credito-detalle')
        .then(m => m.CuentaCreditoDetalleComponent)
  },
  {
    path: 'cuentas-credito/:id/editar',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/cuentas-credito/pages/cuenta-credito-form/cuenta-credito-form')
        .then(m => m.CuentaCreditoFormComponent)
  },

  // =========================
  // VENTAS
  // =========================
  {
    path: 'ventas',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/pos/pages/pos-page/pos-page')
        .then(m => m.PosPageComponent)
  },
  {
    path: 'ventas/nueva',
    redirectTo: 'ventas',
    pathMatch: 'full'
  },
  {
    path: 'ventas/historial',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/ventas/pages/ventas-list/ventas-list')
        .then(m => m.VentasListComponent)
  },
  {
    path: 'pos',
    redirectTo: 'ventas',
    pathMatch: 'full'
  },
  {
    path: 'ventas/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/ventas/pages/venta-detalle/venta-detalle')
        .then(m => m.VentaDetalleComponent)
  },

    // =========================
  // PAGOS
  // =========================
  {
    path: 'pagos',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/pagos/pages/pagos-list/pagos-list')
        .then(m => m.PagosListComponent)
  },
  {
    path: 'pagos/nuevo',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/pagos/pages/pago-form/pago-form')
        .then(m => m.PagoFormComponent)
  },

  // =========================
  // FALLBACK
  // =========================
  {
  path: '**',
  redirectTo: 'aperturas-caja'
}
];
