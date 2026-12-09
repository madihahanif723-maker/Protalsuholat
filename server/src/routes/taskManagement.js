import express from 'express';
import mongoose from 'mongoose';
import { AuditLog, Task, User } from '../models/index.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { notify } from '../controllers/helpers.js';
import { canStaffUpdateTaskStatus, getStaffTaskFilter } from '../controllers/taskPolicy.js';

const router = express.Router();
const manager = [authenticate, requireRole('admin', 'senior')];
const taskStatuses = ['assigned', 'in_progress', 'submitted', 'needs_revision', 'approved'];

async function writeTaskAudit(entry) {
  try {
    await AuditLog.create(entry);
  } catch (error) {
    console.error('Task audit record could not be saved:', error);
  }
}

router.get('/management/staff', ...manager, async (req, res) => {
  const staff = await User.find({ role: 'staff', isActive: true })
    .select('name email phone role')
    .sort({ name: 1 })
    .lean();
  res.json(staff);
});

router.get('/management/reports', ...manager, async (req, res) => {
  const [staffCount, taskCounts] = await Promise.all([
    User.countDocuments({ role: 'staff', isActive: true }),
    Task.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  const statusCounts = Object.fromEntries(taskStatuses.map((status) => [status, 0]));
  taskCounts.forEach(({ _id, count }) => { statusCounts[_id] = count; });
  res.json({ staffCount, totalTasks: taskCounts.reduce((sum, item) => sum + item.count, 0), statusCounts });
});

router.get('/management/tasks', ...manager, async (req, res) => {
  const tasks = await Task.find()
    .populate('assignedTo', 'name email isActive')
    .populate('assignedBy', 'name email role')
    .populate('reviewedBy', 'name email role')
    .populate('statusHistory.changedBy', 'name role')
    .sort({ updatedAt: -1 })
    .limit(200)
    .lean();
  res.json(tasks);
});

router.post('/management/tasks', ...manager, async (req, res) => {
  const { assignedTo, title, description, dueDate } = req.body || {};
  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanDescription = typeof description === 'string' ? description.trim() : '';
  if (!mongoose.isValidObjectId(assignedTo)) return res.status(400).json({ message: 'Choose a valid staff member' });
  if (cleanTitle.length < 4 || cleanTitle.length > 120) {
    return res.status(400).json({ message: 'Task title must be between 4 and 120 characters' });
  }
  if (cleanDescription.length < 10 || cleanDescription.length > 3000) {
    return res.status(400).json({ message: 'Task description must be between 10 and 3000 characters' });
  }
  let parsedDueDate = null;
  if (dueDate) {
    parsedDueDate = new Date(dueDate);
    if (Number.isNaN(parsedDueDate.getTime())) return res.status(400).json({ message: 'Enter a valid due date' });
  }

  const staff = await User.findOne({ _id: assignedTo, role: 'staff', isActive: true }).select('_id');
  if (!staff) return res.status(404).json({ message: 'Active staff member not found' });
  const task = await Task.create({
    title: cleanTitle,
    description: cleanDescription,
    assignedTo: staff._id,
    assignedBy: req.user._id,
    dueDate: parsedDueDate,
    statusHistory: [{ status: 'assigned', changedBy: req.user._id }],
  });
  await writeTaskAudit({
    actor: req.user._id,
    action: 'task.assigned',
    entity: 'Task',
    entityId: String(task._id),
    details: { assignedTo: String(staff._id) },
  });
  try {
    await notify(req.app.get('io'), staff._id, 'New task assigned', task.title, null, 'task');
  } catch (error) {
    console.error('Task assignment notification failed:', error);
  }
  res.status(201).json(await Task.findById(task._id)
    .populate('assignedTo', 'name email isActive')
    .populate('assignedBy', 'name email role')
    .lean());
});

router.get('/staff/tasks', authenticate, requireRole('admin', 'senior', 'staff'), async (req, res) => {
  const filter = getStaffTaskFilter(req.user);
  const tasks = await Task.find(filter)
    .populate('assignedTo', 'name email isActive')
    .populate('assignedBy', 'name email role')
    .populate('reviewedBy', 'name email role')
    .populate('statusHistory.changedBy', 'name role')
    .sort({ updatedAt: -1 })
    .limit(200)
    .lean();
  res.json(tasks);
});

router.patch('/staff/tasks/:id', authenticate, requireRole('staff'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid task id' });
  const { status, note = '' } = req.body || {};
  if (!['in_progress', 'submitted'].includes(status)) {
    return res.status(400).json({ message: 'Staff can set a task to in progress or submit it for review' });
  }
  if (typeof note !== 'string' || note.trim().length > 1000) {
    return res.status(400).json({ message: 'Task update note must be 1000 characters or fewer' });
  }
  const task = await Task.findOne({ _id: req.params.id, ...getStaffTaskFilter(req.user) });
  if (!task) return res.status(404).json({ message: 'Assigned task not found' });
  if (!canStaffUpdateTaskStatus(task.status, status)) {
    return res.status(409).json({ message: 'This task cannot move to that status. Refresh and try again.' });
  }
  const updated = await Task.findOneAndUpdate(
    { _id: task._id, assignedTo: req.user._id, status: task.status },
    {
      $set: { status, staffNote: note.trim(), ...(status === 'in_progress' ? { reviewNote: '', reviewedBy: null, reviewedAt: null } : {}) },
      $push: { statusHistory: { status, changedBy: req.user._id, note: note.trim() } },
    },
    { new: true, runValidators: true },
  ).populate('assignedTo', 'name email isActive').populate('assignedBy', 'name email role').populate('statusHistory.changedBy', 'name role').lean();
  if (!updated) return res.status(409).json({ message: 'This task changed. Refresh and try again.' });
  await writeTaskAudit({ actor: req.user._id, action: 'task.status_changed', entity: 'Task', entityId: String(task._id), details: { status } });
  res.json(updated);
});

router.patch('/management/tasks/:id', ...manager, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid task id' });
  const { status, reviewNote = '' } = req.body || {};
  if (!['approved', 'needs_revision'].includes(status)) {
    return res.status(400).json({ message: 'Choose approve or request revision' });
  }
  if (typeof reviewNote !== 'string' || reviewNote.trim().length > 1000) {
    return res.status(400).json({ message: 'Review note must be 1000 characters or fewer' });
  }
  if (status === 'needs_revision' && reviewNote.trim().length < 5) {
    return res.status(400).json({ message: 'Add a short reason when requesting a revision' });
  }
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, status: 'submitted' },
    {
      $set: { status, reviewNote: reviewNote.trim(), reviewedBy: req.user._id, reviewedAt: new Date() },
      $push: { statusHistory: { status, changedBy: req.user._id, note: reviewNote.trim() } },
    },
    { new: true, runValidators: true },
  ).populate('assignedTo', 'name email isActive')
    .populate('assignedBy', 'name email role')
    .populate('reviewedBy', 'name email role')
    .populate('statusHistory.changedBy', 'name role')
    .lean();
  if (!task) return res.status(409).json({ message: 'Only tasks submitted for review can be approved or returned' });
  await writeTaskAudit({
    actor: req.user._id,
    action: status === 'approved' ? 'task.approved' : 'task.revision_requested',
    entity: 'Task',
    entityId: String(task._id),
    details: { status, assignedTo: String(task.assignedTo._id) },
  });
  try {
    await notify(req.app.get('io'), task.assignedTo._id, 'Task review updated', `${task.title}: ${status.replace('_', ' ')}`, null, 'task');
  } catch (error) {
    console.error('Task review notification failed:', error);
  }
  res.json(task);
});

export default router;
