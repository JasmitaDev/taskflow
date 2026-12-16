import { useEffect, useState } from 'react';
import api from '../api';

export default function TaskModal({ taskId, members, onClose, onChanged }) {
  const [task, setTask] = useState(null);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/tasks/${taskId}`).then((r) => setTask(r.data.task)).catch((e) => setError(e.message));
  }, [taskId]);

  const save = async (patch) => {
    try {
      const r = await api.patch(`/tasks/${taskId}`, patch);
      setTask({ ...task, ...r.data.task, comments: task.comments });
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const addComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    const r = await api.post(`/tasks/${taskId}/comments`, { text: comment });
    setTask({ ...task, comments: r.data.comments });
    setComment('');
  };

  const remove = async () => {
    try {
      await api.delete(`/tasks/${taskId}`);
      onChanged();
      onClose();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="card modal" onClick={(e) => e.stopPropagation()}>
        {!task ? (
          <p>{error || 'Loading...'}</p>
        ) : (
          <>
            <input className="title-input" defaultValue={task.title} onBlur={(e) => e.target.value !== task.title && save({ title: e.target.value })} />
            <textarea
              rows={4}
              placeholder="Description"
              defaultValue={task.description}
              onBlur={(e) => e.target.value !== task.description && save({ description: e.target.value })}
            />
            <div className="row">
              <label>Priority
                <select value={task.priority} onChange={(e) => save({ priority: e.target.value })}>
                  <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                </select>
              </label>
              <label>Assignee
                <select value={task.assignee?._id || ''} onChange={(e) => save({ assignee: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {members.map((m) => <option key={m.user._id} value={m.user._id}>{m.user.name}</option>)}
                </select>
              </label>
              <label>Due date
                <input
                  type="date"
                  value={task.dueDate ? task.dueDate.slice(0, 10) : ''}
                  onChange={(e) => save({ dueDate: e.target.value || null })}
                />
              </label>
            </div>

            <h4>Comments</h4>
            <ul className="comments">
              {task.comments.map((c) => (
                <li key={c._id}>
                  <strong>{c.author?.name || 'User'}</strong> <span className="muted small">{new Date(c.createdAt).toLocaleString()}</span>
                  <p>{c.text}</p>
                </li>
              ))}
            </ul>
            <form className="row" onSubmit={addComment}>
              <input placeholder="Write a comment..." value={comment} onChange={(e) => setComment(e.target.value)} />
              <button className="btn">Post</button>
            </form>

            {error && <p className="error">{error}</p>}
            <div className="row between">
              <button className="btn danger" onClick={remove}>Delete task</button>
              <button className="btn ghost" onClick={onClose}>Close</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
