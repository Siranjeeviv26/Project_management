import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Team from '@/models/Team';
import User from '@/models/User';
import Activity from '@/models/Activity';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const userId = request.headers.get('x-user-id');
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, description, avatar } = body;

    if (!name) {
      return NextResponse.json(
        { error: 'Please provide team name' },
        { status: 400 }
      );
    }

    // Create team with owner as first member
    const team = await Team.create({
      name,
      description,
      avatar,
      owner: userId,
      members: [
        {
          user: userId,
          role: 'owner',
          joinedAt: new Date(),
        },
      ],
    });

    // Log activity
    await Activity.create({
      user: userId,
      team: team._id,
      action: 'created_team',
      details: `Created team "${name}"`,
    });

    // Populate team data
    const populatedTeam = await Team.findById(team._id).populate('members.user', 'name email avatar');

    return NextResponse.json(
      { message: 'Team created successfully', team: populatedTeam },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Create team error:', error);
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

    // Get all teams where user is a member
    const teams = await Team.find({
      'members.user': userId,
    }).populate('members.user', 'name email avatar').populate('owner', 'name email avatar');

    return NextResponse.json({ teams }, { status: 200 });
  } catch (error: any) {
    console.error('Get teams error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
