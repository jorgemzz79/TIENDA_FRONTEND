import { Component, OnInit, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class AppComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  navbarOpen = false;
  activeDropdown: 'operacion' | 'credito' | 'catalogos' | 'administracion' | 'usuario' | null = null;

  readonly currentUser = this.authService.currentUser;
  readonly isAuthenticated = this.authService.isAuthenticated;
  readonly isAdmin = this.authService.isAdmin;

  readonly displayName = computed(() => {
    const user = this.currentUser();
    if (!user) {
      return '';
    }

    return user.nombre?.trim() || user.username;
  });

  ngOnInit(): void {
    const token = this.authService.getToken();

    if (!token) {
      this.redirectIfNeeded();
      return;
    }

    this.authService.getMe().subscribe({
      next: () => {
        this.redirectIfNeeded();
      },
      error: () => {
        this.authService.clearSession();
        this.router.navigate(['/login']);
      }
    });
  }

  toggleNavbar(): void {
    this.navbarOpen = !this.navbarOpen;

    if (!this.navbarOpen) {
      this.activeDropdown = null;
    }
  }

  toggleDropdown(dropdown: 'operacion' | 'credito' | 'catalogos' | 'administracion' | 'usuario'): void {
    this.activeDropdown = this.activeDropdown === dropdown ? null : dropdown;
  }

  closeNavigation(): void {
    this.navbarOpen = false;
    this.activeDropdown = null;
  }

  logout(): void {
    this.closeNavigation();
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  private redirectIfNeeded(): void {
    const currentUrl = this.router.url;

    if (!this.authService.getToken()) {
      if (currentUrl !== '/login') {
        this.router.navigate(['/login']);
      }
      return;
    }

    if (currentUrl === '/' || currentUrl === '/login') {
      if (this.isAdmin()) {
        this.router.navigate(['/usuarios']);
        return;
      }

      this.router.navigate(['/aperturas-caja']);
    }
  }
}
