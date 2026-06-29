import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Project from '@/models/Project';
import Task from '@/models/Task';

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const userId = request.headers.get('x-user-id');
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');
    const type = searchParams.get('type') || 'all';

    if (!query) {
      return NextResponse.json(
        { error: 'Please provide search query' },
        { status: 400 }
      );
    }

    const results: any = {
      projects: [],
      tasks: [],
    };

    // Search projects
    if (type === 'all' || type === 'projects') {
      const projects = await Project.find({
        $and: [
          {
            $or: [
              { owner: userId },
              { members: userId },
            ],
          },
          {
            $or: [
              { name: { $regex: query, $options: 'i' } },
              { description: { $regex: query, $options: 'i' } },
            ],
          },
        ],
      })
        .populate('team', 'name')
        .populate('owner', 'name email avatar')
        .populate('members', 'name email avatar')
        .sort({ updatedAt: -1 })
        .limit(20);

      results.projects = projects;
    }

    // Search tasks
    if (type === 'all' || type === 'tasks') {
      const tasks = await Task.find({
        $and: [
          {
            $or: [
              { assignees: userId },
              { createdBy: userId },
            ],
          },
          {
            $or: [
              { title: { $regex: query, $options: 'i' } },
              { description: { $regex: query, $options: 'i' } },
              { labels: { $regex: query, $options: 'i' } },
            ],
          },
        ],
      })
        .populate('project', 'name color')
        .populate('assignees', 'name email avatar')
        .populate('createdBy', 'name email avatar')
        .sort({ updatedAt: -1 })
        .limit(50);

      results.tasks = tasks;
    }

    return NextResponse.json({ results }, { status: 200 });
  } catch (error: any) {
    console.error('Search error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
