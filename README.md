# Generation Album

A simple family-tree album for the web. Add a father and mother, then their sons and daughters with photos, and link every generation to the next one. Open any generation with one tap, share it with family, or keep it private.

The website is a small **installable web app (PWA)**: `index.html` plus a manifest, a service worker and the icons. It is hosted on GitHub Pages and can be installed from the Chrome menu. The data is stored in **your own Google Sheet** and the photos in **your own Google Drive folder**, through a small **Google Apps Script** backend. No server and no paid service is needed.

---

## Features

- **Accounts:** sign up and log in with email and password. A forgot-password mail with a temporary password is supported.
- **Generations:** each generation has a Father and a Mother. Under them you add Sons and Daughters, each with a name, a photo and a married or unmarried status.
- **Linked generations:** a married son or daughter (and the father or mother) gets a **+** button until their own family generation is added. After that it becomes an **arrow** button that opens it.
- **Photos in Google Drive:** photos are compressed in the browser and saved in your Drive folder. Nothing is stored on a third-party image host.
- **Person UID:** every Father, Mother, Son and Daughter gets a 4-digit ID shown as **UID-7548** (see the person's details). It is unique in the whole sheet. A person who sits in two generations (Son in his parents' one, Father in his own) has the same UID in both.
- **Direct Connect:** when adding a Son or Daughter, or filling an empty Father / Mother card, tap **Direct Connect** and type the **Generation ID + UID** of a person who is already in another generation. His / her name and photo are taken from there and the two generations are linked (the arrow button opens the other one). Rules: a Son / Daughter can be connected as Father / Mother of a new family, and a Father / Mother as Son / Daughter of a new family; the gender must match; a person who is already connected on that side cannot be connected again. A private generation of another account can be used only if it is shared with you.
- **Drive folders per generation and member:** photos are saved as `Photo folder / GenID / UID-xxxx / photo`. The GenID folder is made when a generation is created and a UID folder is made when a member (Father, Mother, Son, Daughter) is added. When a generation is deleted, its empty folders go to the Drive bin; a folder that still holds a photo used by another generation stays.
- **Hide a photo:** any person's photo can be hidden. A hidden photo is never sent to viewers or to the public, only to the owner and to admin-mode people.
- **Public or Private:** each generation can be made public (anyone who has its link can open it) or private.
- **Sharing with two modes:**
  - **View Mode:** can only look at the generation.
  - **Admin Mode:** can edit and update that one generation and can add the family generation of a married person. The new generation belongs to that person. Admin Mode cannot transfer, share, change Private/Public or delete the generation.
  - The owner can add people, switch their mode, or remove them at any time.
- **Transfer:** the owner can transfer a generation (and the generations below it) to another account after confirming the password.
- **Autosave:** changes are saved automatically. If the same family is edited from two phones, the site warns about the conflict instead of overwriting.
- **Languages:** the site is English by default. The menu has a **Language** option (and guests get a small language button on the first page) with 17 more languages: Hindi, Bengali, Marathi, Telugu, Tamil, Urdu, Gujarati, Kannada, Malayalam, Punjabi, Spanish, French, Arabic, Portuguese, Indonesian, Russian and Chinese. Urdu and Arabic switch the text to right-to-left. The choice is remembered on the phone.
- **Fast start:** the site remembers the logged-in user, so the home page loads with one server call.
- **Demo mode:** if `API_URL` is empty, the site runs with data stored only in the browser, which is useful for trying it out.

## How it works

```
Browser (index.html on GitHub Pages)
        │  fetch (POST, JSON)
        ▼
Google Apps Script web app  ──►  Google Sheet  (Users, Sessions, Generations, GenShares)
        │
        └──────────────────────►  Google Drive  (photo files)
```

### Sheet tabs

