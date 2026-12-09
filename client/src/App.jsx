import { useEffect } from 'react';
import { io } from 'socket.io-client';
import Swal from 'sweetalert2';
import { Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { isLoopbackUrl } from './context/networkConfig';
import Layout from './components/Layout';
import Protected from './components/Protected';
import AdminUsers from './pages/AdminUsers';
import AdminProviders from './pages/AdminProviders';
import Auth from './pages/Auth';
import Book from './pages/Book';
import Bookings from './pages/Bookings';
import Complaints from './pages/Complaints';
import Dashboard from './pages/Dashboard';
import ManagementTasks from './pages/ManagementTasks';
import StaffDashboard from './pages/StaffDashboard';
import Favorites from './pages/Favorites';
import Help from './pages/Help';
import Home from './pages/Home';
import Jobs from './pages/Jobs';
import Messages from './pages/Messages';
import Notifications from './pages/Notifications';
import Profile from './pages/Profile';
import ProviderApplication from './pages/ProviderApplication';
import Receipt from './pages/Receipt';
import Reviews from './pages/Reviews';
import Services from './pages/Services';
import Subscriptions from './pages/Subscriptions';
import Wallet from './pages/Wallet';

function Realtime() {
  const { user } = useAuth();

  useEffect(() => {
    const token = localStorage.getItem('sahulatToken');
    const configuredSocketUrl = import.meta.env.VITE_SOCKET_URL;
    const socketUrl = import.meta.env.PROD && isLoopbackUrl(configuredSocketUrl)
      ? null
      : configuredSocketUrl || (import.meta.env.DEV ? 'http://localhost:5000' : null);
    if (!user || !token || !socketUrl) return undefined;

    const socket = io(socketUrl, { auth: { token } });
    socket.on('notification:new', (notification) => {
      Swal.fire({
        toast: true,
        position: 'top-end',
        timer: 3500,
        showConfirmButton: false,
        icon: 'info',
        title: notification.title,
        text: notification.message,
      });
      window.dispatchEvent(new Event('sahulat:notifications:refresh'));
    });
    return () => socket.disconnect();
  }, [user]);

  return null;
}

export default function App() {
  return (
    <Layout>
      <Realtime />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/register" element={<Auth mode="register" />} />
        <Route path="/admin/register" element={<Auth mode="admin-register" />} />
        <Route path="/services" element={<Services />} />
        <Route path="/jobs" element={<Protected roles={['customer', 'provider']}><Jobs /></Protected>} />
        <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
        <Route path="/management/tasks" element={<Protected roles={['admin', 'senior']}><ManagementTasks /></Protected>} />
        <Route path="/staff/tasks" element={<Protected roles={['staff']}><StaffDashboard /></Protected>} />
        <Route path="/profile" element={<Protected><Profile /></Protected>} />
        <Route path="/settings" element={<Protected><Profile /></Protected>} />
        <Route path="/admin/users" element={<Protected roles={['admin']}><AdminUsers /></Protected>} />
        <Route path="/bookings" element={<Protected roles={['admin', 'provider', 'customer', 'user']}><Bookings /></Protected>} />
        <Route path="/bookings/:id/receipt" element={<Protected><Receipt /></Protected>} />
        <Route path="/book/:id" element={<Protected roles={['customer', 'user']}><Book /></Protected>} />
        <Route path="/provider-application" element={<Protected roles={['provider']}><ProviderApplication /></Protected>} />
        <Route path="/providers" element={<Protected roles={['admin']}><AdminProviders /></Protected>} />
        <Route path="/wallet" element={<Protected roles={['customer']}><Wallet /></Protected>} />
        <Route path="/messages" element={<Protected roles={['customer', 'provider']}><Messages /></Protected>} />
        <Route path="/favorites" element={<Protected roles={['customer']}><Favorites /></Protected>} />
        <Route path="/reviews" element={<Protected roles={['admin', 'provider', 'customer']}><Reviews /></Protected>} />
        <Route path="/complaints" element={<Protected roles={['customer', 'admin']}><Complaints /></Protected>} />
        <Route path="/subscriptions" element={<Protected roles={['customer', 'admin']}><Subscriptions /></Protected>} />
        <Route path="/help" element={<Protected><Help /></Protected>} />
        <Route path="/notifications" element={<Protected><Notifications /></Protected>} />
        <Route path="*" element={<div className="container py-24 text-center"><h1 className="text-3xl font-black">Page not found</h1><a className="btn btn-primary mt-5" href="/">Go home</a></div>} />
      </Routes>
    </Layout>
  );
}
