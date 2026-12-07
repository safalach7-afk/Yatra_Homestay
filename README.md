# Yatra Homestays

I built Yatra Homestays as a platform for finding and booking homestays in Nepali villages. Hosts can manage their listings and booking requests, while staff can publish travel blog posts.

## Table of contents

1. [Project overview](#1-project-overview)
2. [Backend folder structure](#2-backend-folder-structure)
3. [Backend core logic](#3-backend-core-logic)
4. [Frontend overview ()](#4-frontend-overview)
5. [API endpoints summary](#5-api-endpoints-summary)
6. [Running the project locally](#6-running-the-project-locally)

---

## 1. Project overview

### What the app does

- Visitors (not logged in) can browse and search homestays, see a monthly availability calendar, read reviews and read blog posts.
- Guests can request a booking, see the exact price before booking, cancel a booking, leave a review after their stay, and comment on blog posts.
- Hosts can create and edit their own listings, upload photos, block dates, and confirm or reject booking requests.
- Staff write blog posts, approve comments, and create all user accounts. They work in the Django admin.

There is no public sign-up. Staff create guest and host accounts in Django admin. There are also no online payments in this version.

### Two projects that talk over HTTP

The project is split into two separate programs:

```text
┌──────────────────┐        HTTP (JSON)        ┌──────────────────┐
│  Browser         │  ───────────────────────▶ │  Next.js server  │
│  (web page)      │  ◀───────────────────────  │  (frontend)      │
└──────────────────┘     HTML pages            └────────┬─────────┘
                                                        │ HTTP (JSON)
                                                        │ token attached here,
                                                        │ on the server only
                                                        ▼
                                               ┌──────────────────┐
                                               │  Django REST API │
                                               │  (backend)       │
                                               │  + database      │
                                               └──────────────────┘
```

The browser does not communicate with Django directly. Requests to the backend are made by the Next.js server, which keeps authentication tokens out of browser-side JavaScript. More details are covered in [How login stays secure](#how-login-stays-secure).

### User roles

| Role | Description | Permissions |
| --- | --- | --- |
| Guest | Traveller | Request bookings, cancel their own bookings, review completed stays, comment on posts |
| Host | Homestay owner | Manage their own listings, photos and blocked dates, confirm or reject requests for their own homestays |
| Staff | Site administrators | Everything through Django admin: create accounts, write blog posts, approve comments |

Unauthenticated visitors can only access publicly available content.

### Tech stack

| Part | Tools |
| --- | --- |
| Backend | Python 3.12, Django 5, Django REST Framework, SimpleJWT, django-filter, django-cors-headers, drf-spectacular, Pillow, nh3, django-ckeditor-5 |
| Database | SQLite (a local file, no setup needed) |
| Frontend | Next.js 15 (App Router), TypeScript, Tailwind CSS, React Hook Form, Zod, sanitize-html |

---

## 2. Backend folder structure

```text
yatra-backend/
├── manage.py                  # Django management commands (runserver, migrate, etc.)
├── requirements.txt           # Python packages to install
├── .env / .env.example        # Secret and environment settings (.env is NOT committed)
├── media/                     # Uploaded photos (created at runtime, NOT committed)
│
├── config/                    # Project configuration and settings
│   ├── settings.py            # All settings: database, apps, JWT, CORS, throttling, CKEditor
│   ├── urls.py                # Routes incoming requests to the appropriate app
│   ├── exceptions.py          # Makes every error look the same: {"detail": "..."}
│   └── throttling.py          # Rate limiting helper (stops spam, e.g. 20 bookings/hour)
│
├── users/                     # WHO is using the site
│   ├── models.py              # The custom User model (with a `role` field)
│   ├── admin.py               # How staff create/edit users in Django admin
│   ├── serializers.py         # Turns a User into JSON; adds role to the login token
│   ├── views.py               # Login, logout, refresh token, "who am I?" (/auth/me/)
│   ├── permissions.py         # Role-based permission classes
│   └── urls.py                # /auth/... routes
│
├── stays/                     # The core of the business: homestays and bookings
│   ├── models.py              # Homestay, HomestayImage, BlockedDate, Booking, Review
│   ├── admin.py               # Admin screens for the models above
│   ├── services.py            # Booking rules and business logic
│   ├── permissions.py         # Object-level permission classes
│   ├── serializers.py         # Public JSON shapes (list, detail, reviews, availability)
│   ├── filters.py             # Search filters (district, price, guests, free dates)
│   ├── views.py               # Public homestay endpoints (anyone can read)
│   ├── host_serializers.py    # JSON shapes for the host dashboard
│   ├── host_views.py          # Host-only endpoints (my listings, photos, requests)
│   ├── guest_serializers.py   # JSON shapes for the guest side
│   ├── guest_views.py         # Guest-only endpoints (quote, book, cancel, review)
│   ├── urls.py                # Registers all the routes above
│   └── management/commands/
│       └── complete_past_bookings.py   # Daily job: confirmed -> completed after check-out,
│                                       # unanswered pending -> rejected after check-in
│
└── blog/                      # The travel blog
    ├── models.py              # Post and Comment
    ├── admin.py               # Staff write posts and approve comments here
    ├── sanitize.py            # Cleans dangerous HTML out of post bodies
    ├── serializers.py         # JSON shapes for posts and comments
    ├── filters.py             # ?category= filter
    ├── views.py               # Public posts, comments, category list
    └── urls.py                # /posts/... and /post-categories/
```

### Common files in each app

| File | Purpose | Description | Example responsibility |
| --- | --- | --- | --- |
| `models.py` | Database models | Defines database tables and fields as Python classes. | Defines entities such as users, homestays and bookings. |
| `serializers.py` | Serialization and validation | Converts model data to JSON and validates incoming request data. | Handles the API representation of application data. |
| `views.py` | Request handling | Receives requests, coordinates the required operations and returns responses. Views are kept relatively small. | Connects API requests with application logic. |
| `services.py` | Business logic | Contains rules for dates, capacity, booking conflicts, pricing and status changes. | Keeps core application rules in one place. |
| `permissions.py` | Access control | Determines which users can access an endpoint or object. | Enforces role and ownership restrictions. |

> **Why a separate `services.py`?** If the booking rules lived inside the views, they would get copied into several places and drift apart. By keeping them in one file, the price quote and the booking form all use the same rules.

### `host_views.py` vs `guest_views.py`

Both are in `stays/`, but they serve different people:

| | `host_views.py` | `guest_views.py` |
| --- | --- | --- |
| For | Hosts (property owners) | Guests (travellers) |
| URL prefix | `/api/v1/host/...` | `/api/v1/bookings/...` |
| Permission classes | `IsHost` + `IsHostOwner` | `IsGuest` + `IsOwnerGuest` |
| Main jobs | Create/edit listings, upload photos, block dates, confirm/reject requests | Get a price quote, request a booking, cancel, leave a review |
| What they see | Only bookings for their own homestays | Only their own bookings |

Both are protected two ways:

1. **Role check (`IsHost` / `IsGuest`):** verifies that the authenticated user has the required role. Otherwise, the API returns 403 Forbidden.
2. **Scoped queryset:** each user only receives records they are allowed to access. Requests for another user's records return 404 Not Found, rather than exposing whether those records exist.

> **Why separate files?** A host sees a guest's name and phone, but a guest must never see another guest's data. Different people need different JSON shapes and different rules, so we keep them apart (`host_serializers.py`, `guest_serializers.py`).

---

## 3. Backend core logic

### Roles: how does Django know who is a Guest or a Host?

It is just one field on the user.

```python
# users/models.py (simplified)
class User(AbstractUser):
    class Role(models.TextChoices):
        GUEST = "guest", "Guest"
        HOST = "host", "Host"
        STAFF = "staff", "Staff"

    role = models.CharField(max_length=10, choices=Role.choices, default=Role.GUEST)
    phone = models.CharField(max_length=20, blank=True)
    avatar = models.ImageField(upload_to="avatars/", blank=True, null=True)
```

Step by step:

1. Staff create a user in Django admin and pick a role from a dropdown.
2. When the user logs in, SimpleJWT creates a token. We add the role and username into that token (`users/serializers.py`).
3. On every request, DRF reads the token and finds the user.
4. A permission class checks the role:

```python
# users/permissions.py (simplified)
class IsHost(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == "host"
```

5. A view declares the permission classes it uses:

```python
permission_classes = [IsHost, IsHostOwner]
```

- `IsHost` checks whether the authenticated user has the host role.
- `IsHostOwner` checks whether the listing belongs to the current host.

### The Booking Engine: how we stop two people booking the same room

This is the most important logic in the project, and it all lives in `stays/services.py`.

#### The rules

1. `check_out` must be after `check_in`. A stay is 1 to 14 nights. No bookings in the past.
2. `guests` cannot be more than `max_guests`.
3. No overlap. A new booking is refused if any pending or confirmed booking, or a `BlockedDate`, touches the same nights.
4. `total_price = nights × price_per_night`, calculated on the server. The client never sends a price.
5. Status changes follow a strict workflow (below).
6. A host cannot book their own homestay.

#### Counting nights (a small but important detail)

A booking from the 20th to the 23rd occupies the nights of the 20th, 21st and 22nd. The guest leaves on the morning of the 23rd, so another guest can arrive on the 23rd. In code the range is "half-open": it includes `check_in` but not `check_out`.

Two bookings overlap when:

```text
existing.check_in < new.check_out   AND   existing.check_out > new.check_in
```

#### The race condition problem

Imagine two people, Ram and Sunita, click "Book" for the same room and dates at the same instant:

```text
Ram:    checks "is it free?"  -> yes   ...   saves booking
Sunita: checks "is it free?"  -> yes   ...   saves booking     <- double booking!
```

Both checks happened before either booking was saved, so both said "yes". We need to make the second person wait until the first one is finished.

#### The solution: `transaction.atomic` + `select_for_update`

```python
# stays/services.py (simplified)
@transaction.atomic
def create_booking(*, homestay, guest, check_in, check_out, guests, note=""):
    locked = Homestay.objects.select_for_update().get(pk=homestay.pk)   # take the key

    # ... check rules, check for overlap ...

    return Booking.objects.create(...)                                  # save, then give the key back
```

Explained simply:

- `transaction.atomic` makes the operation all-or-nothing. If every step succeeds, the changes are committed together. If an error occurs, the transaction is rolled back, preventing a partially created booking.
- `select_for_update()` locks the selected database row until the transaction finishes. Another request trying to lock the same homestay must wait, then recheck availability.

Now the same scenario plays out safely:

```text
Ram:    takes the key -> checks (free) -> saves booking -> returns the key
Sunita: waits ......................................... gets the key -> checks (NOT free) -> refused
Sunita sees: {"detail": "These dates are not available."}
```

> **Why lock the Homestay and not the Booking?** Because the booking Sunita would conflict with does not exist yet when she checks. The homestay row always exists, so it makes a perfect lock. It also only blocks people booking that one homestay, not the whole site.

The host's "block dates" action (`block_dates`) uses the same lock, so a guest booking a night and a host blocking that night cannot both succeed.

#### The booking status workflow

```text
                 host confirms                   after check-out
   pending  ───────────────────▶  confirmed  ───────────────────▶  completed
      │  \                            │                          (daily command)
      │   \ host rejects              │
      │    └──────────▶ rejected      │
      │                               │
      └───── guest cancels ───────────┴──────▶ cancelled
        (at least 2 days before check-in)
```

| Change | Who | Rule |
| --- | --- | --- |
| pending → confirmed | Host who owns the listing | Only from pending, and only before the check-in date |
| pending → rejected | Host who owns the listing | Only from pending |
| pending → rejected | A management command | Automatically, when nobody answered and the check-in date has passed |
| pending or confirmed → cancelled | The guest who booked | At least 2 days before check-in |
| confirmed → completed | A management command | Only after the check-out date has passed |

Only pending and confirmed bookings block dates. Rejected, cancelled and completed ones do not.

#### Reviews

A booking can be reviewed once, and only when its status is completed. The review function locks the booking row so a double-click cannot create two reviews, and the database also enforces it (`OneToOneField`).

### The Blog: rich text and sanitization

#### How the rich-text editor works

- Staff write posts in Django admin. The body field uses CKEditor 5, a word-processor-like editor (headings, bold, links, lists, quotes, image upload).
- CKEditor saves the body as HTML, for example `<h2>Title</h2><p>Hello <strong>world</strong></p>`.
- The API sends that HTML to the frontend, which displays it.
- Only staff can upload images in the editor (`CKEDITOR_5_FILE_UPLOAD_PERMISSION = "staff"`).

#### Why we need sanitization

HTML can contain dangerous code, for example:

```html
<p>Nice post</p>
<script>stealEveryonesData()</script>
<img src="x" onerror="stealEveryonesData()">
```

If this content were rendered without sanitization, a visitor's browser could execute the injected code. This is a cross-site scripting (XSS) attack. It can happen if an account is compromised or unsafe HTML is added to a post.

> Sanitizing means: keep only a short list of safe tags, and throw away everything else. It works like airport security. Only items on the allowed list get through.

We sanitize twice (defence in depth):

| Layer | Where | When | Tool |
| --- | --- | --- | --- |
| 1 | Django, `blog/sanitize.py`, called from `Post.save()` | When a post is saved | nh3 |
| 2 | Next.js, `src/lib/html.ts` | Right before the page renders | sanitize-html |

What the allow-list keeps: paragraphs, headings (h2-h4), bold/italic/underline, links, lists, quotes, images and hr. What it removes: `<script>`, `onclick=` and `onerror=` handlers, and `javascript:` links. Links also get `rel="noopener noreferrer"`.

> **Note:** when adding an editor feature such as tables, its permitted HTML tags must also be added to both allow-lists. Otherwise, the sanitizers will remove them.

#### Comments

- A logged-in user can post a comment. It is saved with `is_approved = False`.
- It does not appear publicly until staff tick approved in Django admin.
- The API never accepts `is_approved`, `user` or `post` from the client. The server decides those.

#### Draft and scheduled posts

The public API only returns posts where `status = published` and `published_at` is not in the future. Drafts and scheduled posts do not exist as far as the public API is concerned.

### Other things the backend does

- **One error shape.** `config/exceptions.py` makes errors look like `{"detail": "..."}` (or normal DRF field errors like `{"guests": ["..."]}`), so the frontend only handles two shapes.
- **Pagination.** Lists return 12 items per page: `{count, next, previous, results}`.
- **Rate limiting.** Login, price quotes, booking creation and comments are throttled so bots cannot spam them (`config/throttling.py`).
- **Server-side price.** No serializer has a price field for bookings, so the client physically cannot send one.
- **Stable URLs.** Homestay and post slugs are generated once and never change, even if the title is edited.
- **Logout really logs out.** The refresh token is blacklisted in Django on logout, so a copied token stops working immediately.
- **API docs.** Swagger UI is at <http://localhost:8000/api/docs/> and it is a great place to try endpoints.

---

## 4. Frontend overview

The frontend lives in a separate folder, `yatra-frontend/`, and is built with Next.js 15 (App Router).

```text
yatra-frontend/
├── .env.local                 # API_URL and SITE_URL (NOT committed)
├── next.config.ts             # Image domains, Server Action upload limit
└── src/
    ├── middleware.ts          # Runs before pages: refreshes tokens, guards /dashboard and /host
    ├── app/                   # PAGES (each folder = a URL)
    │   ├── page.tsx           # Home page
    │   ├── layout.tsx         # Navbar + footer wrapper for every page
    │   ├── login/             # Login page and form
    │   ├── homestays/         # Search list and [slug] detail page (+ booking widget)
    │   ├── blog/              # Post list and [slug] post page (+ comments)
    │   ├── dashboard/         # Guest area: my bookings
    │   ├── host/              # Host area: listings, photos, blocked dates, requests
    │   └── api/auth/          # Login and logout route handlers (set/clear cookies)
    ├── lib/                   # LOGIC (no visuals)
    │   ├── api.ts             # The one function that calls Django from the server
    │   ├── session.ts         # getSession(), requireRole()
    │   ├── auth-cookies.ts    # Cookie names and options
    │   ├── jwt.ts, refresh.ts # Read token claims, refresh tokens
    │   ├── stays.ts, blog.ts, host.ts   # Data-fetching functions
    │   ├── schemas.ts         # Zod form rules
    │   └── types.ts           # TypeScript shapes of API data
    └── components/            # Reusable UI: navbar, footer, cards, pagination, skeletons
```

### How to think about it

- `src/app` contains the application pages. For example, `homestays/[slug]` handles routes such as `/homestays/example-homestay`.
- `src/lib` = the plumbing. The most important file is `api.ts`.
- `src/components` contains reusable interface components.

### Server Components and Client Components

- Most pages are Server Components. They fetch data from Django on the server and send finished HTML to the browser. This is great for SEO, because search engines see the full page.
- Only things that need clicks and typing (forms, the booking widget, the calendar, dropdowns) are Client Components (`"use client"`).

### How login stays secure

Many beginner apps store the login token in `localStorage`. That is risky: if a hacker injects any JavaScript into the page, they can read it and steal the account.

We do it differently:

1. The user submits the login form. It goes to a Next.js route handler (`/api/auth/login`), not directly to Django.
2. That handler calls Django's `/auth/token/` and receives an access token and a refresh token.
3. The handler stores both in `httpOnly` cookies. The browser keeps them but JavaScript cannot read them, not even our own code.
4. The tokens never appear in the page, the network responses to the browser, or `localStorage`.
5. When a page needs private data (like "my bookings"), the Next.js server reads the cookie and calls Django with `Authorization: Bearer <token>`. The browser never sees this step.
6. On logout, the route handler sends the refresh token to Django's `/auth/logout/` to be blacklisted, then deletes both cookies.

```text
Browser ──(cookie, unreadable by JS)──▶ Next.js server ──(Bearer token)──▶ Django
```

The cookies are also `SameSite=Lax` (other sites can't trigger actions with them) and `Secure` in production (HTTPS only).

### Server Actions (how buttons talk to Django)

When the user clicks "Request to book", "Cancel" or "Upload photo", the button calls a Server Action: a function that runs on the server (`"use server"`). It:

1. Validates the input with Zod (Server Actions are public endpoints, so never trust the input).
2. Calls Django through `api()`, attaching the token from the cookie.
3. Returns a simple result (`ok` or an error message) for the UI to display.

### Keeping the session fresh: `middleware.ts`

Access tokens are short-lived (30 minutes). The middleware runs before each page and:

- Refreshes the access token using the refresh cookie when it is about to expire.
- Guards `/dashboard` (guests only) and `/host` (hosts only), and redirects everyone else.
- Keeps logged-in users away from `/login`.

The middleware only decides which page to show. It does not verify token signatures. Django verifies the token on every API call, so a forged cookie never gets any data. Pages also call `requireRole()` as a second guard.

### Other frontend details

- **Filters live in the URL** (`/homestays?district=Kaski&guests=4`), so searches can be bookmarked and shared.
- **Live price quote.** The booking widget asks Django for the price whenever dates change. The frontend never calculates or sends a price.
- **Date pickers** disable impossible check-out dates (before check-in, or more than 14 nights away).
- **Loading UX.** A top progress bar and skeleton screens appear instantly when clicking links.
- **Blog HTML is sanitized again** before being shown (`src/lib/html.ts`).

---

## 5. API endpoints summary

All routes start with `/api/v1/`. Lists are paginated (12 per page).

### Auth

| Method | URL | What it does | Who |
| --- | --- | --- | --- |
| POST | `/auth/token/` | Log in, get tokens + user | Anyone |
| POST | `/auth/token/refresh/` | Get a new access token | Anyone |
| POST | `/auth/logout/` | Blacklist a refresh token (log out) | Anyone |
| GET | `/auth/me/` | Current user and role | Logged in |

### Stays (public)

| Method | URL | What it does | Who |
| --- | --- | --- | --- |
| GET | `/homestays/` | Search list. Filters: district, min_price, max_price, guests, check_in + check_out, search, ordering | Anyone |
| GET | `/homestays/{slug}/` | Detail with images, amenities, host name, average rating | Anyone |
| GET | `/homestays/{slug}/availability/?month=2026-12` | Booked and blocked dates for a month | Anyone |
| GET | `/homestays/{slug}/reviews/` | Reviews for a homestay | Anyone |

### Host dashboard

| Method | URL | What it does | Who |
| --- | --- | --- | --- |
| GET / POST | `/host/homestays/` | My listings / create one | Host |
| GET / PATCH / DELETE | `/host/homestays/{slug}/` | View / edit / hide my listing (DELETE only hides it) | Host (owner) |
| POST | `/host/homestays/{slug}/images/` | Upload a photo | Host (owner) |
| PATCH / DELETE | `/host/homestays/{slug}/images/{id}/` | Change caption/order / delete a photo | Host (owner) |
| GET / POST / DELETE | `/host/homestays/{slug}/blocked-dates/` | List / block / unblock dates (DELETE `...?date=YYYY-MM-DD`) | Host (owner) |
| GET | `/host/bookings/?status=pending` | Booking requests for my listings | Host |
| POST | `/host/bookings/{id}/confirm/` and `/reject/` | Accept (before check-in) or reject a request | Host (owner) |

### Bookings (guest side)

| Method | URL | What it does | Who |
| --- | --- | --- | --- |
| POST | `/bookings/quote/` | Price preview: nights, total, available? | Anyone |
| GET / POST | `/bookings/` | My bookings / request a booking | Guest |
| GET | `/bookings/{id}/` | One of my bookings | Guest (owner) |
| POST | `/bookings/{id}/cancel/` | Cancel (2+ days before check-in) | Guest (owner) |
| POST | `/bookings/{id}/review/` | Review a completed stay (once) | Guest (owner) |

### Blog

| Method | URL | What it does | Who |
| --- | --- | --- | --- |
| GET | `/posts/` | Published posts. Filters: category, search | Anyone |
| GET | `/posts/{slug}/` | One post with its featured stay | Anyone |
| GET | `/post-categories/` | List of categories (for filter chips) | Anyone |
| GET | `/posts/{slug}/comments/` | Approved comments | Anyone |
| POST | `/posts/{slug}/comments/` | Add a comment (hidden until approved) | Logged in |

### HTTP status codes

| Code | Meaning here |
| --- | --- |
| 200 / 201 / 204 | Success / created / success with no body |
| 400 | Invalid input or a broken business rule |
| 401 | Not logged in (or token expired) |
| 403 | Logged in, but the wrong role |
| 404 | Not found, or not owned by the current user (we hide other people's data this way) |
| 429 | Too many requests (rate limit) |

---

## 6. Running the project locally

The local environment requires Python 3.12 and Node.js 20 or later. Keep both project folders in the same parent directory:

```text
yatra-backend/
yatra-frontend/
```

The project uses SQLite. Django creates the `db.sqlite3` database file automatically, so a separate database server is not required.

### Backend

```bash
cd yatra-backend
python3.12 -m venv .venv
source .venv/bin/activate              # Windows: .venv\Scripts\activate
uv pip install -r requirements.txt
```

Create a `.env` file (copy it from `.env.example`):

```env
SECRET_KEY=dev-only-change-me
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:3000
```

Then build the database and start the server:

```bash
python manage.py migrate
uv run manage.py createsuperuser       # becomes a staff user automatically
uv run manage.py runserver
```

Then open:

- API docs: <http://localhost:8000/api/docs/>
- Admin: <http://localhost:8000/admin/>

### Frontend

```bash
cd yatra-frontend
npm install
```

Create `.env.local` (copy it from `.env.example`):

```env
API_URL=http://127.0.0.1:8000/api/v1
SITE_URL=http://localhost:3000
```

```bash
npm run dev
```

Open <http://localhost:3000>. The Django server must be running too.

### Staff tasks in Django admin

The database is initially empty. Log in to `/admin/` with the superuser account and create at least one host and one guest account for testing.

- **Create a user:** Users, then Add. Pick a role (guest or host).
- **Write a post:** Posts, then Add. Use the editor, set status to Published.
- **Approve a comment:** Comments, tick is approved (or use the bulk action).