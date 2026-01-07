import { Component, Input, Output, EventEmitter, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { TaskService, Task, CreateTaskDto } from '../../services/task.service';
import { PermissionErrorService } from '../../services/permission-error.service';

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './task-form.component.html',
  styleUrls: ['./task-form.component.css'],
})
export class TaskFormComponent implements OnInit {
  @Input() task: Task | null = null;
  @Output() saved = new EventEmitter<Task>();
  @Output() cancelled = new EventEmitter<void>();

  title = '';
  description = '';
  status: 'todo' | 'in_progress' | 'done' = 'todo';
  category: 'Work' | 'Personal' = 'Work';
  loading = false;
  error = '';

  constructor(
    private taskService: TaskService,
    private permissionErrorService: PermissionErrorService,
  ) {}

  ngOnInit() {
    if (this.task) {
      this.title = this.task.title;
      this.description = this.task.description || '';
      this.status = this.task.status;
      this.category = this.task.category;
    }
  }

  onSubmit() {
    if (!this.title.trim()) {
      this.error = 'Title is required';
      return;
    }

    this.loading = true;
    this.error = '';

    const taskData: CreateTaskDto = {
      title: this.title.trim(),
      description: this.description.trim() || undefined,
      status: this.status,
      category: this.category,
    };

    const operation = this.task
      ? this.taskService.updateTask(this.task.id, taskData)
      : this.taskService.createTask(taskData);

    operation.pipe(
      finalize(() => {
        // Always reset loading state
        this.loading = false;
      })
    ).subscribe({
      next: (task) => {
        // Emit the created/updated task so parent can optimistically update
        this.saved.emit(task);
      },
      error: (err: any) => {
        console.error('Error saving task:', err);
        
        const action = this.task ? 'update' : 'create';
        const errorMessage = this.permissionErrorService.getPermissionErrorMessage(err, action);
        
        // Show popup alert for permission errors
        if (err.status === 403) {
          this.permissionErrorService.showPermissionError(err, action);
        }
        
        // Also set error message in form
        this.error = errorMessage;
      },
    });
  }

  onCancel() {
    // Always allow cancel - don't prevent it even if loading
    this.cancelled.emit();
  }

  @HostListener('document:keydown.escape', ['$event'])
  handleEscapeKey(event: any) {
    // Allow canceling form with Escape key
    if (event instanceof KeyboardEvent) {
      event.preventDefault();
    }
    this.onCancel();
  }
}

