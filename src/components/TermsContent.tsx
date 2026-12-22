import { TERMS_INTRO, TERMS_SECTIONS } from '../../shared/terms';

export default function TermsContent({ className = '' }: { className?: string }) {
  return (
    <div className={`text-[14px] leading-6 text-muted ${className}`}>
      <p>{TERMS_INTRO}</p>
      <ol className="mt-4 space-y-4">
        {TERMS_SECTIONS.map((section, index) => (
          <li key={section.title}>
            <p className="font-bold text-ink">
              {index + 1}. {section.title}
            </p>
            <ul className="mt-1.5 space-y-1.5">
              {section.points.map((point) => (
                <li key={point} className="flex gap-2">
                  <span aria-hidden="true">·</span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  );
}
