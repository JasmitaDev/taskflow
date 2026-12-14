require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Project = require('./models/Project');
const Task = require('./models/Task');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.deleteMany(), Project.deleteMany(), Task.deleteMany()]);

  const [demo, alex] = await User.create([
    { name: 'Demo User', email: 'demo@taskflow.dev', password: 'demo123' },
    { name: 'Alex Shah', email: 'alex@taskflow.dev', password: 'demo123' },
  ]);

  const project = await Project.create({
    name: 'Website Redesign',
    description: 'Revamp marketing site and dashboard',
    members: [
      { user: demo._id, role: 'owner' },
      { user: alex._id, role: 'member' },
    ],
  });

  const tasks = [
    ['Create wireframes', 'done', 'high', alex],
    ['Set up CI pipeline', 'review', 'medium', demo],
    ['Build login page', 'in_progress', 'high', alex],
    ['Write API docs', 'todo', 'low', demo],
    ['Add dark mode', 'todo', 'medium', null],
  ];
  await Task.create(
    tasks.map(([title, status, priority, user], i) => ({
      title, status, priority, order: i, project: project._id, createdBy: demo._id, assignee: user ? user._id : null,
    }))
  );

  console.log('Seeded. Login: demo@taskflow.dev / demo123');
  await mongoose.disconnect();
})();