| Tab | Columns |
|---|---|
| `Users` | UserID, Name, Email, PasswordSalt, PasswordHash, Created, LastLogin |
| `Sessions` | TokenHash, UserID, Expires |
| `Generations` | Email, GID, Names, Images, Convertor, Marriage, LinkedGID, Updated, Visibility, Hide, UIDs |
| `GenShares` | GID, Viewers |

One row is one generation. The list columns (including `UIDs`) are comma separated and in the same order (Father, Mother, Son, Daughter…). `Email` is the admin (owner) of the generation.

`Viewers` stores a list of pairs, for example:

```
"person1@gmail.com,V Mod","person2@gmail.com,E Mod"
```

`V Mod` is View Mode and `E Mod` is Admin Mode.

Passwords are stored only as a salted hash. Session tokens are stored only as a hash.

## Files

| File | What it is |
|---|---|
| `index.html` | The complete website (HTML, CSS and JavaScript in one file) |
| `manifest.webmanifest` | App name, colours and icons, so Chrome can install the site as an app |
| `sw.js` | Service worker. Keeps the app shell so the app opens fast. It never caches your data or photos |
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, `favicon-32.png` | App icons |
| `_headers` | Optional headers file (used by hosts such as Netlify / Cloudflare Pages; GitHub Pages ignores it) |
| `favicon.ico`, `favicon.svg` | Browser tab icons |
| `Generation_gs.txt` | The Google Apps Script backend. Paste it into the Apps Script editor. It does not need to be hosted |
| `Gallery_gs.txt` | The Apps Script backend of the Gallery (photos, videos and the video relay `vRead`), for its own separate Google Sheet (see "Gallery sheet" below) |
| `README.md` | This file |

## Install as an app

The site works as an app on a phone, tablet or computer. It needs to be opened over **https** (GitHub Pages does this).

**Android (Chrome):** open the site, tap the **⋮ menu**, then **Install app** (or **Add to Home screen**). The app icon appears on the home screen and opens full screen, without the address bar.

**iPhone (Safari):** tap **Share**, then **Add to Home Screen**.

**Computer (Chrome / Edge):** click the **install icon** at the right end of the address bar, or open the **⋮ menu** and choose **Install Generation Album**.

If the install option does not show, open the site once, wait a few seconds and open the menu again. After you publish a new version, the installed app updates itself the next time it is opened (change `VERSION` in `sw.js` so the old copy is replaced).

## Setup

### 1. Backend (Google Sheet + Apps Script)

1. Create a new Google Sheet.
2. Open **Extensions → Apps Script**, delete the old code and paste the full content of `Generation_gs.txt`. Save.
3. Create a folder in Google Drive for the photos and share it as **Anyone with the link → Viewer**. Copy the folder ID from its address (the text after `/folders/`).
4. In the script, put your folder ID(s) into `DRIVE_FOLDER_IDS`. More folders (also from other Gmail accounts, shared with the script account as **Editor**) can be added. Photos are saved straight in these folders; there are no GenID / UID sub folders any more.
5. In the editor run these functions once and click **Allow** each time:
   - `setup` (creates the tabs and headers)
   - `authorizeDrive`
   - `authorizeMail` (sends a test mail to `ADMIN_EMAIL`)
6. **Deploy → New deployment → Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
7. Copy the web app URL that ends with `/exec`.

> After **any** change in the script you must go to **Deploy → Manage deployments → Edit → Version: New version → Deploy**. Without this the old code keeps running.

### 2. Website (GitHub Pages)

1. Open `index.html` and find this line:

   ```js
   const CONFIG = { API_URL: '...' };
   ```

   Put your web app URL (the `/exec` one) between the quotes.
2. Upload **all files of the zip except `Generation_gs.txt` and `Gallery_gs.txt`** (those two are only for Apps Script) to the root of your repository. `index.html` must stay in the root, next to `manifest.webmanifest`, `sw.js` and the `icons` folder.
3. Go to **Settings → Pages**, choose the branch (`main`) and the folder `/ (root)`, and save.
4. After a minute the site opens at `https://USERNAME.github.io/REPO/`.

