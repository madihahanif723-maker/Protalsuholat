import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CalendarCheck, LifeBuoy, MessageCircle, ShieldCheck } from 'lucide-react';

const guides = [
  { title: 'Booking a service', description: 'Browse the directory, choose a service and request an available appointment.', Icon: CalendarCheck, href: '/services' },
  { title: 'Following a booking', description: 'View provider assignment, status history, payment and receipts on My Bookings.', Icon: BookOpen, href: '/bookings' },
  { title: 'Contacting your provider', description: 'Private messages become available after a provider is assigned to your booking.', Icon: MessageCircle, href: '/messages' },
  { title: 'Provider verification', description: 'Sahulat reviews provider applications before listing professionals as verified.', Icon: ShieldCheck, href: '/services' },
];

export default function Help() {
  return (
    <main className="container app-page">
      <header className="app-page-heading">
        <div><span className="app-page-kicker">SAHULAT SUPPORT</span><h1>Help & support</h1><p>Quick guides to bookings, provider messages and account support.</p></div>
        <span className="app-page-heading-icon"><LifeBuoy size={21} /></span>
      </header>
      <section className="help-guide-grid">
        {guides.map(({ title, description, Icon, href }) => (
          <Link className="app-panel help-guide-card" to={href} key={title}>
            <span><Icon size={19} /></span><div><h2>{title}</h2><p>{description}</p><b>Open section <ArrowRight size={13} /></b></div>
          </Link>
        ))}
      </section>
      <section className="app-panel help-contact-panel">
        <div><span className="app-page-kicker">NEED PERSONAL HELP?</span><h2>Tell us what went wrong.</h2><p>Send a complaint linked to a booking. Your case and any support update stay available in your account.</p></div>
        <Link className="btn btn-primary" to="/complaints">Open complaints <ArrowRight size={15} /></Link>
      </section>
      <p className="app-help-note"><ShieldCheck size={14} /> Sahulat does not provide emergency response. For immediate danger, contact your local emergency services.</p>
    </main>
  );
}
