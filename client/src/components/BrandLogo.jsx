import { Link } from 'react-router-dom';

export default function BrandLogo({ to = '/', onClick }) {
  return (
    <Link to={to} className="brand-lockup" aria-label="Sahulat — Aap Ki Har Zaroorat Ka Hal" onClick={onClick}>
      <svg className="brand-house" viewBox="0 0 52 48" role="img" aria-hidden="true">
        <path d="M5 22 25 5l21 17" fill="none" stroke="#e8b82e" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5" />
        <path d="M11 20v22h29V20M20 42V28h11v14M38 13V7h5v11" fill="none" stroke="#83ad48" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" />
        <path d="M4 43h14" fill="none" stroke="#e8b82e" strokeLinecap="round" strokeWidth="4" />
      </svg>
      <span className="brand-copy"><b>Sahulat</b><small>Aap Ki Har Zaroorat Ka Hal</small></span>
    </Link>
  );
}
