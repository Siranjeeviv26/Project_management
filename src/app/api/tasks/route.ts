import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Task from '@/models/Task';
import Project from '@/models/Project';
import Activity from '@/models/Activity';
import Notification from '@/models/Notification';

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const userId = request.headers.get('x-user-id');
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { title, description, project, assignees, priority, dueDate, labels } = body;

    if (!title || !project) {
      return NextResponse.json(
        { error: 'Please provide title and project' },
        { status: 400 }
      );
    }

    // Check if user is a member of the project
    const projectData = await Project.findById(project);
    if (!projectData) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const isMember = projectData.members.some(
      (m: any) => m.toString() === userId
    ) || projectData.owner.toString() === userId;

    if (!isMember) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Get the highest order for this project
    const highestOrder = await Task.findOne({ project }).sort({ order: -1 });
    const newOrder = highestOrder ? highestOrder.order + 1 : 0;

    // Create task
    const task = await Task.create({
      title,
      description,
      project,
      assignees: assignees || [userId],
      priority: priority || 'medium',
      dueDate,
      labels: labels || [],
      createdBy: userId,
      order: newOrder,
    });

    // Log activity
    await Activity.create({
      user: userId,
      project,
      task: task._id,
      action: 'created_task',
      details: `Created task "${title}"`,
    });

    // Send notifications to assignees
    if (assignees && assignees.length > 0) {
      for (const assigneeId of assignees) {
        if (assigneeId !== userId) {
          await Notification.create({
            recipient: assigneeId,
            type: 'task_assignment',
            title: 'New Task Assignment',
            message: `You have been assigned to task "${title}"`,
            link: `/projects/${project}/tasks/${task._id}`,
            relatedTask: task._id,
            relatedProject: project,
          });
        }
      }
    }

    // Populate task data
    const populatedTask = await Task.findById(task._id)
      .populate('project', 'name')
      .populate('assignees', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    return NextResponse.json(
      { message: 'Task created successfully', task: populatedTask },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Create task error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const userId = request.headers.get('x-user-id');
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('project');
    const status = searchParams.get('status');
    const priority = searchParams.get('priority');
    const assignee = searchParams.get('assignee');

    // Build query
    const query: any = {};

    if (projectId) {
      query.project = projectId;
    }

    if (status) {
      query.status = status;
    }

    if (priority) {
      query.priority = priority;
    }

    if (assignee) {
      query.assignees = assignee;
    }

    const tasks = await Task.find(query)
      .populate('project', 'name')
      .populate('assignees', 'name email avatar')
      .populate('createdBy', 'name email avatar')
      .sort({ order: 1 });

    return NextResponse.json({ tasks }, { status: 200 });
  } catch (error: any) {
    console.error('Get tasks error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
