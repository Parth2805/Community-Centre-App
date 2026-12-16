// Central place for all site-wide text/branding.
// Update COMMUNITY_NAME here (or set VITE_COMMUNITY_NAME in .env) once you confirm it.
export const CONFIG = {
  COMMUNITY_NAME: import.meta.env.VITE_COMMUNITY_NAME || 'Our Community',
  TAGLINE: 'Gather, celebrate, belong',
  ABOUT:
    'We are a warm community of Gujaratis in Canada. We come together through the year ' +
    'for festivals, prasad bhajans, weddings and simply good food and company. ' +
    'Our community centre has a small temple and a hall where we host most of our gatherings.',
  CENTRE_ADDRESS: '2731 Markham Rd, Scarborough, ON M1X 1M4',
  TEMPLE_HOURS: 'Daily · 7:00 AM – 9:00 PM',
  HALL_CONTACT: 'hall@yourcommunity.ca',
  CONTACT_EMAIL: 'office@yourcommunity.ca',
}