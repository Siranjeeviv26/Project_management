import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Team from '@/models/Team';
import Activity from '@/models/Activity';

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

    const team = await Team.findById(params.id)
      .populate('members.user', 'name email avatar')
      .populate('owner', 'name email avatar');

    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    // Check if user is a member
    const isMember = team.members.some(
      (member: any) => member.user._id.toString() === userId
    );

    if (!isMember) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json({ team }, { status: 200 });
  } catch (error: any) {
    console.error('Get team error:', error);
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
    const { name, description, avatar } = body;

    const team = await Team.findById(params.id);

    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    // Check if user is owner or admin
    const member = team.members.find(
      (m: any) => m.user.toString() === userId
    );

    if (!member || (member.role !== 'owner' && member.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Update team
    if (name) team.name = name;
    if (description !== undefined) team.description = description;
    if (avatar !== undefined) team.avatar = avatar;

    await team.save();

    // Log activity
    await Activity.create({
      user: userId,
      team: team._id,
      action: 'updated_team',
      details: `Updated team "${team.name}"`,
    });

    const populatedTeam = await Team.findById(team._id).populate('members.user', 'name email avatar');

    return NextResponse.json(
      { message: 'Team updated successfully', team: populatedTeam },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Update team error:', error);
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

    const team = await Team.findById(params.id);

    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    // Only owner can delete team
    if (team.owner.toString() !== userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await Team.findByIdAndDelete(params.id);

    // Log activity
    await Activity.create({
      user: userId,
      action: 'deleted_team',
      details: `Deleted team "${team.name}"`,
    });

    return NextResponse.json(
      { message: 'Team deleted successfully' },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Delete team error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
