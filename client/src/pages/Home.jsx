import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BadgeCheck,
  CalendarCheck,
  ChevronRight,
  Clock3,
  HeartPulse,
  Home as HomeIcon,
  Paintbrush,
  ShieldCheck,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';

const categories = [
  { name: 'Home Cleaning', description: 'A little more calm in every corner.', Icon: HomeIcon, tone: 'lavender' },
  { name: 'Home Repair', description: 'Plumbing, electrical and everyday fixes.', Icon: Wrench, tone: 'peach' },
  { name: 'Health', description: 'Thoughtful care, right at home.', Icon: HeartPulse, tone: 'mint' },
  { name: 'Personal Care', description: 'Make time for feeling your best.', Icon: Paintbrush, tone: 'blue' },
];

const steps = [
  { number: '01', title: 'Choose a service', description: 'Browse the help you need for your home and routine.' },
  { number: '02', title: 'Book with ease', description: 'Share your details and request a time that works for you.' },
  { number: '03', title: 'Follow every step', description: 'Keep up with booking updates from request to completion.' },
];

export default function Home() {
  return (
    <main className="home-page">
      <section className="home-hero">
        <div className="home-hero-glow home-hero-glow-one" />
        <div className="home-hero-glow home-hero-glow-two" />
        <div className="container home-hero-inner">
          <div className="home-hero-copy">
            <span className="home-eyebrow"><Sparkles size={14} /> A little help goes a long way</span>
            <h1>Everyday help,<br /><span>beautifully</span> sorted.</h1>
            <p className="home-hero-description">
              Find trusted home and care services, book in a few simple steps, and keep your day moving.
            </p>
            <div className="home-hero-actions">
              <Link to="/services" className="btn btn-primary">Explore services <ArrowUpRight size={17} /></Link>
              <Link to="/register" className="home-secondary-link">Join Sahulat <ChevronRight size={16} /></Link>
            </div>
            <div className="home-trust-row">
              <span><BadgeCheck size={16} /> Provider verification</span>
              <span><CalendarCheck size={16} /> Booking updates</span>
              <span><ShieldCheck size={16} /> Secure accounts</span>
            </div>
          </div>

          <div className="home-hero-art" aria-label="Explore Sahulat service categories">
            <div className="home-art-orbit home-art-orbit-one" />
            <div className="home-art-orbit home-art-orbit-two" />
            <div className="home-art-card">
              <div className="home-art-heading">
                <span className="home-art-mark"><Sparkles size={17} /></span>
                <div><small>SAHULAT AT A GLANCE</small><b>What can we help with?</b></div>
                <span className="home-art-status"><i /> Ready when you are</span>
              </div>
              <div className="home-art-categories">
                {categories.map(({ name, Icon, tone }) => (
                  <Link to="/services" className={`home-art-category tone-${tone}`} key={name}>
                    <span><Icon size={20} /></span>
                    <b>{name}</b>
                    <ArrowUpRight size={14} className="home-art-arrow" />
                  </Link>
                ))}
              </div>
              <div className="home-art-note">
                <span className="home-art-note-icon"><Clock3 size={17} /></span>
                <div><b>Easy from the first step</b><small>Find, book and follow your service in one place.</small></div>
                <ChevronRight size={17} />
              </div>
            </div>
            <div className="home-float-card home-float-verified">
              <span><ShieldCheck size={17} /></span><div><b>Verified providers</b><small>Book with more confidence</small></div>
            </div>
            <div className="home-float-card home-float-spark">
              <span><Zap size={17} /></span><b>Simple, thoughtful service</b>
            </div>
          </div>
        </div>
        <div className="home-hero-bottom container">
          <span>Made for everyday life in Pakistan</span>
          <span className="home-bottom-line" />
          <span>Home · Health · Personal care</span>
        </div>
      </section>

      <section className="home-categories container">
        <div className="home-section-heading">
          <div>
            <span className="home-section-kicker">FIND YOUR EVERYDAY HELP</span>
            <h2>Good people for the things that matter.</h2>
            <p>Explore helpful services for your home, health and daily routine.</p>
          </div>
          <Link to="/services" className="home-view-all">View all services <ArrowUpRight size={16} /></Link>
        </div>
        <div className="home-category-grid">
          {categories.map(({ name, description, Icon, tone }, index) => (
            <Link to="/services" className="home-category-card" key={name}>
              <div className={`home-category-icon tone-${tone}`}><Icon size={21} /></div>
              <span className="home-category-index">0{index + 1}</span>
              <h3>{name}</h3>
              <p>{description}</p>
              <span className="home-category-link">Explore category <ArrowUpRight size={15} /></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-how-section">
        <div className="container home-how-inner">
          <div className="home-how-intro">
            <span className="home-section-kicker">A BETTER WAY TO GET THINGS DONE</span>
            <h2>More ease.<br />Less to figure out.</h2>
            <p>From the first search to the final update, Sahulat keeps your service journey clear and simple.</p>
            <Link to="/services" className="btn btn-primary">Find your service <ArrowUpRight size={16} /></Link>
          </div>
          <div className="home-steps">
            {steps.map(({ number, title, description }, index) => (
              <article className="home-step" key={number}>
                <span className="home-step-number">{number}</span>
                <div><h3>{title}</h3><p>{description}</p></div>
                {index < steps.length - 1 && <span className="home-step-connector" />}
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="home-provider-cta container">
        <div className="home-provider-cta-icon"><Sparkles size={21} /></div>
        <div><span className="home-section-kicker">GROW WITH SAHULAT</span><h2>Bring your skills to more homes.</h2><p>Apply to become a provider and manage your service requests in one place.</p></div>
        <Link to="/register" className="btn btn-primary">Become a provider <ArrowUpRight size={16} /></Link>
      </section>
    </main>
  );
}
