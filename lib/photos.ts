/**
 * Photography used on public pages. Free-licence Unsplash images, served from Unsplash's CDN through
 * next/image. Credits are shown next to each image.
 */
export type Photo = { src: string; alt: string; credit: string; href: string }

const u = (id: string) => `https://images.unsplash.com/${id}`

export const PHOTOS = {
  arrayAtSunrise: {
    src: u('photo-1698752822107-69f8973936e4'),
    alt: 'Rows of solar panels under a sunrise sky with mountains on the horizon',
    credit: 'Dad hotel',
    href: 'https://unsplash.com/photos/a-large-array-of-solar-panels-in-a-desert-6wg8GbD0UZ0',
  },
  raysOverPanels: {
    src: u('photo-1698752821934-28bd5ce6fd42'),
    alt: 'Sun rays breaking through clouds over a row of solar panels',
    credit: 'Dad hotel',
    href: 'https://unsplash.com/photos/a-row-of-solar-panels-sitting-on-top-of-a-sandy-beach-iopyZ4hDCNQ',
  },
  indianRooftops: {
    src: u('photo-1793028033309-0ffa7478c92f'),
    alt: 'Aerial view of rooftops in Navi Mumbai with solar panels on a school roof',
    credit: 'Zoshua Colah',
    href: 'https://unsplash.com/photos/podar-international-school-in-navi-mumbai-K5Mw_ZUoRPc',
  },
} satisfies Record<string, Photo>
