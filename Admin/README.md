# Sunni Dawate Islami — Admin Panel / CMS (Frontend only)

A production-quality **React + Vite + JavaScript + Tailwind CSS** administration panel that acts as the
**central content management system** for both the public **website** and the **mobile application**.

```
            ADMIN PANEL (this project)
                     │
             Backend REST API  (to be built)
                     │
                 Database
                     │
        ┌────────────┴────────────┐
     Website                  Mobile App
```

Content is created **once**, published **once**, and consumed by every connected platform.
There are **no duplicate platform-specific CMS forms**.

---

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | React 19 (JavaScript only — `.js` / `.jsx`) |
| Bundler | Vite |
| Styling | Tailwind CSS v4 |
| Routing | React Router |
| Icons | lucide-react |
| HTTP | Axios (centralised instance + interceptors) |
| State | React Context + custom hooks |

No TypeScript · No Next.js · No Firebase · No Supabase · No backend · No mobile app · No public website.

---

## Getting started

```bash
npm install
cp .env.example .env     # then edit VITE_API_BASE_URL
npm run dev              # http://localhost:5173
npm run build            # production build in dist/
npm run preview          # preview the production build
```

### Environment variables

Only **public** configuration is allowed in the frontend. Never place secrets, private keys or
service credentials here.

```
VITE_API_BASE_URL=https://api.example.com/api
```

* If `VITE_API_BASE_URL` is **not set**, the panel runs in *placeholder mode*: every service resolves
  clearly-marked placeholder data so the whole UI can be reviewed without a backend.
* As soon as it **is set**, every service calls the real REST endpoints through `src/services/api.js`.

### Demo sign-in (placeholder mode)

Any valid email + a password of 6+ characters opens the panel. Real authentication hits
`POST /auth/login` once the backend exists.

---

## Folder structure

```
src/
  components/
    layout/      AdminLayout, AdminSidebar, AdminTopbar, Breadcrumbs, PageHeader
    common/      Button, Card, Badge/StatusBadge/ChannelBadges, StatCard, Tabs,
                 RowActions, States (loading/empty/error/placeholder), Charts
    forms/       FormControls (Input, Textarea, Select, MultiSelect, TagInput,
                 Toggle, Checkbox, DateInput, TimeInput, FormGrid, FormSection),
                 RichTextEditor
    tables/      DataTable (search, sort, pagination, filters, column visibility,
                 row actions, bulk selection/delete, mobile cards)
    modals/      Modal, ConfirmDialog
    upload/      FileUpload (image / pdf / audio / video, drag & drop, progress)
    content/     PublishingPanel (status + channels: website / app)
    lectures/    AudioPlayer
  pages/
    auth/ dashboard/ quran/ content/ lectures/ news/ events/ media/
    announcements/ organization/ website/ app/ users/ roles/ logs/ settings/
  services/      api.js + auth, quran, content, lecture, news, event, media,
                 center, website, app, user, settings (+ resourceService factory)
  hooks/         useResource, useDocument, useForm, useDebounce
  context/       AuthContext, ToastContext
  routes/        AppRoutes.jsx, ProtectedRoute.jsx, navigation.js
  utils/         cn, format, validators, storage, constants
  data/          mockData.js  (placeholder data — delete after API integration)
  styles/        (design tokens live in src/index.css @theme)
```

---

## Routes

| Public | Protected |
| --- | --- |
| `/login` | `/dashboard` |
| `/forgot-password` | `/quran`, `/quran/surahs`, `/quran/surahs/:id`, `/quran/pdf` |
| | `/content`, `/content/new`, `/content/:id` |
| | `/lectures`, `/lectures/new`, `/lectures/:id` |
| | `/news`, `/news/new`, `/news/:id` |
| | `/events`, `/events/new`, `/events/:id` |
| | `/media`, `/media/photos`, `/media/videos`, `/media/audio` |
| | `/announcements` |
| | `/organization/about|mission|vision|values|history`, `/organization/leadership`, `/organization/centers`, `/organization/contact` |
| | `/website/homepage`, `/website/sections`, `/website/navigation`, `/website/footer`, `/website/seo` |
| | `/app/content`, `/app/settings`, `/app/downloads`, `/app/notifications` |
| | `/users`, `/roles`, `/activity-logs`, `/settings` |

