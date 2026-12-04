import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import {
  createBrowserRouter,
  RouterProvider,
  Navigate,
} from 'react-router-dom';
import ProtectedRoute from './features/auth/ProtectedRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import SkillsPage from './pages/SkillsPage';
import SkillGroupsPage from './pages/SkillGroupsPage';
import ProjectsPage from './pages/ProjectsPage';
import ExperiencePage from './pages/ExperiencePage';
import EducationPage from './pages/EducationPage';
import ResumeEditorPage from './pages/ResumeEditorPage';
import AccountPage from './pages/AccountPage';
import TrashPage from './pages/TrashPage';
import LibraryPage from './pages/LibraryPage';
import CollectionTab from './pages/CollectionTab';
import StarterRedirect from './pages/StarterRedirect';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/signup', element: <SignupPage /> },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <Layout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'library', element: <LibraryPage /> },
      { path: 'library/personal-details', element: <ProfilePage /> },
      { path: 'library/summary', element: <StarterRedirect templateType="summary" label="Summary" /> },
      { path: 'library/skills', element: <StarterRedirect templateType="skills" label="Skills" /> },
      { path: 'library/skill-groups', element: <Navigate to="/library/skills" replace /> },
      { path: 'library/projects', element: <StarterRedirect templateType="projects" label="Projects" /> },
      { path: 'library/experience', element: <StarterRedirect templateType="experience" label="Experience" /> },
      { path: 'library/education', element: <StarterRedirect templateType="education" label="Education" /> },
      { path: 'library/c/:id', element: <CollectionTab /> },
      { path: 'personal-details', element: <Navigate to="/library/personal-details" replace /> },
      { path: 'profile', element: <Navigate to="/library/personal-details" replace /> },
      { path: 'skills', element: <Navigate to="/library/skills" replace /> },
      { path: 'skill-groups', element: <Navigate to="/library/skill-groups" replace /> },
      { path: 'projects', element: <Navigate to="/library/projects" replace /> },
      { path: 'experience', element: <Navigate to="/library/experience" replace /> },
      { path: 'education', element: <Navigate to="/library/education" replace /> },
      { path: 'account', element: <AccountPage /> },
      { path: 'trash', element: <TrashPage /> },
    ],
  },
  {
    path: '/resumes/:id',
    element: (
      <ProtectedRoute>
        <ResumeEditorPage />
      </ProtectedRoute>
    ),
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster position="top-right" />
    </QueryClientProvider>
  );
}
