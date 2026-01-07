import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class PermissionErrorService {
  /**
   * Get user-friendly error message based on HTTP error
   */
  getPermissionErrorMessage(error: any, action: 'create' | 'update' | 'delete' | 'read' | 'status' = 'update'): string {
    if (!error) {
      return 'Access denied. You do not have permission to perform this action.';
    }

    // 403 Forbidden - Permission denied
    if (error.status === 403) {
      const serverMessage = error.error?.message || error.message || '';
      
      // Parse server message to extract specific permission type
      if (serverMessage.toLowerCase().includes('insufficient permissions')) {
        return this.getActionSpecificMessage(action, serverMessage);
      }
      
      if (serverMessage.toLowerCase().includes('access denied')) {
        return `Access Denied: ${serverMessage}`;
      }
      
      if (serverMessage.toLowerCase().includes('cannot modify')) {
        return `Permission Denied: ${serverMessage}`;
      }
      
      // Default permission error
      return this.getActionSpecificMessage(action, serverMessage);
    }

    // 401 Unauthorized - Not logged in or session expired
    if (error.status === 401) {
      return 'Session expired. Please login again.';
    }

    // Connection error
    if (error.status === 0 || error.name === 'TimeoutError') {
      return 'Cannot connect to server. Please check your connection and try again.';
    }

    // Return server message if available, otherwise generic error
    return error.error?.message || error.message || 'An error occurred. Please try again.';
  }

  /**
   * Get action-specific permission error message
   */
  private getActionSpecificMessage(action: string, serverMessage: string): string {
    const actionMap: { [key: string]: string } = {
      'create': 'You do not have permission to CREATE tasks. Only Owners and Admins can create tasks.',
      'update': 'You do not have permission to UPDATE tasks. Only Owners, Admins, or the task creator can update tasks.',
      'delete': 'You do not have permission to DELETE tasks. Only Owners and Admins can delete tasks.',
      'read': 'You do not have permission to READ tasks. Please contact your administrator.',
      'status': 'You do not have permission to CHANGE task status. Only Owners, Admins, or the task creator can update task status.',
    };

    const baseMessage = actionMap[action] || 'You do not have permission to perform this action.';
    
    // Add server message details if available and relevant
    if (serverMessage && !serverMessage.toLowerCase().includes('insufficient permissions')) {
      return `${baseMessage}\n\nServer: ${serverMessage}`;
    }
    
    return baseMessage;
  }

  /**
   * Show permission error alert
   */
  showPermissionError(error: any, action: 'create' | 'update' | 'delete' | 'read' | 'status' = 'update'): void {
    const message = this.getPermissionErrorMessage(error, action);
    alert(message);
  }
}

