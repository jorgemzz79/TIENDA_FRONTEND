export type CategoriaEstatus = 'ACTIVO' | 'INACTIVO';

export interface Categoria {
  id: number;
  nombre: string;
  descripcion: string | null;
  estatus: CategoriaEstatus;
  created_at: string;
  updated_at: string;
}

export interface CategoriaCreate {
  nombre: string;
  descripcion?: string;
  estatus: CategoriaEstatus;
}

export interface CategoriaUpdate {
  nombre?: string;
  descripcion?: string;
  estatus?: CategoriaEstatus;
}

export interface CategoriaDeleteResponse {
  message: string;
}
