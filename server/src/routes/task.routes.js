const router = require('express').Router();
const { z } = require('zod');
const Task = require('../models/Task');
const Project = require('../models/Project');
const { protect } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/error');

router.use(protect);

const loadTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');
  const project = await Project.findById(task.project);
  const role = project && project.roleOf(req.user._id);
  if (!role) throw new ApiError(403, 'You are not a member of this project');
  req.task = task;
  req.project = project;
  req.projectRole = role;
  next();
});

router.get('/:id', loadTask, asyncHandler(async (req, res) => {
  await req.task.populate([
    { path: 'assignee', select: 'name email' },
    { path: 'comments.author', select: 'name email' },
  ]);
  res.json({ success: true, task: req.task });
}));

router.patch('/:id', loadTask, asyncHandler(async (req, res) => {
  const data = z
    .object({
      title: z.string().min(1),
      description: z.string(),
      status: z.enum(Task.STATUSES),
      priority: z.enum(['low', 'medium', 'high']),
      assignee: z.string().nullable(),
      dueDate: z.coerce.date().nullable(),
      order: z.number(),
    })
    .partial()
    .parse(req.body);
  if (data.assignee && !req.project.roleOf(data.assignee)) throw new ApiError(400, 'Assignee must be a project member');
  Object.assign(req.task, data);
  await req.task.save();
  await req.task.populate('assignee', 'name email');
  res.json({ success: true, task: req.task });
}));

// Drag & drop: move a task to a column at a position, re-number that column.
router.patch('/:id/move', loadTask, asyncHandler(async (req, res) => {
  const { status, position } = z
    .object({ status: z.enum(Task.STATUSES), position: z.number().int().min(0) })
    .parse(req.body);
  const column = await Task.find({ project: req.task.project, status, _id: { $ne: req.task._id } }).sort('order');
  column.splice(Math.min(position, column.length), 0, req.task);
  req.task.status = status;
  await Task.bulkWrite(
    column.map((t, i) => ({
      updateOne: { filter: { _id: t._id }, update: { order: i, ...(String(t._id) === String(req.task._id) ? { status } : {}) } },
    }))
  );
  res.json({ success: true });
}));

router.delete('/:id', loadTask, asyncHandler(async (req, res) => {
  const isCreator = String(req.task.createdBy) === String(req.user._id);
  if (!isCreator && req.projectRole === 'member') throw new ApiError(403, 'Only the creator or an admin can delete');
  await req.task.deleteOne();
  res.json({ success: true, message: 'Task deleted' });
}));

router.post('/:id/comments', loadTask, asyncHandler(async (req, res) => {
  const { text } = z.object({ text: z.string().min(1).max(2000) }).parse(req.body);
  req.task.comments.push({ author: req.user._id, text });
  await req.task.save();
  await req.task.populate('comments.author', 'name email');
  res.status(201).json({ success: true, comments: req.task.comments });
}));

module.exports = router;
