import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Project from '@/models/Project';
import Team from '@/models/Team';
import Activity from '@/models/Activity';

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const userId = request.headers.get('x-user-id');
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, description, team, color, startDate, endDate } = body;

    if (!name || !team) {
      return NextResponse.json(
        { error: 'Please provide name and team' },
        { status: 400 }
      );
    }

    // Check if user is a member of the team
    const teamData = await Team.findById(team);
    if (!teamData) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    const isMember = teamData.members.some(
      (m: any) => m.user.toString() === userId
    );

    if (!isMember) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Create project
    const project = await Project.create({
      name,
      description,
      team,
      owner: userId,
      members: [userId],
      color,
      startDate,
      endDate,
    });

    // Log activity
    await Activity.create({
      user: userId,
      project: project._id,
      team,
      action: 'created_project',
      details: `Created project "${name}"`,
    });

    // Populate project data
    const populatedProject = await Project.findById(project._id)
      .populate('team', 'name')
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar');

    return NextResponse.json(
      { message: 'Project created successfully', project: populatedProject },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Create project error:', error);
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
    const teamId = searchParams.get('team');
    const status = searchParams.get('status');

    // Build query
    const query: any = {
      $or: [
        { owner: userId },
        { members: userId },
      ],
    };

    if (teamId) {
      query.team = teamId;
    }

    if (status) {
      query.status = status;
    }

    const projects = await Project.find(query)
      .populate('team', 'name')
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar')
      .sort({ createdAt: -1 });

    return NextResponse.json({ projects }, { status: 200 });
  } catch (error: any) {
    console.error('Get projects error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
