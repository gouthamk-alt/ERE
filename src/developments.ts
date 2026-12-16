export type Development = {
  id: string;
  name: string;
  suburb: string;
  strapline: string;
  introduction: string;
  detail: string;
  highlights: string[];
  hero: string;
  secondary: string;
};

// Project copy is based on the supplied marketing material. Current prices
// and apartment availability are provided directly by Wendy.
export const developments: Development[] = [
  {
    id: 'riva-como',
    name: 'Riva Como',
    suburb: 'Como',
    strapline: 'Riverside living with the city close by',
    introduction: 'Enjoy the calm of the Swan River foreshore, with the city and Canning Bridge Station within easy reach.',
    detail: 'Riva Como is designed for the way you want to spend your day. Light-filled one, two and three-bedroom layouts bring living spaces and outdoor outlooks together. A rooftop pool and residents’ lounge offer room to unwind above the river, while the landscaped garden terrace gives you another place to meet friends or enjoy a quiet moment.',
    highlights: ['Swan River foreshore nearby', 'Rooftop pool and residents’ lounge', 'Landscaped garden terrace', 'Convenient access to Canning Bridge Station'],
    hero: '/developments/riva-hero.jpg',
    secondary: '/developments/riva-pool.jpg',
  },
  {
    id: 'the-terraces',
    name: 'The Terraces',
    suburb: 'Claremont',
    strapline: 'Claremont Oval at your doorstep',
    introduction: 'Make the most of Claremont living, with the oval on your doorstep and the Quarter, cafés and train station close to home.',
    detail: 'One, two and three-bedroom residences pair considered layouts with generous balconies and natural light. Beyond your front door, residents can host friends in the private dining room, relax in the lounge, or make time for themselves at the gym, yoga deck and sauna. Double glazing and thoughtfully planned breezeways add comfort through the seasons.',
    highlights: ['Claremont Oval outlook', 'Generous balconies and natural light', 'Resident-only dining and wellness spaces', 'Claremont Quarter and station nearby'],
    hero: '/developments/terraces-hero.jpg',
    secondary: '/developments/terraces-podium.jpg',
  },
];
