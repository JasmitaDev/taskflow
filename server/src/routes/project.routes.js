const router = require('express').Router();
const { z } = require('zod');
const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/error');

router.use(protect);

// Loads the project and checks the caller's role. `roles` = allowed roles.
const loadProject = (roles = ['owner', 'admin', 'member']) =>
  asyncHandler(async (req, res, next) => {
    const project = await Project.findById(req.params.id).populate('members.user', 'name email');
    if (!project) throw new ApiError(404, 'Project not found');
    const role = project.roleOf(req.user._id);
    if (!role) throw new ApiError(403, 'You are not a member of this project');
    if (!roles.includes(role)) throw new ApiError(403, `Requires role: ${roles.join(' or ')}`);
    req.project = project;
    req.projectRole = role;
    next();
  });

const projectSchema = z.object({ name: z.string().min(2), description: z.string().optional() });

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const projects = await Project.find({ 'members.user': req.user._id })
      .populate('members.user', 'name email')
      .sort('-updatedAt');
    res.json({ success: true, projects });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = projectSchema.parse(req.body);
    const project = await Project.create({ ...data, members: [{ user: req.user._id, role: 'owner' }] });
    res.status(201).json({ success: true, project });
  })
);

router.get('/:id', loadProject(), asyncHandler(async (req, res) => {
  const stats = await Task.aggregate([
    { $match: { project: req.project._id } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  res.json({ success: true, project: req.project, role: req.projectRole, stats });
}));

router.patch('/:id', loadProject(['owner', 'admin']), asyncHandler(async (req, res) => {
  Object.assign(req.project, projectSchema.partial().parse(req.body));
  await req.project.save();
  res.json({ success: true, project: req.project });
}));

router.delete('/:id', loadProject(['owner']), asyncHandler(async (req, res) => {
  await Task.deleteMany({ project: req.project._id });
  await req.project.deleteOne();
  res.json({ success: true, message: 'Project deleted' });
}));

// Members
router.post('/:id/members', loadProject(['owner', 'admin']), asyncHandler(async (req, res) => {
  const { email, role } = z
    .object({ email: z.string().email(), role: z.enum(['admin', 'member']).default('member') })
    .parse(req.body);
  const user = await User.findOne({ email });
  if (!user) throw new ApiError(404, 'No user with that email');
  if (req.project.roleOf(user._id)) throw new ApiError(409, 'User is already a member');
  req.project.members.push({ user: user._id, role });
  await req.project.save();
  await req.project.populate('members.user', 'name email');
  res.status(201).json({ success: true, members: req.project.members });
}));

router.delete('/:id/members/:userId', loadProject(['owner', 'admin']), asyncHandler(async (req, res) => {
  if (req.project.roleOf(req.params.userId) === 'owner') throw new ApiError(400, 'Owner cannot be removed');
  req.project.members = req.project.members.filter((m) => String(m.user._id) !== req.params.userId);
  await req.project.save();
  await Task.updateMany({ project: req.project._id, assignee: req.params.userId }, { assignee: null });
  res.json({ success: true, members: req.project.members });
}));

// Tasks of a project
router.get('/:id/tasks', loadProject(), asyncHandler(async (req, res) => {
  const filter = { project: req.project._id };
  if (req.query.assignee) filter.assignee = req.query.assignee;
  if (req.query.priority) filter.priority = req.query.priority;
  if (req.query.q) filter.title = { $regex: req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  const tasks = await Task.find(filter).populate('assignee', 'name email').sort('status order');
  res.json({ success: true, tasks });
}));

router.post('/:id/tasks', loadProject(), asyncHandler(async (req, res) => {
  const data = z
    .object({
      title: z.string().min(1),
      description: z.string().optional(),
      status: z.enum(Task.STATUSES).optional(),
      priority: z.enum(['low', 'medium', 'high']).optional(),
      assignee: z.string().nullable().optional(),
      dueDate: z.coerce.date().nullable().optional(),
    })
    .parse(req.body);
  if (data.assignee && !req.project.roleOf(data.assignee)) throw new ApiError(400, 'Assignee must be a project member');
  const last = await Task.findOne({ project: req.project._id, status: data.status || 'todo' }).sort('-order');
  const task = await Task.create({
    ...data,
    project: req.project._id,
    createdBy: req.user._id,
    order: last ? last.order + 1 : 0,
  });
  await task.populate('assignee', 'name email');
  res.status(201).json({ success: true, task });
}));

module.exports = router;
