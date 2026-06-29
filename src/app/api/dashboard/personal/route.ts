import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Task from '@/models/Task';
import Project from '@/models/Project';

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const userId = request.headers.get('x-user-id');
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get assigned tasks
    const assignedTasks = await Task.find({
      assignees: userId,
    })
      .populate('project', 'name color')
      .populate('assignees', 'name email avatar')
      .sort({ dueDate: 1 });

    // Get pending tasks (not completed)
    const pendingTasks = assignedTasks.filter(
      (task: any) => task.status !== 'completed'
    );

    // Get completed tasks
    const completedTasks = assignedTasks.filter(
      (task: any) => task.status === 'completed'
    );

    // Get upcoming deadlines (tasks due in next 7 days)
    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const upcomingDeadlines = assignedTasks.filter(
      (task: any) =>
        task.dueDate &&
        task.dueDate >= now &&
        task.dueDate <= nextWeek &&
        task.status !== 'completed'
    );

    // Get task statistics by status
    const todoTasks = assignedTasks.filter((task: any) => task.status === 'todo');
    const inProgressTasks = assignedTasks.filter(
      (task: any) => task.status === 'in-progress'
    );
    const reviewTasks = assignedTasks.filter((task: any) => task.status === 'review');

    // Get projects user is involved in
    const projects = await Project.find({
      $or: [
        { owner: userId },
        { members: userId },
      ],
    })
      .populate('team', 'name')
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar')
      .sort({ updatedAt: -1 });

    return NextResponse.json(
      {
        statistics: {
          totalAssigned: assignedTasks.length,
          pending: pendingTasks.length,
          completed: completedTasks.length,
          todo: todoTasks.length,
          inProgress: inProgressTasks.length,
          review: reviewTasks.length,
          upcomingDeadlines: upcomingDeadlines.length,
        },
        tasks: {
          assigned: assignedTasks,
          pending: pendingTasks,
          completed: completedTasks,
          upcomingDeadlines,
        },
        projects,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Get personal dashboard error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
