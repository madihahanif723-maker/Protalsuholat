import { useEffect } from 'react';
import { io } from 'socket.io-client';
import Swal from 'sweetalert2';
import { Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Protected from './components/Protected';
import AdminProviders from './pages/AdminProviders';
import Auth from './pages/Auth';
import Book from './pages/Book';
import Bookings from './pages/Bookings';
import Dashboard from './pages/Dashboard';
import Home from './pages/Home';
import Notifications from './pages/Notifications';
import Profile from './pages/Profile';
import ProviderApplication from './pages/ProviderApplication';
import Receipt from './pages/Receipt';
import Services from './pages/Services';
import Wallet from './pages/Wallet';

function Realtime() {
  const { user } = useAuth();

  useEffect(() => {
    const token = localStorage.getItem('sahulatToken');
    const socketUrl = import.meta.env.VITE_SOCKET_URL
      || (import.meta.env.DEV ? 'http://localhost:5000' : null);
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
        <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
        <Route path="/profile" element={<Protected><Profile /></Protected>} />
        <Route path="/bookings" element={<Protected><Bookings /></Protected>} />
        <Route path="/bookings/:id/receipt" element={<Protected><Receipt /></Protected>} />
        <Route path="/book/:id" element={<Protected roles={['customer']}><Book /></Protected>} />
        <Route path="/provider-application" element={<Protected roles={['provider']}><ProviderApplication /></Protected>} />
        <Route path="/providers" element={<Protected roles={['admin']}><AdminProviders /></Protected>} />
        <Route path="/wallet" element={<Protected roles={['customer']}><Wallet /></Protected>} />
        <Route path="/notifications" element={<Protected><Notifications /></Protected>} />
        <Route path="*" element={<div className="container py-24 text-center"><h1 className="text-3xl font-black">Page not found</h1><a className="btn btn-primary mt-5" href="/">Go home</a></div>} />
      </Routes>
    </Layout>
  );
}
