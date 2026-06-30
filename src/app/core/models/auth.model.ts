export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}

export interface UsuarioSesion {
  id: number;
  username: string;
  nombre?: string | null;
  rol_id: number;
  estatus?: string;
}