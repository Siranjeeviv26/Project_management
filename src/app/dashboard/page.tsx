'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface DashboardProject {
  _id: string;
  name: string;
  description?: string;
  color?: string;
}

interface DashboardTask {
  _id: string;
  title: string;
  dueDate?: string;
  project?: DashboardProject;
}

interface DashboardData {
  statistics?: {
    totalAssigned?: number;
    pending?: number;
    completed?: number;
    upcomingDeadlines?: number;
  };
  tasks?: {
    upcomingDeadlines?: DashboardTask[];
  };
  projects?: DashboardProject[];
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const token = localStorage.getItem('auth-token');
        if (!token) {
          window.location.href = '/login';
          return;
        }

        const response = await fetch('/api/dashboard/personal', {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        if (response.status === 401) {
          localStorage.removeItem('auth-token');
          localStorage.removeItem('user');
          window.location.href = '/login';
          return;
        }
        const data = await response.json();
        setData(data);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-900">Project Management Tool</h1>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.push('/teams')}
                className="text-gray-700 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
              >
                Teams
              </button>
              <button
                onClick={() => router.push('/projects')}
                className="text-gray-700 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
              >
                Projects
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem('auth-token');
                  localStorage.removeItem('user');
                  window.location.href = '/login';
                }}
                className="text-red-600 hover:text-red-700 px-3 py-2 rounded-md text-sm font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900">Personal Dashboard</h2>
          <p className="mt-1 text-sm text-gray-600">Overview of your tasks and projects</p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-500">Total Assigned</div>
            <div className="mt-2 text-3xl font-bold text-gray-900">{data?.statistics?.totalAssigned || 0}</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-500">Pending</div>
            <div className="mt-2 text-3xl font-bold text-yellow-600">{data?.statistics?.pending || 0}</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-500">Completed</div>
            <div className="mt-2 text-3xl font-bold text-green-600">{data?.statistics?.completed || 0}</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-500">Upcoming Deadlines</div>
            <div className="mt-2 text-3xl font-bold text-red-600">{data?.statistics?.upcomingDeadlines || 0}</div>
          </div>
        </div>

        {/* Recent Projects */}
        <div className="bg-white rounded-lg shadow mb-8">
          <div className="px-6 py-4 border-b">
            <h3 className="text-lg font-medium text-gray-900">Your Projects</h3>
          </div>
          <div className="px-6 py-4">
            {data?.projects?.length === 0 ? (
              <p className="text-gray-500 text-sm">No projects yet. Create a team first!</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {data?.projects?.map((project) => (
                  <div
                    key={project._id}
                    onClick={() => router.push(`/projects/${project._id}`)}
                    className="border rounded-lg p-4 hover:shadow-md cursor-pointer transition-shadow"
                  >
                    <div className="flex items-center mb-2">
                      <div
                        className="w-4 h-4 rounded-full mr-2"
                        style={{ backgroundColor: project.color }}
                      ></div>
                      <h4 className="font-medium text-gray-900">{project.name}</h4>
                    </div>
                    <p className="text-sm text-gray-500 line-clamp-2">{project.description || 'No description'}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Upcoming Deadlines */}
        {data?.tasks?.upcomingDeadlines?.length > 0 && (
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b">
              <h3 className="text-lg font-medium text-gray-900">Upcoming Deadlines</h3>
            </div>
            <div className="px-6 py-4">
              <div className="space-y-3">
                {data.tasks.upcomingDeadlines.map((task) => (
                  <div
                    key={task._id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"
                    onClick={() => router.push(`/projects/${task.project._id}`)}
                  >
                    <div>
                      <h4 className="font-medium text-gray-900">{task.title}</h4>
                      <p className="text-sm text-gray-500">{task.project?.name}</p>
                    </div>
                    <div className="text-sm text-red-600">
                      {new Date(task.dueDate).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
