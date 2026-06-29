import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Comment from '@/models/Comment';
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
    const { content, task, project, mentions, parentComment } = body;

    if (!content || !task || !project) {
      return NextResponse.json(
        { error: 'Please provide content, task, and project' },
        { status: 400 }
      );
    }

    // Check if user is a member of the project
    const projectData = await Project.findById(project);
    const isMember = projectData?.members.some(
      (m: any) => m.toString() === userId
    ) || projectData?.owner.toString() === userId;

    if (!isMember) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Create comment
    const comment = await Comment.create({
      content,
      task,
      project,
      author: userId,
      mentions: mentions || [],
      parentComment,
    });

    // Log activity
    await Activity.create({
      user: userId,
      project,
      task,
      action: 'added_comment',
      details: `Added comment to task`,
    });

    // Send notifications to mentions
    if (mentions && mentions.length > 0) {
      for (const mentionId of mentions) {
        if (mentionId !== userId) {
          await Notification.create({
            recipient: mentionId,
            type: 'mention',
            title: 'You were mentioned',
            message: `You were mentioned in a comment`,
            link: `/projects/${project}/tasks/${task}`,
            relatedTask: task,
            relatedProject: project,
            relatedComment: comment._id,
          });
        }
      }
    }

    // Send notification to task assignees
    const taskData = await Task.findById(task).populate('assignees');
    if (taskData?.assignees) {
      for (const assignee of taskData.assignees) {
        if (assignee._id.toString() !== userId) {
          await Notification.create({
            recipient: assignee._id,
            type: 'comment',
            title: 'New Comment',
            message: `A new comment was added to a task you're assigned to`,
            link: `/projects/${project}/tasks/${task}`,
            relatedTask: task,
            relatedProject: project,
            relatedComment: comment._id,
          });
        }
      }
    }

    const populatedComment = await Comment.findById(comment._id)
      .populate('author', 'name email avatar')
      .populate('mentions', 'name email avatar');

    return NextResponse.json(
      { message: 'Comment created successfully', comment: populatedComment },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Create comment error:', error);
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
    const taskId = searchParams.get('task');
    const projectId = searchParams.get('project');

    const query: any = {};
    if (taskId) query.task = taskId;
    if (projectId) query.project = projectId;

    const comments = await Comment.find(query)
      .populate('author', 'name email avatar')
      .populate('mentions', 'name email avatar')
      .populate('parentComment')
      .sort({ createdAt: -1 });

    return NextResponse.json({ comments }, { status: 200 });
  } catch (error: any) {
    console.error('Get comments error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
