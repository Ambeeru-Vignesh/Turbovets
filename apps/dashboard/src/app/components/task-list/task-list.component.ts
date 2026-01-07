import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  CdkDragDrop,
  DragDropModule,
  moveItemInArray,
  transferArrayItem,
} from '@angular/cdk/drag-drop';
import { TaskService, Task } from '../../services/task.service';
import { AuthService } from '../../services/auth.service';
import { TaskFormComponent } from '../task-form/task-form.component';
import { FilterPipe } from '../../pipes/filter.pipe';
import { PermissionErrorService } from '../../services/permission-error.service';
import { Subject, takeUntil, finalize } from 'rxjs';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [CommonModule, FormsModule, DragDropModule, TaskFormComponent],
  templateUrl: './task-list.component.html',
  styleUrls: ['./task-list.component.css'],
})
export class TaskListComponent implements OnInit, OnDestroy {
  tasks: Task[] = [];
  filteredTasks: Task[] = [];
  todoTasks: Task[] = [];
  inProgressTasks: Task[] = [];
  doneTasks: Task[] = [];
  loading = false;
  showForm = false;
  editingTask: Task | null = null;
  
  // Filters
  statusFilter: 'all' | 'todo' | 'in_progress' | 'done' = 'all';
  categoryFilter: 'all' | 'Work' | 'Personal' = 'all';
  sortBy: 'title' | 'createdAt' | 'status' = 'createdAt';
  sortOrder: 'asc' | 'desc' = 'desc';
  searchQuery = '';

  private destroy$ = new Subject<void>();

  constructor(
    private taskService: TaskService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef,
    private permissionErrorService: PermissionErrorService,
  ) {}

