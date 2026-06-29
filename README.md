# Project Management Tool

A modern, full-stack project management application built with Next.js, TypeScript, Tailwind CSS, and MongoDB. This application helps teams manage projects, tasks, and collaboration efficiently.

## Features

### Core Features
- **Authentication Module**
  - User Registration
  - Login/Logout
  - Forgot Password
  - Reset Password
  - Protected Routes

- **Team Management**
  - Create Teams
  - Invite Members
  - Remove Members
  - Assign Team Roles (Owner, Admin, Member, Viewer)
  - Manage Team Access

- **Project Management**
  - Create/Edit/Delete Projects
  - Archive Projects
  - Assign Team Members
  - Project Overview Dashboard
  - Color-coded projects

- **Task Management**
  - Create/Edit/Delete Tasks
  - Assign Tasks
  - Set Priority Levels (Low, Medium, High, Urgent)
  - Set Due Dates
  - Update Task Status
  - Task Labels/Tags
  - Progress Tracking

- **Kanban Board**
  - Drag-and-drop interface
  - Move tasks between columns
  - Update task status through drag and drop
  - View task details directly from the board

- **Task Details**
  - Description
  - Assignees
  - Due Dates
  - Priority Levels
  - Labels/Tags
  - Progress Tracking

- **Comments & Discussions**
  - Task Comments
  - Team Discussions
  - User Mentions
  - Comment History

- **File Attachments**
  - Upload Attachments
  - View Attachments
  - Download Attachments
  - Delete Attachments
  - Support for Images, PDFs, Documents

- **Dashboard**
  - Personal Dashboard with assigned tasks
  - Pending/Completed tasks overview
  - Upcoming deadlines
  - Project Dashboard with progress tracking
  - Team member overview
  - Task statistics
  - Recent activities

- **Notifications**
  - Task Assignment notifications
  - Task Update notifications
  - Comment notifications
  - Due Date reminders
  - Project invitations

- **Activity Logs**
  - Track all important actions
  - Project Created/Updated/Deleted
  - Task Created/Updated/Deleted
  - Task Moved
  - Member Added/Removed
  - Comment Added
  - View activity history

- **Search & Filters**
  - Search Projects
  - Search Tasks
  - Filter by Status
  - Filter by Priority
  - Filter by Assignee
  - Filter by Due Date

## Technology Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS 4
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT (JSON Web Tokens)
- **Drag & Drop**: @dnd-kit
- **Date Handling**: date-fns
- **Charts**: Recharts
- **Icons**: Lucide React
- **Utilities**: clsx, tailwind-merge

## Prerequisites

- Node.js 18+ installed
- MongoDB installed and running locally or MongoDB Atlas connection string
- npm or yarn package manager

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd project-management-tool
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
Create a `.env.local` file in the root directory with the following variables:

```env
MONGODB_URI=mongodb://localhost:27017/project-management
NEXTAUTH_SECRET=your-secret-key-here-change-in-production
NEXTAUTH_URL=http://localhost:3000
JWT_SECRET=your-jwt-secret-here-change-in-production
```

**Important**: Change the secret keys in production!

4. Start MongoDB:
```bash
# If using local MongoDB
mongod

# Or ensure your MongoDB Atlas connection is active
```

5. Run the development server:
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser

## Project Structure

