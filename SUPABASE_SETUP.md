# Herculean Admin Dashboard Setup

The management dashboard uses Supabase Auth, Postgres and Row Level Security. The browser uses only the Supabase project URL and anon/publishable key. Never put a service_role or secret key in this website.

## 1. Create a Supabase project

Create a project at https://supabase.com/dashboard and copy its Project URL and anon/publishable key.

## 2. Create the database

Open **SQL Editor** and run the complete file `supabase/schema.sql` from this repository.

## 3. Create your administrator

1. Open **Authentication → Users** in Supabase.
2. Create your administrator user with your email and a strong password.
3. Disable public sign-ups in Authentication settings.
4. Copy the user's UUID.
5. In SQL Editor, run this query, replacing the sample values:

```sql
insert into public.admin_users (user_id, display_name)
values ('YOUR-AUTH-USER-UUID', 'HRC Administrator');
```

Only user UUIDs listed in `public.admin_users` may use the dashboard. There is no public sign-up route.

## 4. Connect the site

Edit `assets/js/config.js`:

```js
window.HRC_CONFIG = {
  supabaseUrl: "https://YOUR-PROJECT.supabase.co",
  supabaseAnonKey: "YOUR-ANON-OR-PUBLISHABLE-KEY"
};
```

Use only the anon/publishable key. Never use the service_role key.

## 5. Deploy and sign in

Commit and push the config changes. Vercel will deploy the website. Open `/admin/` and sign in with the Auth user created above.

## Dashboard features

- **Overview:** counts and recent applications / fixtures.
- **Roster:** create, edit, hide and delete player or staff profiles.
- **Matches:** manage fixtures, live status, results, tournament names and stream URLs.
- **News:** create drafts and publish / unpublish announcements.
- **Applications:** review applicants, change status and add private management notes.
- **Settings:** open or close recruitment, edit its public notice, and update contact / social links.

The public homepage, VALORANT page, news page, recruitment page and contact page read published data from Supabase. The recruitment form appears only while recruitment is open. Applications are insert-only for the public; only authorised administrators can read and manage them.

## Security

- Row Level Security is enabled on every table.
- Admin access is allow-listed by Auth UUID in `admin_users`.
- Public visitors cannot read application records.
- Public applications are accepted only while recruitment is open.
- No service_role key is exposed to the browser.
- Enable MFA for administrator accounts where practical.

## Troubleshooting

- **Setup instructions appear:** configure `assets/js/config.js` and redeploy.
- **Account is not authorised:** check that the signed-in Auth user's UUID exists in `admin_users`.
- **Tables or policies are missing:** rerun `supabase/schema.sql`.
- **Data fails to load:** verify the project URL, anon key, schema and Supabase API logs.