### 3. First test

Sign up with a test account, create a generation, add a person with a photo, then share it with a second account in both modes.

## Gallery sheet (separate Google Sheet)

The website uses **two Google Sheets**: one for the Generations (users, families, shares) and one only for the Gallery.

| | Generations sheet | Gallery sheet |
|---|---|---|
| Script file | `Generation_gs.txt` | `Gallery_gs.txt` |
| Website setting | `CONFIG.API_URL` | `CONFIG.GALLERY_URL` |
| Tabs | Users, Sessions, Generations, GenShares | **one tab per Generation**, named with the GenID |

**A Gallery tab.** Row 1 holds the column names: the first column is the GenID, then one column per member named with the member's UID, e.g. `12345678 | 7548 | 2291`. Every photo or video is one cell under its column (GenID column = photos of the generation, UID column = photos of that member). A new generation gets its tab, a new member gets a new column.

**The two buttons on a generation page.** The picture button opens the gallery of the generation (the GenID column). The **Upload** button next to it lets you choose photos and videos right away: the gallery opens and puts them into the GenID column. On a member card the gallery button opens that member's gallery (the UID column), which has its own Upload button.

**The gallery** is the Cloud Gallery system. It is **part of `index.html`** (no separate page): it opens full screen on top of the album and the phone's Back button closes it. It has Gallery, Camera, Folders and Menu tabs, select / move / download / share, favorites, Trash (30 days), viewer with slideshow, videos up to 100 MB. The Folders tab shows `Generation <GenID>` and one folder per member. There is no separate login page: it uses the login of the album. The owner and admin-mode people can upload, move, favorite, delete and **hide** photos (hidden photos are never sent to viewers). Everyone who may read the generation sees the visible photos.

**Setup**

1. New Google Sheet, **Extensions → Apps Script**, paste `Gallery_gs.txt`, Save.
2. Set `GEN_SHEET_ID` (ID of the **Generations** sheet, the text between `/d/` and `/edit`) and `DRIVE_FOLDER_IDS`. Both sheets must belong to the same Google account; every folder must be shared with that account as **Editor**.
3. Run `setup` (Allow), **`authorizeUpload` (Allow: lets the script upload and stream videos)**, `checkConnection`, then `syncAll` (makes tabs and columns for the generations that already exist).
4. Photos of the old gallery: run `importGallery` once (again if it says time is over). Nothing is moved or deleted.
5. **Deploy → New deployment → Web app** (Execute as **Me**, access **Anyone**), copy the `/exec` URL.
   **Test it:** open `<that /exec URL>?check=1` in the browser. It must show `"ok":true`; otherwise it lists in plain words what is wrong (wrong `GEN_SHEET_ID`, a photo folder that cannot be opened, ...). Fix it, deploy a **New version**, open the link again.
6. In the Generations script set `GALLERY_SHEET_ID` to the ID of the Gallery sheet, so a new generation / member gets its tab / column at once, and deploy a **New version**. (Without it they are made the first time the gallery is opened.) Then run `syncGalleryAll` once there, to make the tabs of the generations that already exist.
   **Test it:** open `<the Generations /exec URL>?check=1` in the browser. It says in plain words if `GALLERY_SHEET_ID` is missing or wrong, or if some generations still have no Gallery tab.
7. In `index.html` put both URLs into `CONFIG` (`API_URL` and `GALLERY_URL`).
8. Upload `index.html`, `sw.js` and the other files to GitHub (the gallery is inside `index.html`).

**If an upload does not work:** (1) open the Gallery URL with `?check=1` (see above); (2) the error text now stays on the screen for about 9 seconds; (3) make sure both scripts were deployed as a **New version** after the last code change; (4) if the script is not inside the Gallery sheet, set the Script Property `GALLERY_SHEET_ID`.

