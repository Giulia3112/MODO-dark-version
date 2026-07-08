import type { ReactNode } from 'react';

export function Card({
  title,
  pill,
  className = '',
  children,
}: {
  title: string;
  pill?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`card ${className}`}>
      <div className="card-head">
        <div className="card-title">
          <span className="dot" />
          {title}
        </div>
        {pill && <span className="card-pill">{pill}</span>}
      </div>
      {children}
    </section>
  );
}
