# Van der Merwe + Saayman-Fourie Attorneys — website concept, option 2: ink to signature

A website concept by arise productions for Van der Merwe + Saayman-Fourie Attorneys, Potchefstroom. Not the firm's live website: firm details come from svsattorneys.co.za, and staff, leave, pay and enquiries in the staff app are sample data. The pages ask search engines not to index them.

**Option 2: ink to signature.** The same site exists in three versions, each opening with a different home-page hero:

- Option 1: the gold hexagon (3D logo, a corridor of years, the four practices)
- Option 2: ink to signature (ink on paper gathers into the logo and floods the page navy)
- Option 3: the plaza (an aerial honeycomb plaza in evening light)

## Pages

- `index.html` home
- `practice-areas.html`, `practice.html?area=debt` (also `animal`, `commercial`, `family`)
- `the-firm.html`, `insights.html`, `contact.html`
- `app/index.html` the VSF Office staff app (a consultation request sent from the site appears under Enquiries when signed in as HR or a director)

Everything is static HTML, CSS and JavaScript with no build step and no server. Libraries: GSAP, ScrollTrigger and SplitText (free), Lenis (MIT), Three.js (MIT). Font: Urbanist (SIL Open Font License).
