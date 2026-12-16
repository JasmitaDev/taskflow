import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api';
import TaskModal from '../components/TaskModal';

const COLUMNS = [
  ['todo', 'To do'],
  ['in_progress', 'In progress'],
  ['review', 'Review'],
  ['done', 'Done'],
];

export default function Board() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [role, setRole] = useState('member');
  const [tasks, setTasks] = useState([]);
  const [q, setQ] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [openTask, setOpenTask] = useState(null);
  const [dragId, setDragId] = useState(null);
  const [error, setError] = useState('');

  const loadTasks = useCallback(
    () => api.get(`/projects/${id}/tasks`, { params: q ? { q } : {} }).then((r) => setTasks(r.data.tasks)),
    [id, q]
  );

  useEffect(() => {
    api.get(`/projects/${id}`).then((r) => { setProject(r.data.project); setRole(r.data.role); }).catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => { loadTasks().catch((e) => setError(e.message)); }, [loadTasks]);

  const addTask = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await api.post(`/projects/${id}/tasks`, { title: newTitle });
    setNewTitle('');
    loadTasks();
  };

  const addMember = async (e) => {
    e.preventDefault();
    try {
      const r = await api.post(`/projects/${id}/members`, { email: memberEmail });
      setProject({ ...project, members: r.data.members });
      setMemberEmail('');
    } catch (err) {
      setError(err.message);
    }
  };

  const onDrop = async (status, position) => {
    if (!dragId) return;
    const moved = tasks.find((t) => t._id === dragId);
    // Optimistic update
    const rest = tasks.filter((t) => t._id !== dragId);
    const col = rest.filter((t) => t.status === status);
    col.splice(position, 0, { ...moved, status });
    setTasks([...rest.filter((t) => t.status !== status), ...col.map((t, i) => ({ ...t, order: i }))]);
    setDragId(null);
    try {
      await api.patch(`/tasks/${dragId}/move`, { status, position });
    } catch (err) {
      setError(err.message);
    }
    loadTasks();
  };

  if (!project) return <p className="center">{error || 'Loading...'}</p>;
  const canManage = role === 'owner' || role === 'admin';

  return (
    <div className="container wide">
      <div className="row between">
        <div>
          <h2>{project.name}</h2>
          <p className="muted">{project.description}</p>
        </div>
        <div className="avatars">
          {project.members.map((m) => (
            <span key={m.user._id} title={`${m.user.name} (${m.role})`} className="avatar">
              {m.user.name.slice(0, 1).toUpperCase()}
            </span>
          ))}
        </div>
      </div>

      <div className="row">
        <form className="row" onSubmit={addTask}>
          <input placeholder="New task title" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
          <button className="btn">Add task</button>
        </form>
        <input placeholder="Search tasks..." value={q} onChange={(e) => setQ(e.target.value)} />
        {canManage && (
          <form className="row" onSubmit={addMember}>
            <input type="email" placeholder="Invite by email" value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} />
            <button className="btn ghost">Invite</button>
          </form>
        )}
      </div>
      {error && <p className="error" onClick={() => setError('')}>{error}</p>}

      <div className="board">
        {COLUMNS.map(([status, label]) => {
          const col = tasks.filter((t) => t.status === status).sort((a, b) => a.order - b.order);
          return (
            <section
              key={status}
              className="column"
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => onDrop(status, col.length)}
            >
              <h4>{label} <span className="muted">{col.length}</span></h4>
              {col.map((t, i) => (
                <article
                  key={t._id}
                  className={`task p-${t.priority}`}
                  draggable
                  onDragStart={() => setDragId(t._id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => { e.stopPropagation(); onDrop(status, i); }}
                  onClick={() => setOpenTask(t._id)}
                >
                  <p>{t.title}</p>
                  <div className="row between small">
                    <span className={`tag ${t.priority}`}>{t.priority}</span>
                    {t.assignee && <span className="avatar sm" title={t.assignee.name}>{t.assignee.name[0]}</span>}
                  </div>
                  {t.dueDate && <p className="small muted">Due {new Date(t.dueDate).toLocaleDateString()}</p>}
                </article>
              ))}
            </section>
          );
        })}
      </div>

      {openTask && (
        <TaskModal
          taskId={openTask}
          members={project.members}
          onClose={() => setOpenTask(null)}
          onChanged={loadTasks}
        />
      )}
    </div>
  );
}
