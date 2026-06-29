import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Team from '@/models/Team';
import User from '@/models/User';
import Activity from '@/models/Activity';
import crypto from 'crypto';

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
    const { email, role } = body;

    if (!email) {
      return NextResponse.json(
        { error: 'Please provide email' },
        { status: 400 }
      );
    }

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

    // Find user by email
    const userToAdd = await User.findOne({ email: email.toLowerCase() });

    if (!userToAdd) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Check if user is already a member
    const isAlreadyMember = team.members.some(
      (m: any) => m.user.toString() === userToAdd._id.toString()
    );

    if (isAlreadyMember) {
      return NextResponse.json(
        { error: 'User is already a member of this team' },
        { status: 400 }
      );
    }

    // Add member to team
    team.members.push({
      user: userToAdd._id,
      role: role || 'member',
      joinedAt: new Date(),
    });

    await team.save();

    // Log activity
    await Activity.create({
      user: userId,
      team: team._id,
      action: 'added_member',
      details: `Added ${userToAdd.name} to team "${team.name}"`,
    });

    // Create notification for the new member
    const Notification = (await import('@/models/Notification')).default;
    await Notification.create({
      recipient: userToAdd._id,
      type: 'invitation',
      title: 'Team Invitation',
      message: `You have been added to the team "${team.name}"`,
      link: `/teams/${team._id}`,
    });

    const populatedTeam = await Team.findById(team._id).populate('members.user', 'name email avatar');

    return NextResponse.json(
      { message: 'Member added successfully', team: populatedTeam },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Add member error:', error);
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
    const { memberId, role } = body;

    if (!memberId || !role) {
      return NextResponse.json(
        { error: 'Please provide memberId and role' },
        { status: 400 }
      );
    }

    const team = await Team.findById(params.id);

    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    // Check if user is owner
    if (team.owner.toString() !== userId) {
      return NextResponse.json({ error: 'Only owner can change roles' }, { status: 403 });
    }

    // Find and update member role
    const memberIndex = team.members.findIndex(
      (m: any) => m.user.toString() === memberId
    );

    if (memberIndex === -1) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    // Prevent owner from changing their own role
    if (memberId === userId) {
      return NextResponse.json(
        { error: 'Cannot change your own role' },
        { status: 400 }
      );
    }

    team.members[memberIndex].role = role;
    await team.save();

    // Log activity
    await Activity.create({
      user: userId,
      team: team._id,
      action: 'updated_member_role',
      details: `Updated role of member ${memberId} to ${role}`,
    });

    const populatedTeam = await Team.findById(team._id).populate('members.user', 'name email avatar');

    return NextResponse.json(
      { message: 'Member role updated successfully', team: populatedTeam },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Update member role error:', error);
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

    const team = await Team.findById(params.id);

    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    // Check if user is owner or admin, or removing themselves
    const member = team.members.find(
      (m: any) => m.user.toString() === userId
    );

    const isSelf = memberId === userId;
    const canRemove = member && (member.role === 'owner' || member.role === 'admin');

    if (!isSelf && !canRemove) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Prevent owner from removing themselves
    if (team.owner.toString() === memberId) {
      return NextResponse.json(
        { error: 'Owner cannot be removed from team' },
        { status: 400 }
      );
    }

    // Remove member
    team.members = team.members.filter(
      (m: any) => m.user.toString() !== memberId
    );

    await team.save();

    // Log activity
    await Activity.create({
      user: userId,
      team: team._id,
      action: 'removed_member',
      details: `Removed member ${memberId} from team "${team.name}"`,
    });

    const populatedTeam = await Team.findById(team._id).populate('members.user', 'name email avatar');

    return NextResponse.json(
      { message: 'Member removed successfully', team: populatedTeam },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Remove member error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
