import { Component, OnInit } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TodoService, Todo } from './app/services/todo.service';
import { SupabaseService } from './app/services/supabase.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container">
      <div class="todo-app">
        <div *ngIf="!isAuthenticated" class="auth-section">
          <h1>Todo List</h1>
          <p class="subtitle">Sign in to manage your tasks</p>

          <div class="auth-form">
            <input
              [(ngModel)]="email"
              type="email"
              placeholder="Email"
              class="input"
              (keyup.enter)="isSignUp ? signUp() : signIn()"
            />
            <input
              [(ngModel)]="password"
              type="password"
              placeholder="Password"
              class="input"
              (keyup.enter)="isSignUp ? signUp() : signIn()"
            />

            <div *ngIf="authError" class="error">{{ authError }}</div>

            <button
              *ngIf="!isSignUp"
              (click)="signIn()"
              class="btn btn-primary"
              [disabled]="isLoading"
            >
              {{ isLoading ? 'Signing in...' : 'Sign In' }}
            </button>

            <button
              *ngIf="isSignUp"
              (click)="signUp()"
              class="btn btn-primary"
              [disabled]="isLoading"
            >
              {{ isLoading ? 'Creating account...' : 'Sign Up' }}
            </button>

            <button
              (click)="toggleAuthMode()"
              class="btn btn-secondary"
            >
              {{ isSignUp ? 'Already have an account? Sign In' : 'Need an account? Sign Up' }}
            </button>
          </div>
        </div>

        <div *ngIf="isAuthenticated" class="todos-section">
          <div class="header">
            <h1>My Todo List</h1>
            <button (click)="signOut()" class="btn btn-logout">Sign Out</button>
          </div>

          <div class="add-todo">
            <input
              [(ngModel)]="newTodoTitle"
              type="text"
              placeholder="What needs to be done?"
              class="input"
              (keyup.enter)="addTodo()"
            />
            <button (click)="addTodo()" class="btn btn-add">Add</button>
          </div>

          <div class="filters">
            <button
              (click)="filterType = 'all'"
              [class.active]="filterType === 'all'"
              class="filter-btn"
            >
              All ({{ todos.length }})
            </button>
            <button
              (click)="filterType = 'active'"
              [class.active]="filterType === 'active'"
              class="filter-btn"
            >
              Active ({{ activeTodosCount }})
            </button>
            <button
              (click)="filterType = 'completed'"
              [class.active]="filterType === 'completed'"
              class="filter-btn"
            >
              Completed ({{ completedTodosCount }})
            </button>
          </div>

          <div class="todo-list">
            <div *ngIf="filteredTodos.length === 0" class="empty-state">
              <p>{{ getEmptyStateMessage() }}</p>
            </div>

            <div
              *ngFor="let todo of filteredTodos"
              class="todo-item"
              [class.completed]="todo.completed"
            >
              <input
                type="checkbox"
                [checked]="todo.completed"
                (change)="toggleTodo(todo)"
                class="checkbox"
              />

              <span class="todo-title">{{ todo.title }}</span>

              <button
                (click)="deleteTodo(todo.id!)"
                class="btn-delete"
              >
                ×
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  providers: [TodoService, SupabaseService]
})
export class App implements OnInit {
  todos: Todo[] = [];
  newTodoTitle = '';
  filterType: 'all' | 'active' | 'completed' = 'all';

  isAuthenticated = false;
  email = '';
  password = '';
  isSignUp = false;
  authError = '';
  isLoading = false;

  constructor(
    private todoService: TodoService,
    private supabaseService: SupabaseService
  ) {}

  async ngOnInit() {
    await this.checkAuth();

    this.supabaseService.getClient().auth.onAuthStateChange((event, session) => {
      this.isAuthenticated = !!session;
      if (this.isAuthenticated) {
        this.loadTodos();
      } else {
        this.todos = [];
      }
    });
  }

  async checkAuth() {
    const { data: { session } } = await this.supabaseService.getClient().auth.getSession();
    this.isAuthenticated = !!session;
    if (this.isAuthenticated) {
      await this.loadTodos();
    }
  }

  async signIn() {
    this.authError = '';
    this.isLoading = true;

    const { error } = await this.supabaseService.getClient().auth.signInWithPassword({
      email: this.email,
      password: this.password
    });

    this.isLoading = false;

    if (error) {
      this.authError = error.message;
    } else {
      this.email = '';
      this.password = '';
    }
  }

  async signUp() {
    this.authError = '';
    this.isLoading = true;

    const { error } = await this.supabaseService.getClient().auth.signUp({
      email: this.email,
      password: this.password
    });

    this.isLoading = false;

    if (error) {
      this.authError = error.message;
    } else {
      this.email = '';
      this.password = '';
      this.authError = 'Account created! You can now sign in.';
    }
  }

  async signOut() {
    await this.supabaseService.getClient().auth.signOut();
    this.todos = [];
  }

  toggleAuthMode() {
    this.isSignUp = !this.isSignUp;
    this.authError = '';
  }

  async loadTodos() {
    this.todos = await this.todoService.getTodos();
  }

  async addTodo() {
    if (!this.newTodoTitle.trim()) return;

    const todo = await this.todoService.addTodo(this.newTodoTitle);
    if (todo) {
      this.todos.unshift(todo);
      this.newTodoTitle = '';
    }
  }

  async toggleTodo(todo: Todo) {
    const success = await this.todoService.toggleTodo(todo.id!, !todo.completed);
    if (success) {
      todo.completed = !todo.completed;
    }
  }

  async deleteTodo(id: string) {
    const success = await this.todoService.deleteTodo(id);
    if (success) {
      this.todos = this.todos.filter(t => t.id !== id);
    }
  }

  get filteredTodos(): Todo[] {
    if (this.filterType === 'active') {
      return this.todos.filter(t => !t.completed);
    } else if (this.filterType === 'completed') {
      return this.todos.filter(t => t.completed);
    }
    return this.todos;
  }

  get activeTodosCount(): number {
    return this.todos.filter(t => !t.completed).length;
  }

  get completedTodosCount(): number {
    return this.todos.filter(t => t.completed).length;
  }

  getEmptyStateMessage(): string {
    if (this.filterType === 'active') {
      return 'No active tasks. Great job!';
    } else if (this.filterType === 'completed') {
      return 'No completed tasks yet.';
    }
    return 'No tasks yet. Add one to get started!';
  }
}

bootstrapApplication(App);
