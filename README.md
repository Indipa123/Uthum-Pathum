# Uthum Pathum

A Nuxt storefront demo for greeting cards, a card editor, and gift bundles. The storefront includes a Three.js hero, Tailwind CSS, and Flowbite form styling.

Use Node.js 22 or later.

```sh
npm ci
npm run dev
```

Run `npm run generate` for a static build at `.output/public`.

The storefront has dedicated routes for the card and gift catalogs, individual products, occasions, Card Studio, search, the bag, and checkout. Product pages are generated as static HTML and can be linked to directly.

Checkout uses sample prices and delivery options. Payments and fulfillment are simulated. Card images, cart data, and digital exports are handled in the browser. Smart Crop uses MediaPipe Face Detector. The browser loads the model from Google's public model repository and runs face detection locally. Shoppers can position photos manually if the model is unavailable.

## Customer accounts

The header links to `/login` and `/signup`. Both pages use Supabase Auth for email and Google accounts. Customers can view their email address and sign out from `/account`.

1. Create or open a Supabase project. In `.env`, set the project's URL and **publishable** key. For static hosting, set these values before running `npm run generate`.

   ```dotenv
   NUXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   NUXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
   ```

2. Enable email signup and email confirmation in Supabase Auth. Set the Site URL to the storefront URL and add the exact callback URLs for your environments, such as `http://localhost:3000/auth/callback` and `https://your-store.example/auth/callback`. [Supabase redirect URL setup](https://supabase.com/docs/guides/auth/redirect-urls)
3. Enable the Google provider using a Google OAuth web client. Register the callback URL shown in the Supabase Google provider settings as the authorized redirect URI in Google Auth Platform. Enter the Google client ID and secret in the Supabase dashboard. [Supabase Google setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
4. To let customers confirm their email on another device, use this link in the Supabase **Confirm sign up** email template. Configure custom SMTP for customer confirmation emails in production. [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates)

   ```html
   <a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&amp;type=email">Confirm email address</a>
   ```
