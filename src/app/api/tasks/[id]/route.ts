import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Task from '@/models/Task';
import Project from '@/models/Project';
import Activity from '@/models/Activity';
import Notification from '@/models/Notification';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();

    const userId = request.headers.get('x-user-id');
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const task = await Task.findById(params.id)
      .populate('project', 'name')
      .populate('assignees', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    // Check if user is assigned to task or is a member of the project
    const project = await Project.findById(task.project);
    const isMember = project?.members.some(
      (m: any) => m.toString() === userId
    ) || project?.owner.toString() === userId;

    const isAssignee = task.assignees.some(
      (a: any) => a._id.toString() === userId
    );

    if (!isMember && !isAssignee) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json({ task }, { status: 200 });
  } catch (error: any) {
    console.error('Get task error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();

    const userId = request.headers.get('x-user-id');
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { title, description, assignees, status, priority, dueDate, labels, progress } = body;

    const task = await Task.findById(params.id);

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    // Check if user is assigned to task or is a member of the project
    const project = await Project.findById(task.project);
    const isMember = project?.members.some(
      (m: any) => m.toString() === userId
    ) || project?.owner.toString() === userId;

    const isAssignee = task.assignees.some(
      (a: any) => a.toString() === userId
    );

    if (!isMember && !isAssignee) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Track status change for notification
    const oldStatus = task.status;
    const statusChanged = status && status !== oldStatus;

    // Update task
    if (title) task.title = title;
    if (description !== undefined) task.description = description;
    if (assignees) task.assignees = assignees;
    if (status) task.status = status;
    if (priority) task.priority = priority;
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (labels) task.labels = labels;
    if (progress !== undefined) task.progress = progress;

    await task.save();

    // Log activity
    await Activity.create({
      user: userId,
      project: task.project,
      task: task._id,
      action: 'updated_task',
      details: `Updated task "${task.title}"`,
    });

    // Send notification if status changed
    if (statusChanged) {
      for (const assigneeId of task.assignees) {
        if (assigneeId.toString() !== userId) {
          await Notification.create({
            recipient: assigneeId,
            type: 'task_update',
            title: 'Task Status Updated',
            message: `Task "${task.title}" status changed to ${status}`,
            link: `/projects/${task.project}/tasks/${task._id}`,
            relatedTask: task._id,
            relatedProject: task.project,
          });
        }
      }
    }

    const populatedTask = await Task.findById(task._id)
      .populate('project', 'name')
      .populate('assignees', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    return NextResponse.json(
      { message: 'Task updated successfully', task: populatedTask },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Update task error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();

    const userId = request.headers.get('x-user-id');
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const task = await Task.findById(params.id);

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    // Check if user is creator or project owner
    const project = await Project.findById(task.project);
    const isCreator = task.createdBy.toString() === userId;
    const isProjectOwner = project?.owner.toString() === userId;

    if (!isCreator && !isProjectOwner) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await Task.findByIdAndDelete(params.id);

    // Log activity
    await Activity.create({
      user: userId,
      project: task.project,
      action: 'deleted_task',
      details: `Deleted task "${task.title}"`,
    });

    return NextResponse.json(
      { message: 'Task deleted successfully' },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Delete task error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
