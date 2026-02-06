import { Injectable } from '@angular/core';
import { SupabaseService } from './supabase.service';

export interface Todo {
  id?: string;
  user_id?: string;
  title: string;
  completed: boolean;
  created_at?: string;
  updated_at?: string;
}

@Injectable({
  providedIn: 'root'
})
export class TodoService {
  constructor(private supabaseService: SupabaseService) {}

  async getTodos(): Promise<Todo[]> {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('todos')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching todos:', error);
      return [];
    }

    return data || [];
  }

  async addTodo(title: string): Promise<Todo | null> {
    const { data: { user } } = await this.supabaseService.getClient().auth.getUser();

    if (!user) {
      console.error('No user logged in');
      return null;
    }

    const { data, error } = await this.supabaseService
      .getClient()
      .from('todos')
      .insert([{ title, completed: false, user_id: user.id }])
      .select()
      .single();

    if (error) {
      console.error('Error adding todo:', error);
      return null;
    }

    return data;
  }

  async updateTodo(id: string, updates: Partial<Todo>): Promise<boolean> {
    const { error } = await this.supabaseService
      .getClient()
      .from('todos')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      console.error('Error updating todo:', error);
      return false;
    }

    return true;
  }

  async deleteTodo(id: string): Promise<boolean> {
    const { error } = await this.supabaseService
      .getClient()
      .from('todos')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting todo:', error);
      return false;
    }

    return true;
  }

  async toggleTodo(id: string, completed: boolean): Promise<boolean> {
    return this.updateTodo(id, { completed });
  }
}
