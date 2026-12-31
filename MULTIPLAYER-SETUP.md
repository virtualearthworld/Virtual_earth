# Virtual Earth multiplayer setup

The multiplayer foundation is installed, but it will remain in setup-required mode until a Supabase project is connected.

## 1. Create the backend
1. Create a free project at https://supabase.com/.
2. Open SQL Editor in the Supabase dashboard.
3. Run the complete contents of `supabase/schema.sql`.
4. In Project Settings → API, copy the Project URL and the anon/public key.

## 2. Connect the game
1. Open `multiplayer-config.js` in this GitHub repository.
2. Replace `https://YOUR-PROJECT.supabase.co` with your Project URL.
3. Replace `YOUR_SUPABASE_ANON_PUBLIC_KEY` with the anon/public key.
4. Commit the file. Never use the `service_role` key in browser code.

## 3. What this first foundation provides
- Email/password player accounts.
- Private cloud backups for the game's existing localStorage progress keys.
- Cross-device restoration of those private saves after login.
- A shared online-player presence list.\n- Realtime chat for signed-in players.\n- The multiplayer panel is included on all 44 main game pages.
- A public directory of player-owned businesses.
- Realtime refresh of player presence.

## Important current limitations
This is the first multiplayer infrastructure stage, not yet a fully server-authoritative economy. A GitHub Actions smoke test now checks all root game pages for the shared client scripts, validates JavaScript syntax and checks the backend schema tables on every push. Existing gameplay pages still contain local browser logic. Marketplace purchases, wallet changes, employee payroll, orders, inventory transfers, stock trading and other valuable actions must be moved to protected database functions before they can be safely shared between players. Do not treat localStorage values as trusted server balances. The setup cannot become live until the Supabase project is configured and its SQL has been applied.

## Security
The browser only uses the Supabase anon/public key. Row-level security keeps player saves private and limits write access to each player's own profile, presence and business records. Do not expose service-role credentials.
