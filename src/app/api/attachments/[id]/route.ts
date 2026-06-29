import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Attachment from '@/models/Attachment';
import Project from '@/models/Project';
import { unlink } from 'fs/promises';
import path from 'path';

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

    const attachment = await Attachment.findById(params.id);

    if (!attachment) {
      return NextResponse.json({ error: 'Attachment not found' }, { status: 404 });
    }

    // Check if user is a member of the project
    const project = await Project.findById(attachment.project);
    const isMember = project?.members.some(
      (m: any) => m.toString() === userId
    ) || project?.owner.toString() === userId;

    if (!isMember) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Delete file from filesystem
    const filePath = path.join(process.cwd(), 'public', 'uploads', attachment.filename);
    try {
      await unlink(filePath);
    } catch (error) {
      console.error('Error deleting file:', error);
    }

    // Delete attachment record
    await Attachment.findByIdAndDelete(params.id);

    return NextResponse.json(
      { message: 'Attachment deleted successfully' },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Delete attachment error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
