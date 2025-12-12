# JobJob — Local Dev setup (XAMPP)

This project is a static site with a minimal PHP backend for account management (register/login) designed to run locally with XAMPP (Apache, PHP, MySQL).

Quick setup steps
1. Start XAMPP and enable Apache & MySQL (phpMyAdmin).
2. Create the database and tables:
   - In `phpMyAdmin`, create a database using the SQL in `api/init.sql` (execute it).
3. Update DB credentials:
   - Edit `api/db.php` and confirm your MySQL credentials (by default XAMPP uses user `root` with empty password).
4. (Optional) Configure emails for confirmation:
   - The code uses PHP's `mail()` by default which relies on a configured mail server.
   - For Gmail SMTP, prefer PHPMailer. See the PHPMailer docs: https://github.com/PHPMailer/PHPMailer
   - If using Gmail, you need an App Password or enable SMTP and configure `sendmail` in XAMPP.

How to test locally
- Open `http://localhost/index.html` and click 'Cont' to open the overlay.
- Register a new account. If using `mail()` you may not get the email without SMTP configured; you can check for entries in the users table then call the confirm link manually by fetching the `confirm_token` from the DB.
- After confirmation, you can login.
- The `CV` button redirects to the new `cv.html` landing page where you can create or upload a CV.

Notes & Improvements
- Use PHPMailer for reliable SMTP delivery and Gmail support.
- Add server-side validation and rate limiting.
- Consider adding CSRF protection and HTTPS for production.
