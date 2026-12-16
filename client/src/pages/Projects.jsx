import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState({ name: '', description: '' });
  const [error, setError] = useState('');

  const load = () => api.get('/projects').then((r) => setProjects(r.data.projects)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post('/projects', form);
      setForm({ name: '', description: '' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container">
      <h2>Your projects</h2>
      <form className="row card" onSubmit={create}>
        <input placeholder="Project name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <button className="btn">Create</button>
      </form>
      {error && <p className="error">{error}</p>}
      <div className="grid">
        {projects.map((p) => (
          <Link key={p._id} to={`/projects/${p._id}`} className="card project">
            <h3>{p.name}</h3>
            <p className="muted">{p.description || 'No description'}</p>
            <p className="small">{p.members.length} member(s)</p>
          </Link>
        ))}
        {!projects.length && <p className="muted">No projects yet. Create one above.</p>}
      </div>
    </div>
  );
}
