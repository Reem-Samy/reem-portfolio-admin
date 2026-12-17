# Deploying to admin.reem-samy.com (Hostinger)

## 1. Build the package

With `.env.local` filled in:

```bash
npm run package
```

This runs the checks, builds the site and writes `release/reem-portfolio-admin.zip`.

## 2. Create the subdomain

In Hostinger hPanel open **Domains → Subdomains**, create `admin` under `reem-samy.com` and note its folder.

## 3. Upload

1. Open **File Manager** and go to the subdomain’s folder.
2. Upload `reem-portfolio-admin.zip` and extract it there, so that `index.html` sits directly in that folder.
3. Enable “show hidden files” and confirm `.htaccess` is present. It sends HTTP to HTTPS and lets dashboard addresses such as `/projects` load directly.
4. Delete the uploaded ZIP.

## 4. Turn on SSL

In **Security → SSL**, install the free certificate for `admin.reem-samy.com`.

## 5. Configure Supabase Auth

In the Supabase dashboard under **Authentication → URL Configuration**, add these redirect URLs:

- `https://admin.reem-samy.com/reset-password`
- `http://localhost:5180/reset-password`

Without them the password reset email does not return to the dashboard. Leave the Site URL as it is.

Recommended: under **Authentication → Providers → Email**, turn on leaked password protection, and keep public sign-ups off.

## 6. Check

1. Open `https://admin.reem-samy.com` and sign in.
2. Reload on `/projects`.
3. Use “Forgot password” once and follow the email.

## Updating later

Run `npm run package` again and replace the files in the subdomain folder, including the `assets` folder.