**Several Drive folders.** Uploads are shared out over the folders of `DRIVE_FOLDER_IDS`; if one cannot be written the next is tried. A file uploaded by the script is **owned by the account that runs the script**, so it uses that account's Drive space even if the folder belongs to another Gmail account. Extra folders organise files; they do not add free space.

## Settings in this build

- `ADMIN_EMAIL` (top of both scripts) is the main admin mail. At the moment it is used for the `authorizeMail` test mail only; no login rule depends on it.
- `GALLERY_SHEET_ID` (Generations script) and `GEN_SHEET_ID` (Gallery script) point to each other's sheet; `DRIVE_FOLDER_IDS` holds the 8 photo / video folders in both scripts.
- `CONFIG.API_URL` and `CONFIG.GALLERY_URL` in `index.html` hold the two `/exec` URLs. After every script change deploy a **New version**; a brand-new deployment gives a new URL that must be put into `CONFIG` again.

## DrivePlayer (video player, plays a video by its Google Drive file ID)

The gallery plays videos with its own player (play / pause, seek bar, 10 s back / forward, full screen). It is part of `index.html` and
works from the **Drive file ID** only. Order of work, the first one that works is used:

1. **Stream** - the service worker (`sw.js`, path `/__dv/<fileId>.mp4`) answers the video's Range requests with 4 MB parts read from Drive by the
   Gallery script (`vRead`). The video starts after the first part, seeking works, the next part is read ahead. Needs the website on **https**
   (GitHub Pages) with the service worker active.
2. **Download** - without a service worker the parts are loaded first (percent shown), then the video plays. Loaded videos are kept in memory (last 3).
3. **Direct** Drive download link, 4. **Embed** Google's own player (last resort).

Use in the code: `plLoad({ url: '<driveFileId>' })` opens the player for one file, `stopVideo()` closes it.
The Gallery script checks the same rules as the gallery for every file (the file must be in the generation's tab, hidden files only for owner / admin mode).

## Updating from the version without person UIDs (v7)

Do this in order:

1. Paste the new `Generation_gs.txt` into Apps Script and save.
2. Run `setup` once (adds the new `UIDs` column).
3. Run `addUids` once. It gives every existing person a UID (a person in two generations gets the same UID in both). It does not change any "Updated" stamp.
4. Deploy a **New version**.
5. Upload the new website files (`index.html` and `sw.js`).

An open copy of the old website gets the message "The website was updated. Please close and open the app" when it tries to save - this is expected.

## Updating from the old version (the one with UID login)

Do this in order:

1. Paste the new `Generation_gs.txt` into Apps Script and save.
2. Run `removeUidColumns` once. It deletes the UID columns and keeps every hidden photo hidden.
3. Run `convertGenSharesToModes` once. It converts the old share lists into the new format. Old entries become View Mode.
4. Deploy a **New version**.

## Notes and limits

- The first request after the script has been idle can take a few seconds. This is Google's cold start of Apps Script and not a problem in the site.
- Anyone who has the **link of a Drive photo** can open it. Hidden photos are not shown by the site, but if you need strong secrecy for photos, keep the Drive folder private and do not make the photos public.
- Public generations can be opened only by someone who has its Generation ID or the link. There is no search.
- Free Google accounts have daily quotas for Apps Script (emails, runtime and URL fetches). A family-sized album stays far below them.
- A UID has 4 digits, so a sheet can hold at most **9000 different people**.
- Deleting a person who has his / her own family generation (also a person that was added with Direct Connect) deletes that family generation too, as before. The delete confirmation says so.
- The new Direct Connect texts are English only for now (other languages show them in English).
- This project is not tested against a large number of users.

## Tech

- HTML, CSS and plain JavaScript (no framework, no build step), installable as a PWA
- Google Apps Script (backend), Google Sheets (database), Google Drive (photos)
- Fonts: DM Sans and Fraunces (Google Fonts)

## License

Add the license you want here (for example MIT), or keep the project private for family use.
