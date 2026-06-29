import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Task from '@/models/Task';
import Project from '@/models/Project';
import Activity from '@/models/Activity';

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const userId = request.headers.get('x-user-id');
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { tasks } = body;

    if (!tasks || !Array.isArray(tasks)) {
      return NextResponse.json(
        { error: 'Please provide tasks array' },
        { status: 400 }
      );
    }

    // Get the project ID from the first task
    const firstTask = await Task.findById(tasks[0].id);
    if (!firstTask) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    // Check if user is a member of the project
    const project = await Project.findById(firstTask.project);
    const isMember = project?.members.some(
      (m: any) => m.toString() === userId
    ) || project?.owner.toString() === userId;

    if (!isMember) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Update all tasks with new order and status
    const updatePromises = tasks.map(async (taskData: any) => {
      const task = await Task.findById(taskData.id);
      if (task) {
        task.order = taskData.order;
        task.status = taskData.status;
        await task.save();
      }
    });

    await Promise.all(updatePromises);

    // Log activity
    await Activity.create({
      user: userId,
      project: firstTask.project,
      action: 'reordered_tasks',
      details: 'Reordered tasks in Kanban board',
    });

    return NextResponse.json(
      { message: 'Tasks reordered successfully' },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Reorder tasks error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
