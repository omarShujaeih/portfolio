// What the dashboard can edit. Add a field here and it appears in the form.
const t = (key, label, more = {}) => ({ key, label, type: 'text', ...more });
const area = (key, label, more = {}) => ({ key, label, type: 'textarea', ...more });
const url = (key, label, more = {}) => ({ key, label, type: 'url', ...more });
const tags = (key, label, more = {}) => ({ key, label, type: 'tags', hint: 'One per line', ...more });
const image = (key, label, more = {}) => ({ key, label, type: 'image', ...more });

const PROJECT_COLOURS = ['coffee', 'walnut', 'night', 'forest', 'blue', 'petrol', 'gold', 'plum', 'wine'];

export const SECTIONS = [
  {
    key: 'projects', title: 'Projects', one: 'project', name: 'name', sub: 'kind', thumb: 'desktop',
    intro: 'Starred projects are the large cards in Selected work. The rest appear as small tiles under Also built.',
    blank: { featured: true, name: '', kind: '', text: '', tags: [], url: '', color: 'night', desktop: '', phone: '', big: '' },
    fields: [
      t('name', 'Project name', { required: true }),
      t('kind', 'Type', { placeholder: 'Client work · online store', when: (p) => p.featured }),
      area('text', 'Description'),
      image('desktop', 'Computer screenshot', { width: 1600, shape: 'desktop', when: (p) => p.featured, hint: 'A wide screenshot. The laptop frame is added for you.' }),
      image('phone', 'Phone screenshot', { width: 800, shape: 'phone', when: (p) => p.featured, hint: 'A tall screenshot. The phone frame is added for you.' }),
      t('big', 'Large text on the tile', { placeholder: '3 + 4 = ★', when: (p) => !p.featured }),
      url('url', 'Link to the site'),
      tags('tags', 'Tags', { when: (p) => p.featured }),
      { key: 'color', label: 'Card colour', type: 'colour', options: PROJECT_COLOURS },
    ],
  },
  {
    key: 'profile', title: 'Profile', form: true,
    fields: [
      image('cutout', 'Your photo in the first screen', { width: 900, shape: 'portrait', hint: 'Use a PNG or WebP with the background removed.' }),
      image('screen', 'Product picture in the first screen', { width: 1600, shape: 'desktop', hint: 'A wide screenshot. The pencil drawing is made from it for you.' }),
      t('name', 'Name', { required: true }),
      t('headline1', 'Headline, first part'),
      t('headline2', 'Headline, second part'),
      t('headlineAccent', 'Headline, last word'),
      area('intro', 'Introduction'),
      { key: 'cv', label: 'CV', type: 'pdf', hint: 'PDF, up to 4 MB. Leave empty to hide the button.' },
      t('email', 'Email'),
      t('phone', 'Phone'),
      url('whatsapp', 'WhatsApp link'),
      url('linkedin', 'LinkedIn'),
      url('github', 'GitHub'),
      t('location', 'Location'),
    ],
  },
  {
    key: 'startups', title: 'Startups', one: 'startup', name: 'name', sub: 'summary', thumb: 'logo',
    intro: 'Each startup has a card. The details open when a visitor presses Discover.',
    blank: { name: '', logo: '', logoLight: '', logoIsName: false, theme: 'blue', summary: '', kicker: '', heading: '', text: '', tags: [], facts: [], desktop: '', phone: '', screens: [], links: [] },
    fields: [
      t('name', 'Name', { required: true }),
      image('logo', 'Logo', { width: 600, shape: 'logo' }),
      { key: 'logoIsName', label: 'The logo already contains the name', type: 'toggle' },
      image('logoLight', 'Light logo for the dark panel', { width: 600, shape: 'logo dark', when: (s) => s.logoIsName }),
      area('summary', 'Short description on the card'),
      { key: 'theme', label: 'Colours', type: 'colour', options: ['night', 'leaf', 'blue', 'wine'] },
      t('kicker', 'Small line above the heading'),
      t('heading', 'Heading inside'),
      area('text', 'Text inside'),
      { key: 'screens', label: 'App screens', type: 'images', width: 800, hint: 'Up to 3 phone screenshots. When there are none, the computer and phone screenshots below are used.', max: 3 },
      image('desktop', 'Computer screenshot', { width: 1600, shape: 'desktop', when: (s) => !(s.screens || []).length }),
      image('phone', 'Phone screenshot', { width: 800, shape: 'phone', when: (s) => !(s.screens || []).length }),
      { key: 'facts', label: 'Results', type: 'rows', one: 'result', fields: [t('value', 'Number or word'), t('text', 'What it means')] },
      tags('tags', 'Tags'),
      { key: 'links', label: 'Buttons', type: 'rows', one: 'button', fields: [t('label', 'Text'), url('url', 'Link')] },
    ],
  },
  {
    key: 'roles', title: 'Roles', one: 'role', name: 'role', sub: 'org',
    intro: 'The cards under your photo.',
    blank: { when: '', role: '', org: '' },
    fields: [t('role', 'Role', { required: true }), t('org', 'Organization'), t('when', 'Years', { placeholder: '2026 – now' })],
  },
  {
    key: 'stats', title: 'Numbers', one: 'number', name: 'value', sub: 'text',
    blank: { value: '', text: '' },
    fields: [t('value', 'Number', { required: true }), t('text', 'What it means')],
  },
  {
    key: 'journey', title: 'Journey', one: 'year', name: 'year', sub: 'text',
    blank: { year: '', text: '' },
    fields: [t('year', 'Year', { required: true }), area('text', 'What happened')],
  },
  {
    key: 'study', title: 'Main project', form: true, intro: 'The large card with the steps beside it. Clear the title to hide it.',
    fields: [
      t('name', 'Title'), area('text', 'Description'), tags('tags', 'Features'), area('note', 'Small print: stack and team'),
      { key: 'steps', label: 'Steps', type: 'rows', one: 'step', fields: [t('title', 'Step'), t('text', 'What happens')] },
    ],
  },
  {
    key: 'moments', title: 'Moments', one: 'moment', name: 'title', sub: 'tag',
    blank: { tag: '', title: '', text: '', url: '' },
    fields: [t('title', 'Title', { required: true }), t('tag', 'Label', { placeholder: 'Judging' }), area('text', 'Text'), url('url', 'Link to the post')],
  },
  {
    key: 'repos', title: 'GitHub', one: 'repository', name: 'name', sub: 'text',
    blank: { name: '', text: '', url: '' },
    fields: [t('name', 'Name', { required: true }), t('text', 'Description'), url('url', 'Link')],
  },
  {
    key: 'community', title: 'Community', one: 'role', name: 'role', sub: 'text',
    blank: { role: '', text: '' },
    fields: [t('role', 'Role', { required: true }), area('text', 'Text')],
  },
  {
    key: 'tools', title: 'Toolbox', one: 'group', name: 'name', sub: 'text',
    blank: { name: '', text: '' },
    fields: [t('name', 'Group', { required: true }), area('text', 'Items')],
  },
  {
    key: 'site', title: 'Site', form: true,
    fields: [
      { key: 'ground', label: 'Dark colour', type: 'colour', options: ['ink', 'navy', 'wine', 'graphite'], prefix: 'g' },
      tags('marquee', 'Moving line of technologies'),
      t('contactLine1', 'Contact heading, first line'), t('contactLine2', 'Contact heading, second line'),
    ],
  },
];
