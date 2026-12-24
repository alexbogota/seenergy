import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const item = z.object({ name: z.string(), wh: z.number(), kind: z.enum(['make', 'store', 'use']), note: z.string().optional() });

const schema = z.object({
    title: z.string(), // the headline (h1)
    seo: z.string().optional(), // browser title, if different from the headline
    short: z.string().optional(), // name in lists
    description: z.string().min(70).max(175),
    line: z.string().max(150), // one line under the name in lists
    order: z.number(),
    sky: z.enum(['day', 'golden', 'night']).optional(),
    updated: z.string().default('2026-12-24'),
    answer: z.string(), // the short answer, first thing on the page
    art: z.string().optional(), // a drawing from src/lib/art.ts made of exactly that much energy
    artNote: z.string().optional(),
    plateTitle: z.string().optional(),
    plate: z.array(z.tuple([z.string(), z.string()])).optional(),
    plateNote: z.string().optional(),
    scale: z.object({ items: z.array(item), caption: z.string().optional() }).optional(),
    related: z.array(z.string()).default([]),
    sources: z.array(z.object({ t: z.string(), u: z.url(), n: z.string().optional(), q: z.string().optional() })).default([]),
    gaps: z.array(z.string()).default([]), // what we have not checked
    listed: z.boolean().default(true), // false: not in the list of its section
});
// One file = one page: src/content/pages/<section>/<page>.mdx becomes seenergy.com/<section>/<page>/
const pages = defineCollection({ loader: glob({ pattern: '**/*.mdx', base: './src/content/pages' }), schema });
// The German pages: src/content/de/<section>/<page>.mdx becomes seenergy.com/de/<section>/<page>/
const de = defineCollection({ loader: glob({ pattern: '**/*.mdx', base: './src/content/de' }), schema });
// The Spanish pages: src/content/es/<section>/<page>.mdx becomes seenergy.com/es/<section>/<page>/
const es = defineCollection({ loader: glob({ pattern: '**/*.mdx', base: './src/content/es' }), schema });
export const collections = { pages, de, es };
