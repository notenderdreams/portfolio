import React from 'react';
import { moreProjects, projects } from '../../data/projects';
import { SmallProject } from '../../types';
import { SectionLabel } from '../common/SectionLabel';

// Selected works take the big tiles first; smaller projects fill the rest
const tiles: SmallProject[] = [
  ...projects.map((p) => ({
    name: p.title,
    blurb: p.description,
    lang: p.tags.slice(0, 3).join(', '),
    url: p.githubUrl ?? '#work',
    size: p.size,
  })),
  ...moreProjects,
];

export const SelectedWorks: React.FC = () => (
  <section id="work" className="section-spacer selected-works-section">
    <SectionLabel label="03 / selected works" />

    <div className="small-works">
      <div className="bento">
        {tiles.map((t) => (
          <a
            key={t.name}
            className={`bento-cell${t.size ? ` bento-${t.size}` : ''}`}
            href={t.url}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="pointer"
          >
            <span className="bento-foot">
              <span className="bento-name">
                <span className="bento-roll">
                  <span>{t.name}</span>
                  <span aria-hidden="true">{t.name}</span>
                </span>
              </span>
              <span className="bento-blurb">{t.blurb}</span>
            </span>
            <span className="bento-arrow" aria-hidden="true">↗</span>
          </a>
        ))}
      </div>
    </div>
  </section>
);