  ngOnInit() {
    // Initialize arrays to prevent undefined errors
    this.tasks = [];
    this.filteredTasks = [];
    this.todoTasks = [];
    this.inProgressTasks = [];
    this.doneTasks = [];
    this.loading = false; // Ensure loading starts as false
    
    // Load tasks immediately
    this.loadTasks();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadTasks() {
    // Safety: Force reset loading after 15 seconds max
    const loadingTimeout = setTimeout(() => {
      if (this.loading) {
        console.warn('Loading timeout - forcing reset');
        this.loading = false;
        this.tasks = [];
        this.filteredTasks = [];
        this.todoTasks = [];
        this.inProgressTasks = [];
        this.doneTasks = [];
        alert('Request timed out. Please check if the API server is running.');
      }
    }, 15000);

    this.loading = true;
    console.log('Loading tasks...');
    
    this.taskService
      .getTasks()
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          clearTimeout(loadingTimeout);
          // Always reset loading state, even on error
          this.loading = false;
          console.log('Loading completed');
          // Force change detection to ensure UI updates
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (tasks) => {
          console.log('Tasks loaded successfully:', tasks);
          this.tasks = Array.isArray(tasks) ? tasks : [];
          // Update status arrays first (for drag-and-drop columns)
          this.updateStatusArrays();
          // Then apply filters (for filtered view if needed)
          this.applyFilters();
          // Force change detection
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error loading tasks:', err);
          this.tasks = [];
          this.filteredTasks = [];
          this.todoTasks = [];
          this.inProgressTasks = [];
          this.doneTasks = [];
          const errorMsg = err.error?.message || err.message || 'Unknown error';
          if (err.status === 0 || err.name === 'TimeoutError') {
            alert('Cannot connect to server or request timed out. Make sure the API is running on http://localhost:3000');
          } else if (err.status === 401) {
            alert('Session expired. Please login again.');
            this.authService.logout();
          } else if (err.status === 403) {
            this.permissionErrorService.showPermissionError(err, 'read');
          } else {
            alert('Failed to load tasks: ' + errorMsg);
          }
        },
      });
  }

  applyFilters() {
    let filtered = [...this.tasks];

    // Status filter (if not 'all')
    if (this.statusFilter !== 'all') {
      filtered = filtered.filter((task) => task.status === this.statusFilter);
    }

    // Category filter
    if (this.categoryFilter !== 'all') {
      filtered = filtered.filter((task) => task.category === this.categoryFilter);
    }

    // Search filter
    if (this.searchQuery && this.searchQuery.trim()) {
      const query = this.searchQuery.toLowerCase().trim();
      filtered = filtered.filter(
        (task) =>
          task.title.toLowerCase().includes(query) ||
          (task.description && task.description.toLowerCase().includes(query)),
      );
    }

    // Sort
    filtered.sort((a, b) => {
      let comparison = 0;
      switch (this.sortBy) {
        case 'title':
          comparison = a.title.localeCompare(b.title);
          break;
        case 'status':
          comparison = a.status.localeCompare(b.status);
          break;
        case 'createdAt':
          comparison =
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
      }
      return this.sortOrder === 'asc' ? comparison : -comparison;
    });

    this.filteredTasks = filtered;
    this.updateStatusArrays();
  }

  private updateStatusArrays() {
    // Always use all tasks for drag-and-drop columns, not filtered tasks
    this.todoTasks = this.tasks.filter((t) => t.status === 'todo');
    this.inProgressTasks = this.tasks.filter((t) => t.status === 'in_progress');
    this.doneTasks = this.tasks.filter((t) => t.status === 'done');
  }

  onFilterChange() {
    this.applyFilters();
  }

  onSearchChange() {
    this.applyFilters();
  }

  onSortChange() {
    this.applyFilters();
  }

  toggleSortOrder() {
    this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
    this.applyFilters();
  }

  drop(event: CdkDragDrop<Task[]>) {
    const task = event.previousContainer.data[event.previousIndex];
    
    if (event.previousContainer === event.container) {
      moveItemInArray(
        event.container.data,
        event.previousIndex,
        event.currentIndex,
      );
    } else {
      transferArrayItem(
        event.previousContainer.data,
        event.container.data,
        event.previousIndex,
        event.currentIndex,
      );
      
      // Determine new status from container ID
      let newStatus: 'todo' | 'in_progress' | 'done';
      if (event.container.id === 'todo-list') {
        newStatus = 'todo';
      } else if (event.container.id === 'in_progress-list') {
        newStatus = 'in_progress';
      } else {
        newStatus = 'done';
      }
      
      if (task.status !== newStatus) {
        this.updateTaskStatus(task.id, newStatus);
      }
    }
  }

  updateTaskStatus(taskId: string, status: 'todo' | 'in_progress' | 'done') {
    // Optimistically update local state first for immediate UI feedback
    const task = this.tasks.find((t) => t.id === taskId);
    if (task) {
      task.status = status;
      this.updateStatusArrays(); // Update columns immediately
    }

    this.taskService
      .updateTask(taskId, { status })
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          // Ensure state is updated even if there's an error
        })
      )
      .subscribe({
        next: () => {
          // Server confirmed, ensure local state is correct
          this.applyFilters();
        },
        error: (err) => {
          console.error('Error updating task status', err);
          
          // Show permission error popup
          if (err.status === 403) {
            this.permissionErrorService.showPermissionError(err, 'status');
          } else if (err.status === 401) {
            alert('Session expired. Please login again.');
            this.authService.logout();
          } else {
            const errorMsg = this.permissionErrorService.getPermissionErrorMessage(err, 'status');
            alert(errorMsg);
          }
          
          // Revert optimistic update and reload on error to sync state
          this.loadTasks();
        },
      });
  }

  openCreateForm() {
    this.editingTask = null;
    this.showForm = true;
  }

  openEditForm(task: Task) {
    this.editingTask = task;
    this.showForm = true;
  }

  closeForm() {
    this.showForm = false;
    this.editingTask = null;
  }

  onTaskSaved(task?: Task) {
    this.closeForm();
    // If task was passed, optimistically update UI
    if (task) {
      // If editing, find and update existing task
      const existingIndex = this.tasks.findIndex((t) => t.id === task.id);
      if (existingIndex >= 0) {
        this.tasks[existingIndex] = task;
      } else {
        // New task, add it
        this.tasks.push(task);
      }
      // Update UI immediately
      this.updateStatusArrays();
      this.applyFilters();
      // Force change detection
      this.cdr.detectChanges();
    } else {
      // Reload tasks if no task was passed (fallback)
      this.loadTasks();
    }
  }

  deleteTask(taskId: string) {
    if (confirm('Are you sure you want to delete this task?')) {
      // Optimistically remove from local arrays for immediate UI update
      this.tasks = this.tasks.filter((t) => t.id !== taskId);
      this.updateStatusArrays();
      
      this.taskService
        .deleteTask(taskId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            // Server confirmed, reload to ensure sync
            this.loadTasks();
          },
          error: (err) => {
            console.error('Error deleting task', err);
            
            // Show detailed permission error
            if (err.status === 403) {
              this.permissionErrorService.showPermissionError(err, 'delete');
            } else if (err.status === 401) {
              alert('Session expired. Please login again.');
              this.authService.logout();
            } else {
              const errorMsg = this.permissionErrorService.getPermissionErrorMessage(err, 'delete');
              alert(errorMsg);
            }
            
            // Reload on error to sync state
            this.loadTasks();
          },
        });
    }
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'todo':
        return 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
      case 'in_progress':
        return 'bg-blue-200 text-blue-800 dark:bg-blue-700 dark:text-blue-200';
      case 'done':
        return 'bg-green-200 text-green-800 dark:bg-green-700 dark:text-green-200';
      default:
        return 'bg-gray-200 text-gray-800';
    }
  }

  getCategoryColor(category: string): string {
    switch (category) {
      case 'Work':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
      case 'Personal':
        return 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  getCurrentUser() {
    return this.authService.getCurrentUser();
  }

  logout() {
    this.authService.logout();
  }
}

