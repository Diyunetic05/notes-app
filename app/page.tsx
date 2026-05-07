'use client';

import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { apiClient, Note } from '@/lib/api-client';
import toast from 'react-hot-toast';
import { useState, useEffect } from 'react';

export default function Home() {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [isLoadingAuth, setIsLoadingAuth] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const queryClient = useQueryClient();

  useEffect(() => {
    const rememberedToken = localStorage.getItem('token');
    const sessionToken = sessionStorage.getItem('token');
    const shouldRemember = localStorage.getItem('rememberMe') === 'true';

    if (shouldRemember && rememberedToken) {
      setToken(rememberedToken);
    } else if (sessionToken) {
      setToken(sessionToken);
    }
  }, []);

  const { data: notes, isLoading: isLoadingNotes } = useQuery({
    queryKey: ['notes'],
    queryFn: () => apiClient.getNotes(),
    enabled: !!token,
  });

  const createMutation = useMutation({
    mutationFn: (data: { title: string; content: string }) => apiClient.createNote(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      toast.success('Note created!');
      setTitle('');
      setContent('');
      setShowForm(false);
    },
    onError: (error: any) => toast.error(error.message || 'Create failed'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: { title: string; content: string } }) =>
      apiClient.updateNote(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      toast.success('Note updated!');
      setEditingNote(null);
      setTitle('');
      setContent('');
      setShowForm(false);
    },
    onError: (error: any) => toast.error(error.message || 'Update failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiClient.deleteNote(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      toast.success('Note deleted!');
    },
    onError: (error: any) => toast.error(error.message || 'Delete failed'),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Title is required');
      return;
    }
    if (editingNote) {
      updateMutation.mutate({ id: editingNote.id, data: { title, content } });
    } else {
      createMutation.mutate({ title, content });
    }
  };

  const handleEdit = (note: Note) => {
    setEditingNote(note);
    setTitle(note.title);
    setContent(note.content || '');
    setShowForm(true);
  };

  const handleDelete = (id: number) => {
    if (confirm('Are you sure?')) {
      deleteMutation.mutate(id);
    }
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingNote(null);
    setTitle('');
    setContent('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoadingAuth(true);
    try {
      const data = await apiClient.login(email, password);

      if (rememberMe) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('rememberMe', 'true');
        sessionStorage.removeItem('token');
      } else {
        sessionStorage.setItem('token', data.token);
        localStorage.setItem('rememberMe', 'false');
        localStorage.removeItem('token');
      }

      setToken(data.token);
      toast.success(data.message);
      setEmail('');
      setPassword('');
    } catch (error: any) {
      toast.error(error.message || 'Login failed');
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoadingAuth(true);
    try {
      const data = await apiClient.signup(email, password);
      toast.success(data.message);
      setIsLogin(true);
      setEmail('');
      setPassword('');
    } catch (error: any) {
      toast.error(error.message || 'Signup failed');
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    sessionStorage.removeItem('token');
    localStorage.removeItem('rememberMe');
    setToken(null);
    queryClient.clear();
    toast.success('Logged out');
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'n' && token && !showForm) {
        setShowForm(true);
        setEditingNote(null);
        setTitle('');
        setContent('');
      }
      if (e.key === 'Escape' && showForm) {
        cancelForm();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [token, showForm]);

  // SIMPLE LOGIN PAGE - NO STYLES
  if (!token) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f3f4f6'
      }}>
        <div style={{
          backgroundColor: 'white',
          padding: '32px',
          borderRadius: '8px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          width: '100%',
          maxWidth: '400px'
        }}>
          <h2 style={{ fontSize: '24px', fontWeight: 'bold', textAlign: 'center', marginBottom: '24px' }}>
            {isLogin ? 'Login' : 'Sign Up'}
          </h2>

          <form onSubmit={isLogin ? handleLogin : handleSignup}>
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                width: '100%',
                padding: '8px',
                border: '1px solid #d1d5db',
                borderRadius: '4px',
                marginBottom: '12px'
              }}
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                width: '100%',
                padding: '8px',
                border: '1px solid #d1d5db',
                borderRadius: '4px',
                marginBottom: '12px'
              }}
              required
            />

            {isLogin && (
              <label style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  style={{ marginRight: '8px' }}
                />
                Remember me
              </label>
            )}

            <button
              type="submit"
              disabled={isLoadingAuth}
              style={{
                width: '100%',
                backgroundColor: '#3b82f6',
                color: 'white',
                padding: '8px',
                borderRadius: '4px',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              {isLoadingAuth ? 'Processing...' : (isLogin ? 'Login' : 'Sign Up')}
            </button>
          </form>

          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setEmail('');
              setPassword('');
            }}
            style={{
              width: '100%',
              textAlign: 'center',
              fontSize: '14px',
              color: '#3b82f6',
              marginTop: '16px',
              background: 'none',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            {isLogin ? 'Need an account? Sign Up' : 'Already have an account? Login'}
          </button>
        </div>
      </div>
    );
  }

  // SIMPLE NOTES PAGE - NO STYLES
  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f3f4f6', padding: '16px' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>My Notes</h1>
          <button
            onClick={handleLogout}
            style={{ backgroundColor: '#dc2626', color: 'white', padding: '8px 16px', borderRadius: '4px', border: 'none', cursor: 'pointer' }}
          >
            Logout
          </button>
        </div>

        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            style={{ backgroundColor: '#10b981', color: 'white', padding: '8px 16px', borderRadius: '4px', border: 'none', cursor: 'pointer', marginBottom: '24px' }}
          >
            + New Note (n)
          </button>
        )}

        {showForm && (
          <div style={{ backgroundColor: 'white', padding: '16px', borderRadius: '8px', marginBottom: '24px' }}>
            <h3 style={{ fontWeight: 'bold', marginBottom: '12px' }}>{editingNote ? 'Edit Note' : 'Create Note'}</h3>
            <form onSubmit={handleSubmit}>
              <input
                type="text"
                placeholder="Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '4px', marginBottom: '12px' }}
                required
              />
              <textarea
                placeholder="Content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '4px', marginBottom: '12px' }}
                rows={3}
              />
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="submit" style={{ backgroundColor: '#3b82f6', color: 'white', padding: '8px 16px', borderRadius: '4px', border: 'none', cursor: 'pointer' }}>
                  Save
                </button>
                <button type="button" onClick={cancelForm} style={{ backgroundColor: '#9ca3af', color: 'white', padding: '8px 16px', borderRadius: '4px', border: 'none', cursor: 'pointer' }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {isLoadingNotes && <div style={{ textAlign: 'center', padding: '40px' }}>Loading...</div>}

        {notes && notes.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            No notes yet. Click "New Note" to create one.
          </div>
        )}

        {notes && notes.length > 0 && (
          <div style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
            {notes.map((note) => (
              <div key={note.id} style={{ backgroundColor: 'white', padding: '16px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                <h3 style={{ fontWeight: 'bold', fontSize: '18px', marginBottom: '8px' }}>{note.title}</h3>
                <p style={{ color: '#4b5563', marginBottom: '16px' }}>{note.content || 'No content'}</p>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button onClick={() => handleEdit(note)} style={{ backgroundColor: '#eab308', color: 'white', padding: '4px 12px', borderRadius: '4px', border: 'none', cursor: 'pointer' }}>
                    Edit
                  </button>
                  <button onClick={() => handleDelete(note.id)} style={{ backgroundColor: '#ef4444', color: 'white', padding: '4px 12px', borderRadius: '4px', border: 'none', cursor: 'pointer' }}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}