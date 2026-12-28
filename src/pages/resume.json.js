// The curriculum as data, in the JSON Resume format (jsonresume.org/schema).
import { applying, projects, summary } from '../data/cv.js';
import { contributions, work } from '../data/work.js';
import { profile } from '../data/profile.js';

const resume = {
  $schema: 'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json',
  basics: {
    name: profile.name, label: profile.role, summary, url: profile.site, location: { countryCode: 'IT' },
    profiles: [{ network: 'GitHub', username: profile.github.split('/').at(-1), url: profile.github }],
  },
  skills: applying.skills.map(([name, text]) => ({ name, keywords: text.split(', ') })),
  projects: [
    ...projects.map(({ name, what, url, kind, since, points }) => ({ name, description: what, url, startDate: String(since), keywords: kind.split(', '), roles: ['Author'], highlights: points.map(({ text }) => text) })),
    ...work.map(({ name, text, url, kind, year }) => ({ name, description: text, url, startDate: String(year), keywords: [kind], roles: ['Author'] })),
  ],
  publications: contributions.map(({ text, url }) => ({ name: text, url })),
  meta: { canonical: `${profile.site}resume.json`, version: 'v1.0.0' },
};
export const GET = () => new Response(JSON.stringify(resume, null, 2), { headers: { 'content-type': 'application/json' } });
