import { Link } from 'react-router-dom';
import TermsContent from '../components/TermsContent';

export default function TermsPage() {
  return (
    <section className="mx-auto max-w-2xl px-6 py-14 sm:py-20">
      <p className="eyebrow text-maroon/80">Papers &amp; Petals</p>
      <h1 className="mt-3 font-display text-[40px] leading-tight text-maroon">Terms &amp; Conditions</h1>
      <TermsContent className="mt-8 text-[15px] leading-7" />
      <Link to="/" className="btn-primary mt-12">
        Back to the collection
      </Link>
    </section>
  );
}
