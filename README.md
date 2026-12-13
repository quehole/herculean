# Herculean Esports

Official website for Herculean Esports (HRC), an independent, VALORANT-first esports organisation.

## Brand direction

- Visual direction: luxury / premium
- Core palette: near-black, logo gold, warm ivory
- Identity: strength, resilience, determination and excellence
- Primary mark: the supplied geometric Herculean emblem

## Website

This repository contains a lightweight, dependency-free static website designed for Vercel. It includes the organisation homepage, VALORANT division, news, about, recruitment and contact pages.

## Local preview

Open `index.html` in a browser, or run a local static server from the repository root:

```bash
npx serve .
```

## Content accuracy

The site deliberately does not invent player names, roster details, fixtures, results, partners, social accounts or contact details. Those sections are presented as pending until official information is supplied.

## Deployment

Import this repository into Vercel and use the repository root as the project directory. No build command or framework preset is required; Vercel serves the static files directly.

## Customisation

- Styles: `assets/css/site.css`
- Interactions: `assets/js/site.js`
- Brand emblem: `assets/images/herculean-mark.svg`

## Admin dashboard

The private management area is available at `/admin/`. It manages the VALORANT roster, matches, news, recruitment applications, public recruitment state and contact links.

Before using the dashboard, configure Supabase by following [SUPABASE_SETUP.md](SUPABASE_SETUP.md). Run [supabase/schema.sql](supabase/schema.sql), allow-list your administrator Auth user in `admin_users`, and set the Supabase project URL plus anon/publishable key in `assets/js/config.js`. Never expose the service_role key.
