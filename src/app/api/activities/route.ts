import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Activity from '@/models/Activity';

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const userId = request.headers.get('x-user-id');
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('project');
    const taskId = searchParams.get('task');
    const teamId = searchParams.get('team');
    const limit = parseInt(searchParams.get('limit') || '50');

    const query: any = {};
    if (projectId) query.project = projectId;
    if (taskId) query.task = taskId;
    if (teamId) query.team = teamId;

    const activities = await Activity.find(query)
      .populate('user', 'name email avatar')
      .sort({ createdAt: -1 })
      .limit(limit);

    return NextResponse.json({ activities }, { status: 200 });
  } catch (error: any) {
    console.error('Get activities error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
