import { Navigate, useRoutes } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import ProtectedRoute from './ProtectedRoute.jsx';
import MainLayout from '../components/layout/MainLayout.jsx';
import LoginPage from '../pages/auth/LoginPage.jsx';
import DashboardPage from '../pages/dashboard/DashboardPage.jsx';
import ResidentsPage from '../pages/residents/ResidentsPage.jsx';
import ApartmentsPage from '../pages/residents/ApartmentsPage.jsx';
import FeesPage from '../pages/fees/FeesPage.jsx';
import NotificationsPage from '../pages/notifications/NotificationsPage.jsx';
import InvoicesPage from '../pages/invoices/InvoicesPage.jsx';
import ProfilePage from '../pages/profile/ProfilePage.jsx';

function HomeRedirect() {
  const { auth } = useAuth();
  return <Navigate to={auth ? '/dashboard' : '/login'} replace />;
}

export default function AppRoutes() {
  return useRoutes([
    { path: '/', element: <HomeRedirect /> },
    { path: '/login', element: <LoginPage /> },
    {
      element: <ProtectedRoute />,
      children: [
        {
          element: <MainLayout />,
          children: [
            { path: '/dashboard', element: <DashboardPage /> },
            { path: '/residents', element: <ResidentsPage /> },
            { path: '/apartments', element: <ApartmentsPage /> },
            { path: '/fees', element: <FeesPage /> },
            { path: '/notifications', element: <NotificationsPage /> },
            { path: '/invoices', element: <InvoicesPage /> },
            { path: '/profile', element: <ProfilePage /> },
          ],
        },
      ],
    },
    { path: '*', element: <HomeRedirect /> },
  ]);
}
