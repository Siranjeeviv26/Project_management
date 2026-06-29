import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Project from '@/models/Project';
import Task from '@/models/Task';
import Activity from '@/models/Activity';
import Team from '@/models/Team';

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

    const project = await Project.findById(params.id)
      .populate('team', 'name')
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar');

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Check if user is a member
    const isMember = project.members.some(
      (m: any) => m._id.toString() === userId
    ) || project.owner._id.toString() === userId;

    if (!isMember) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Get all tasks for the project
    const tasks = await Task.find({ project: params.id })
      .populate('assignees', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    // Calculate project progress
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t: any) => t.status === 'completed').length;
    const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    // Get task statistics by status
    const todoTasks = tasks.filter((t: any) => t.status === 'todo');
    const inProgressTasks = tasks.filter((t: any) => t.status === 'in-progress');
    const reviewTasks = tasks.filter((t: any) => t.status === 'review');

    // Get task statistics by priority
    const lowPriority = tasks.filter((t: any) => t.priority === 'low');
    const mediumPriority = tasks.filter((t: any) => t.priority === 'medium');
    const highPriority = tasks.filter((t: any) => t.priority === 'high');
    const urgentPriority = tasks.filter((t: any) => t.priority === 'urgent');

    // Get team information
    const team = await Team.findById(project.team).populate('members.user', 'name email avatar');

    // Get recent activities
    const activities = await Activity.find({ project: params.id })
      .populate('user', 'name email avatar')
      .sort({ createdAt: -1 })
      .limit(20);

    // Get overdue tasks
    const now = new Date();
    const overdueTasks = tasks.filter(
      (t: any) => t.dueDate && t.dueDate < now && t.status !== 'completed'
    );

    return NextResponse.json(
      {
        project,
        statistics: {
          totalTasks,
          completedTasks,
          progress,
          todo: todoTasks.length,
          inProgress: inProgressTasks.length,
          review: reviewTasks.length,
          lowPriority: lowPriority.length,
          mediumPriority: mediumPriority.length,
          highPriority: highPriority.length,
          urgentPriority: urgentPriority.length,
          overdue: overdueTasks.length,
        },
        tasks: {
          all: tasks,
          todo: todoTasks,
          inProgress: inProgressTasks,
          review: reviewTasks,
          completed: tasks.filter((t: any) => t.status === 'completed'),
          overdue: overdueTasks,
        },
        team,
        activities,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Get project dashboard error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
