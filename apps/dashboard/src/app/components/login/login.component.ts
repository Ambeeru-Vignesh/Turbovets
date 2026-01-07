import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent {
  email = '';
  password = '';
  error = '';
  loading = false;

  constructor(
    private authService: AuthService,
    private router: Router,
  ) {}

  onSubmit() {
    if (!this.email || !this.password) {
      this.error = 'Please enter both email and password';
      return;
    }

    this.loading = true;
    this.error = '';

    this.authService.login(this.email, this.password).pipe(
      finalize(() => {
        // Always reset loading state
        this.loading = false;
      })
    ).subscribe({
      next: (response) => {
        this.router.navigate(['/tasks']).catch((err) => {
          console.error('Navigation error:', err);
          this.error = 'Login successful but navigation failed';
        });
      },
      error: (err) => {
        console.error('Login error:', err);
        if (err.status === 0) {
          this.error = 'Cannot connect to server. Make sure the API is running on http://localhost:3000';
        } else if (err.status === 401) {
          this.error = 'Invalid email or password';
        } else {
          this.error = err.error?.message || err.message || 'Login failed. Please try again.';
        }
      },
    });
  }
}

