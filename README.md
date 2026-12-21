# Portfolio (React + Vite + Supabase)
1. Create a Supabase project and run `supabase/schema.sql` in the SQL editor.
2. Authentication > Users > Add user. Then run the commented `insert into admins` line with your email.
3. Copy `.env.example` to `.env` and fill in the project URL and anon key.
4. `npm install && npm run dev`, then open `/admin`.

To enable password resets, add your deployed `/admin` URL and local `http://localhost:5173/admin` URL under Supabase Authentication > URL Configuration > Redirect URLs. The sign-in page's **Forgot password?** link emails a reset link; opening it lets you set a new password. Configure Supabase email delivery so reset emails can reach your inbox.

Editing: click any text and type. Click a photo (including the profile picture) and press Replace image.
Duplicate, move or delete cards and sections from the bottom bar. Press Save to publish.
