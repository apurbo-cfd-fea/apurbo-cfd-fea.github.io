/** Page order. Drives the navbar and the section index labels. */
export const SECTIONS = [
  { id: 'hero', code: 'OVERVIEW', nav: '' },
  { id: 'research', code: 'RESEARCH', nav: 'Research' },
  { id: 'thesis', code: 'THESIS', nav: 'Thesis' },
  { id: 'projects', code: 'PROJECTS', nav: 'Projects' },
  { id: 'planned', code: 'ROADMAP', nav: 'Planned' },
  { id: 'experience', code: 'EXPERIENCE', nav: 'Experience' },
  { id: 'credentials', code: 'CREDENTIALS', nav: 'Education' },
  { id: 'skills', code: 'SKILLS', nav: 'Skills' },
  { id: 'contact', code: 'CONTACT', nav: 'Contact' },
] as const;

export type SectionId = (typeof SECTIONS)[number]['id'];

export const twoDigits = (value: number) => String(value).padStart(2, '0');

/** "04 // PROJECTS" */
export function sectionCode(id: SectionId): string {
  const index = SECTIONS.findIndex((section) => section.id === id);
  return `${twoDigits(index + 1)} // ${SECTIONS[index].code}`;
}
