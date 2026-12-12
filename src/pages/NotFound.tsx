import { Link } from 'react-router-dom';
import { Monogram } from '../components/Brand';

export default function NotFound({ title = 'This page has wilted', body = 'The page you were looking for is not here.' }: { title?: string; body?: string }) {
  return (
    <section className="px-6 py-24 text-center">
      <Monogram tone="maroon" className="mx-auto h-20 w-auto opacity-80" />
      <h1 className="mt-8 font-display text-[40px] leading-tight text-maroon">{title}</h1>
      <p className="mx-auto mt-3 max-w-sm text-[15px] leading-7 text-muted">{body}</p>
      <Link to="/" className="btn-primary mt-10">
        Back to the collection
      </Link>
    </section>
  );
}
