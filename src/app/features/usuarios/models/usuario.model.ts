export interface Usuario {
  id: number;
  rol_id: number;
  nombre: string;
  username: string;
  estatus: string;
  ultimo_acceso: string | null;
  created_at: string;
  updated_at: string;
}

export interface UsuarioCreate {
  rol_id: number;
  nombre: string;
  username: string;
  password: string;
}

export interface UsuarioUpdate {
  rol_id: number;
  nombre: string;
}

export interface UsuarioCambioEstatus {
  estatus: string;
}

export interface UsuarioCambioPassword {
  password: string;
}