Every protected route is wrapped by `ProtectedRoute`; unauthenticated users are redirected to `/login`
with the original location preserved.

---

## Where to connect the REST API

1. **`src/services/api.js`** — the single Axios instance.
   * `baseURL` = `import.meta.env.VITE_API_BASE_URL`
   * request interceptor attaches `Authorization: Bearer <token>`
   * response interceptor normalises errors into `ApiError` and broadcasts `401` to `AuthContext`
2. **`src/services/resourceService.js`** — `createResourceService(path, seed)` / `createDocumentService(path, seed)`
   generate the CRUD calls used by every module. Delete the `seed` fallbacks once the API is live.
3. **Module services** map 1:1 to backend resources:

```
POST  /auth/login                 POST /auth/forgot-password
POST  /auth/logout                GET  /auth/me

GET|POST        /quran/surahs          GET|PUT|DELETE /quran/surahs/:id
GET             /quran/surahs/:id/ayahs
POST            /quran/ayahs           PUT|DELETE     /quran/ayahs/:id
GET|POST|PUT    /quran/pdf

GET|POST /content   GET|PUT|DELETE /content/:id
GET|POST /lectures  GET|PUT|DELETE /lectures/:id
GET|POST /news      GET|PUT|DELETE /news/:id
GET|POST /events    GET|PUT|DELETE /events/:id
GET|POST /media     POST /media/upload   DELETE /media/:id
GET|POST /centers   /leadership   /organization/pages
GET|PUT  /website/homepage  /website/footer  /website/seo   CRUD /website/navigation
GET|PUT  /app/settings      /app/content     CRUD /app/notifications
CRUD     /users  /roles  /announcements      GET /activity-logs
GET|PUT  /settings
```

4. **File storage** — `mediaService.uploadFile()` is the only place that touches file bytes. Swap its
   body for your object-storage/CDN flow (S3, Cloudinary, custom) and every upload UI in the CMS
   follows automatically. Nothing is uploaded to a third-party service today.
5. **Push notifications** — `/app/notifications` is frontend only. Delivery (FCM or another provider)
   must run server-side; provider credentials must never reach this panel.

---

## Architecture highlights

* **Create once → publish everywhere.** `PublishingPanel` attaches `status`, `publishDate` and
  `channels: ["website", "app"]` to every content record. The `ChannelBadges` component shows at a
  glance which consumers receive an item.
* **Quran is two separate systems** — structured Surah/Ayah data (`/quran/surahs`) and the Quran PDF
  (`/quran/pdf`, intended for offline bundling in the mobile app). They never share state.
* **RBAC ready** — roles + permission matrix (module × action) and `hasPermission()` in `AuthContext`.
* **Consistent UX** — every page has a title, description, primary action, search where relevant, and
  loading / empty / error / success states.
* **Accessibility** — semantic landmarks, skip link, labelled form controls, ARIA attributes on
  dialogs/menus/tables, visible focus rings, keyboard-operable menus and modals (Esc to close).
* **Responsive** — fixed sidebar ≥1024px, slide-out drawer below, tables collapse into cards on mobile;
  verified from 320px to 1440px+.
* **Security** — tokens held in memory with opt-in persistence (`utils/storage.js`); the recommended
  production setup is a short-lived access token + httpOnly refresh cookie issued by the API.

---

## Placeholder content policy

No real Sunni Dawate Islami leaders, addresses, phone numbers, statistics, history, claims or social
media URLs are included. Everything is explicitly labelled placeholder (see `PlaceholderNotice`
banners) and lives in `src/data/mockData.js` so it can be deleted in one step.
