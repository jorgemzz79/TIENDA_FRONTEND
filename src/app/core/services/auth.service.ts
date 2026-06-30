import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

import { API_CONFIG } from '../config/api.constants';
import {
  LoginRequest,
  LoginResponse,
  UsuarioSesion
} from '../models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_CONFIG.baseUrl}/auth`;

  private readonly tokenKey = 'access_token';
  private readonly userKey = 'current_user';

  private readonly tokenSignal = signal<string | null>(
    localStorage.getItem(this.tokenKey)
  );

  private readonly currentUserSignal = signal<UsuarioSesion | null>(
    this.getStoredUser()
  );

  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly isAuthenticated = computed(() => !!this.tokenSignal());
  readonly isAdmin = computed(() => this.currentUserSignal()?.rol_id === 1);

  login(payload: LoginRequest): Observable<LoginResponse> {
    const body = new HttpParams()
      .set('username', payload.username)
      .set('password', payload.password);

    return this.http
      .post<LoginResponse>(`${this.baseUrl}/login`, body.toString(), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      })
      .pipe(
        tap((response) => {
          this.setToken(response.access_token);
        })
      );
  }

  getMe(): Observable<UsuarioSesion> {
    return this.http.get<UsuarioSesion>(`${this.baseUrl}/me`).pipe(
      tap((user) => {
        this.setUser(user);
      })
    );
  }

  setUser(user: UsuarioSesion | null): void {
    this.currentUserSignal.set(user);

    if (user) {
      localStorage.setItem(this.userKey, JSON.stringify(user));
    } else {
      localStorage.removeItem(this.userKey);
    }
  }

  getUser(): UsuarioSesion | null {
    return this.currentUserSignal();
  }

  getToken(): string | null {
    return this.tokenSignal();
  }

  setToken(token: string): void {
    localStorage.setItem(this.tokenKey, token);
    this.tokenSignal.set(token);
  }

  clearSession(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    this.tokenSignal.set(null);
    this.currentUserSignal.set(null);
  }

  logout(): void {
    this.clearSession();
  }

  hasRole(...roleIds: number[]): boolean {
    const user = this.currentUserSignal();
    if (!user) {
      return false;
    }

    return roleIds.includes(user.rol_id);
  }

  private getStoredUser(): UsuarioSesion | null {
    const rawUser = localStorage.getItem(this.userKey);

    if (!rawUser) {
      return null;
    }

    try {
      return JSON.parse(rawUser) as UsuarioSesion;
    } catch {
      localStorage.removeItem(this.userKey);
      return null;
    }
  }
}