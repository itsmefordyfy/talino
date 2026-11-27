import { defineStrings } from '@/lib/i18n';

/**
 * Settings → Try our other apps (owner's request, 2026-11-20; the same group and the same one-line descriptions as Pawfetti, CarMind,
 * Ulamin and Bubblie, whose lists now include Talino). English only (owner, 2026-11-15: no Filipino text); `fil` copies it.
 */
const en = {
  title: 'Try our other apps',
  openWebsite: 'Opens its website',
  descriptions: {
    pawfetti: 'Your pet’s health records, care reminders and expenses in one place.',
    carmind: 'Keeps your car’s maintenance, fuel and expenses on track.',
    ulamin: 'Filipino recipes, a weekly meal planner costed in pesos, and a palengke list.',
    bubblie: 'An offline baby tracker: feeds, sleep, diapers, vaccines and baby expenses.',
    everus: 'A private space for couples: your days together, shared memories, daily questions and love notes.',
  },
};

export const otherAppsStrings = defineStrings({ en, fil: en });
