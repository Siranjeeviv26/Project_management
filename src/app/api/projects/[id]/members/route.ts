import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Project from '@/models/Project';
import Team from '@/models/Team';
import Activity from '@/models/Activity';

export async function POST(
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
    const { memberId } = body;

    if (!memberId) {
      return NextResponse.json(
        { error: 'Please provide memberId' },
        { status: 400 }
      );
    }

    const project = await Project.findById(params.id);

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Check if user is owner
    if (project.owner.toString() !== userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Check if member is already in project
    const isAlreadyMember = project.members.some(
      (m: any) => m.toString() === memberId
    );

    if (isAlreadyMember) {
      return NextResponse.json(
        { error: 'Member is already in this project' },
        { status: 400 }
      );
    }

    // Add member to project
    project.members.push(memberId);
    await project.save();

    // Log activity
    await Activity.create({
      user: userId,
      project: project._id,
      team: project.team,
      action: 'added_project_member',
      details: `Added member to project "${project.name}"`,
    });

    const populatedProject = await Project.findById(project._id)
      .populate('team', 'name')
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar');

    return NextResponse.json(
      { message: 'Member added successfully', project: populatedProject },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Add project member error:', error);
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

    const { searchParams } = new URL(request.url);
    const memberId = searchParams.get('memberId');

    if (!memberId) {
      return NextResponse.json(
        { error: 'Please provide memberId' },
        { status: 400 }
      );
    }

    const project = await Project.findById(params.id);

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Check if user is owner
    if (project.owner.toString() !== userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Prevent removing owner
    if (project.owner.toString() === memberId) {
      return NextResponse.json(
        { error: 'Cannot remove owner from project' },
        { status: 400 }
      );
    }

    // Remove member
    project.members = project.members.filter(
      (m: any) => m.toString() !== memberId
    );

    await project.save();

    // Log activity
    await Activity.create({
      user: userId,
      project: project._id,
      team: project.team,
      action: 'removed_project_member',
      details: `Removed member from project "${project.name}"`,
    });

    const populatedProject = await Project.findById(project._id)
      .populate('team', 'name')
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar');

    return NextResponse.json(
      { message: 'Member removed successfully', project: populatedProject },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Remove project member error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
