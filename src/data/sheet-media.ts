// Extra media shown at the top of a live source sheet (/sourcesheets/<slug>):
// a printable PDF, rendered videos, and a companion page. Keyed by sheet slug.
export interface SheetMedia {
  pdf?: { href: string; label: string };
  videos?: { src: string; poster?: string; title: string; caption?: string; vertical?: boolean }[];
  page?: { href: string; label: string };
  ogImage?: string;
}

export const SHEET_MEDIA: Record<string, SheetMedia> = {
  gratitude: {
    pdf: { href: '/thanksgiving/gratitude-source-sheet.pdf', label: 'Download the printable sheet (PDF, 13 pages)' },
    videos: [
      {
        src: '/thanksgiving/gratitude-film.mp4',
        poster: '/thanksgiving/film-poster.jpg',
        title: 'Gratitude: the film',
        caption: '36 seconds. Dawn, a farm, a table and an altar at Bethel, each carrying one line from this sheet.',
      },
      {
        src: '/thanksgiving/one-root.mp4',
        poster: '/thanksgiving/one-root-poster.jpg',
        title: 'One Root: י·ד·ה',
        caption: 'Thank you, I admit, confession and Yehudah are one Hebrew root (after R. Norman Lamm).',
        vertical: true,
      },
    ],
    page: { href: '/thanksgiving', label: 'The Thanksgiving page' },
    ogImage: '/thanksgiving/og.jpg',
  },
};
