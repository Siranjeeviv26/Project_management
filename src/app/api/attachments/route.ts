import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Attachment from '@/models/Attachment';
import Project from '@/models/Project';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const userId = request.headers.get('x-user-id');
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const projectId = formData.get('project') as string;
    const taskId = formData.get('task') as string;

    if (!file || !projectId) {
      return NextResponse.json(
        { error: 'Please provide file and project' },
        { status: 400 }
      );
    }

    // Check if user is a member of the project
    const project = await Project.findById(projectId);
    const isMember = project?.members.some(
      (m: any) => m.toString() === userId
    ) || project?.owner.toString() === userId;

    if (!isMember) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadsDir, { recursive: true });

    // Generate unique filename
    const fileExtension = path.extname(file.name);
    const uniqueFilename = `${uuidv4()}${fileExtension}`;
    const filePath = path.join(uploadsDir, uniqueFilename);

    // Save file
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filePath, buffer);

    // Create attachment record
    const attachment = await Attachment.create({
      filename: uniqueFilename,
      originalName: file.name,
      mimeType: file.type,
      size: file.size,
      url: `/uploads/${uniqueFilename}`,
      task: taskId || undefined,
      project: projectId,
      uploadedBy: userId,
    });

    const populatedAttachment = await Attachment.findById(attachment._id)
      .populate('uploadedBy', 'name email avatar')
      .populate('task', 'title');

    return NextResponse.json(
      { message: 'File uploaded successfully', attachment: populatedAttachment },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Upload attachment error:', error);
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
    const taskId = searchParams.get('task');

    const query: any = {};
    if (projectId) query.project = projectId;
    if (taskId) query.task = taskId;

    const attachments = await Attachment.find(query)
      .populate('uploadedBy', 'name email avatar')
      .populate('task', 'title')
      .sort({ createdAt: -1 });

    return NextResponse.json({ attachments }, { status: 200 });
  } catch (error: any) {
    console.error('Get attachments error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