```
project-management-tool/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/          # Authentication endpoints
│   │   │   ├── teams/         # Team management endpoints
│   │   │   ├── projects/      # Project management endpoints
│   │   │   ├── tasks/         # Task management endpoints
│   │   │   ├── comments/      # Comments endpoints
│   │   │   ├── attachments/   # File attachments endpoints
│   │   │   ├── notifications/ # Notifications endpoints
│   │   │   ├── activities/    # Activity logs endpoints
│   │   │   ├── dashboard/     # Dashboard data endpoints
│   │   │   └── search/        # Search endpoints
│   │   ├── dashboard/         # Dashboard page
│   │   ├── teams/             # Teams pages
│   │   ├── projects/          # Projects pages
│   │   ├── login/             # Login page
│   │   ├── register/          # Registration page
│   │   ├── forgot-password/   # Forgot password page
│   │   ├── layout.tsx         # Root layout
│   │   └── page.tsx           # Home page (redirects to dashboard)
│   ├── lib/
│   │   ├── mongodb.ts         # MongoDB connection
│   │   ├── auth.ts            # Authentication utilities
│   │   └── utils.ts           # Utility functions
│   ├── models/
│   │   ├── User.ts            # User model
│   │   ├── Team.ts            # Team model
│   │   ├── Project.ts         # Project model
│   │   ├── Task.ts            # Task model
│   │   ├── Comment.ts         # Comment model
│   │   ├── Attachment.ts      # Attachment model
│   │   ├── Notification.ts    # Notification model
│   │   └── Activity.ts        # Activity model
│   └── middleware.ts          # Authentication middleware
├── public/
│   └── uploads/               # File upload directory (auto-created)
├── .env.local                 # Environment variables
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── next.config.ts
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password

### Teams
- `GET /api/teams` - Get all teams for user
- `POST /api/teams` - Create a new team
- `GET /api/teams/[id]` - Get team details
- `PUT /api/teams/[id]` - Update team
- `DELETE /api/teams/[id]` - Delete team
- `POST /api/teams/[id]/members` - Add member to team
- `PUT /api/teams/[id]/members` - Update member role
- `DELETE /api/teams/[id]/members` - Remove member from team

### Projects
- `GET /api/projects` - Get all projects for user
- `POST /api/projects` - Create a new project
- `GET /api/projects/[id]` - Get project details
- `PUT /api/projects/[id]` - Update project
- `DELETE /api/projects/[id]` - Delete project
- `POST /api/projects/[id]/members` - Add member to project
- `DELETE /api/projects/[id]/members` - Remove member from project

### Tasks
- `GET /api/tasks` - Get tasks (with filters)
- `POST /api/tasks` - Create a new task
- `GET /api/tasks/[id]` - Get task details
- `PUT /api/tasks/[id]` - Update task
- `DELETE /api/tasks/[id]` - Delete task
- `POST /api/tasks/reorder` - Reorder tasks (Kanban)

### Comments
- `GET /api/comments` - Get comments (with filters)
- `POST /api/comments` - Create a new comment

### Attachments
- `GET /api/attachments` - Get attachments (with filters)
- `POST /api/attachments` - Upload file
- `DELETE /api/attachments/[id]` - Delete attachment

### Notifications
- `GET /api/notifications` - Get user notifications
- `PATCH /api/notifications/[id]` - Mark notification as read
- `DELETE /api/notifications/[id]` - Delete notification

### Activities
- `GET /api/activities` - Get activity logs (with filters)

### Dashboard
- `GET /api/dashboard/personal` - Get personal dashboard data
- `GET /api/dashboard/project/[id]` - Get project dashboard data

### Search
- `GET /api/search` - Search projects and tasks

## Usage

1. **Register**: Create an account on the registration page
2. **Create Team**: After logging in, create your first team
3. **Create Project**: Create a project within your team
4. **Add Tasks**: Create tasks and assign them to team members
5. **Kanban Board**: Use the drag-and-drop Kanban board to manage task progress
6. **Collaborate**: Add comments, upload files, and track activities

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import project in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

### Other Platforms

Build the application:
```bash
npm run build
```

Start the production server:
```bash
npm start
```

## Security Considerations

- Change all secret keys in production
- Use HTTPS in production
- Implement rate limiting for API endpoints
- Add input validation and sanitization
- Use MongoDB Atlas for production database
- Implement proper error handling
- Add CORS configuration if needed

## Future Enhancements (Bonus Features)

- Dark Mode
- Calendar View
- Gantt Chart View
- Real-Time Notifications (WebSockets)
- Real-Time Collaboration
- Task Templates
- Recurring Tasks
- Time Tracking
- Export Reports (PDF/CSV)
- Email Notifications
- Project Archive & Restore
- Enhanced Mobile Responsive Design

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License.

## Support

For support, please open an issue in the repository or contact the development team.
