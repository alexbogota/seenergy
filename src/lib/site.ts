export const site = {
  name: 'See Energy',
  url: 'https://seenergy.com',
  email: 'contact@seenergy.com',
  // The one switch for search engines. false: every page carries "noindex". Set to true when the owner says the site may open.
  open: false,
  legalUpdated: 'December 24, 2026',
  checked: '2026-12-24',
};

export type Sky = 'day' | 'golden' | 'night';
export interface Section { id: string; name: string; sky: Sky; title: string; seo: string; description: string; intro: string; menu?: boolean }

// The sections of the site. "sky" is the colour theme: panels work the day shift, batteries work the night shift.
export const sections: Section[] = [
  {
    id: 'plug-in-solar', name: 'Plug-in solar', sky: 'day', menu: true,
    title: 'Plug-in solar for people who rent',
    seo: 'Plug-in solar for renters: laws, savings and safety',
    description: 'Plug-in solar in plain words: where it is legal, what the safety label means, what a kit earns in your city, and how to ask your landlord.',
    intro: 'A panel, a small inverter and a cord that goes into a wall outlet. No roof, no crew. The rules changed quickly in 2025 and 2026, so every page here says what the law text says, what we could not check, and when we looked.',
  },
  {
    id: 'backup-power', name: 'Backup power', sky: 'night', menu: true,
    title: 'Backup power for apartments and small homes',
    seo: 'Backup power for apartments and small homes',
    description: 'What size battery you need for an outage, how long it lasts, and what it can never run. Every number drawn to the same scale.',
    intro: 'A battery in a box will not replace the grid. It can keep a fridge cold, a router online and a lamp lit until the grid comes back. These pages work out how long, with the arithmetic showing.',
  },
  {
    id: 'lights-out', name: 'Lights out', sky: 'night',
    title: 'The power is out. Now what about…',
    seo: 'Power outage plans for fish tanks, incubators, 3D prints and more',
    description: 'What to do in a power outage when you keep fish, hatch eggs, run a server, print in 3D or sleep with a CPAP: the first hour, then the numbers.',
    intro: 'Most outage advice is about flashlights and canned food. This section is for the other things people keep alive with electricity. Each page starts with what to do first, which often costs nothing, and only then gets to batteries.',
  },
  {
    id: 'no-outlet', name: 'No outlet', sky: 'day',
    title: 'Power where there is no outlet',
    seo: 'Off-grid power for sheds, coops, booths and campsites',
    description: 'How to light a shed, a chicken coop, a craft booth or a backyard cinema with a battery and a panel, sized with real numbers.',
    intro: 'The shed at the end of the yard, a craft fair booth, a campsite. An extension cord is not always possible. These pages size the small battery and panel that would do the job, and say when a simpler thing works better.',
  },
  {
    id: 'small-solar', name: 'Small solar', sky: 'day',
    title: 'Small solar things, honestly',
    seo: 'Small solar gadgets: fountains, garden lights, chargers',
    description: 'Solar fountains, garden lights and phone chargers: why they stop working, how to fix them, and which promises the sun cannot keep.',
    intro: 'A palm-sized panel makes a palm-sized amount of energy. Once you know how much, you can tell which gadgets will make you happy and which will sit in a drawer.',
  },
  {
    id: 'sunroom', name: 'Sunroom', sky: 'golden',
    title: 'The sunroom',
    seo: 'Sun patterns, sun crafts and sun stories made from real data',
    description: 'Draw the sun of your own city and year from satellite records, then stitch it, print it, crochet it or frame it. Free patterns and stories.',
    intro: 'Everything here starts with the same thing the panels use: how much sunlight reached the ground, day by day. Turn it into a pattern, a gift or a year-long project.',
  },
  {
    id: 'tools', name: 'Tools', sky: 'day', menu: true,
    title: 'Tools that show their working',
    seo: 'Free solar and battery calculators that show their working',
    description: 'Free calculators for battery runtime, battery size, running cost and plug-in solar earnings, plus a converter from watt-hours to croissants.',
    intro: 'No sign-up and no email box. Each tool prints the formula it used, so you can check it or argue with it.',
  },
];
export const sectionById = (id: string) => sections.find((s) => s.id === id);

export const niceDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
