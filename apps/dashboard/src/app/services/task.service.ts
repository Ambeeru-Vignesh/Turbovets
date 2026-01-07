import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, timeout, catchError, throwError } from 'rxjs';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'done';
  category: 'Work' | 'Personal';
  organizationId: string;
  createdById: string;
  assignedToId: string | null;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskDto {
  title: string;
  description?: string;
  status?: 'todo' | 'in_progress' | 'done';
  category?: 'Work' | 'Personal';
  assignedToId?: string;
}

export interface UpdateTaskDto {
  title?: string;
  description?: string;
  status?: 'todo' | 'in_progress' | 'done';
  category?: 'Work' | 'Personal';
  assignedToId?: string;
}

@Injectable({
  providedIn: 'root',
})
export class TaskService {
  private apiUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  getTasks(): Observable<Task[]> {
    return this.http.get<Task[]>(`${this.apiUrl}/tasks`).pipe(
      timeout(10000), // 10 second timeout
      catchError((error) => {
        console.error('Error fetching tasks:', error);
        return throwError(() => error);
      })
    );
  }

  getTask(id: string): Observable<Task> {
    return this.http.get<Task>(`${this.apiUrl}/tasks/${id}`);
  }

  createTask(task: CreateTaskDto): Observable<Task> {
    return this.http.post<Task>(`${this.apiUrl}/tasks`, task).pipe(
      timeout(10000),
      catchError((error) => {
        console.error('Error creating task:', error);
        return throwError(() => error);
      })
    );
  }

  updateTask(id: string, task: UpdateTaskDto): Observable<Task> {
    return this.http.patch<Task>(`${this.apiUrl}/tasks/${id}`, task).pipe(
      timeout(10000),
      catchError((error) => {
        console.error('Error updating task:', error);
        return throwError(() => error);
      })
    );
  }

  deleteTask(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/tasks/${id}`).pipe(
      timeout(10000),
      catchError((error) => {
        console.error('Error deleting task:', error);
        return throwError(() => error);
      })
    );
  }
}

