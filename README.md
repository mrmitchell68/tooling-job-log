# Tooling Job Log v2

An offline-first PWA for building mold/job reference sheets on the injection molding floor. It's built for one-handed use on an Android phone in Chrome. There's no login and no server for the main app. Everything is stored on the phone (jobs in localStorage with a second copy in IndexedDB, photos in IndexedDB), and from 2.10.0 it can back itself up to Google Drive every day.

```
index.html             the whole app (HTML + CSS + JS, no build step)
manifest.webmanifest   PWA manifest (name, short_name "Job Log", start_url ./, standalone, navy theme)
sw.js                  service worker: caches the app shell + CDN libs (OCR, pdf.js, fonts) for offline use,
                       plus the background-removal model in its own runtime cache (not precached)
bgworker.js            Web Worker that loads @imgly/background-removal on first use and returns the cutout mask
vendor/                digits.json: small handwritten-digit reader (int8 weights, trained on MNIST) for machine settings sheets;
                       jsPDF 4.2.1 UMD (MIT, see jspdf.LICENSE.txt): builds scan PDFs on the phone, precached for offline;
                       pdf.js 3.11.174 (pdf.min.js + pdf.worker.min.js, Apache-2.0, see pdfjs.LICENSE.txt): reads PDFs
                       (scanning, shrinking big PDFs, restoring pictures); loaded from here first, CDN as fallback
icons/                 icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png, favicon-64.png
shots/                 412×915 phone screenshots
tests/                 Playwright end-to-end tests (test.py, test_refsheet.py, test_arrange.py, test_cleanup.py, test_scanfields.py, test_realforms.py, test_drive.py) + fixture generators
```

All URLs are relative, so it runs from any path: `https://<user>.github.io/<repo>/`, a subfolder, or localhost.


## What's new in 2.25.1

- A saved AI key that is refused switches the AI reader off and says so once. It no longer tries again for every photo.
- Press screens scanned into a job with no machine type use the right machine's sheet (TMC or Yizumi), and saving sets the machine type.

## What's new in 2.25.0 — The TMC screen reader, rebuilt

- The photo is laid over a stored map of each TMC screen (Machine Monitor, Clamp & Ejector, Screw & Carriage, Injection & Cushion, Corepull, Temperature) until the boxes and headings line up. Amber light alone is used to find the screen, so white reflections, the cover and the frame don't get in the way. Small, tilted and partly cut-off screens work.
- Every number has a fixed place on the screen and is read by two separate small networks. If they don't agree, or are unsure, the number is red with its piece of the photo: **✓ It's right**, or type the right one. A number with an 8 always asks, because a blurry 0 can look like an 8.
- **✓ Check all matching** checks the rows where both reads match; red rows, rows that differ from the job and photos that disagree stay unchecked. Two photos of the same screen: the settled number wins.
- Closing or applying with nothing checked warns first. New from the screen: injection pressure, cold start time, heater cut-off, Corepull 1 pulse.
- Everything runs on the phone: `vendor/tmcread.js` (reader), `vendor/tmc-screens.json` (maps, addresses, networks). A screen it can't place goes to the older reader.

## What's new in 2.24.0 — Darker, clearer scans and a shorter traveler
- Scans: thin and grey print now comes out solid black on white paper (small decimal points included), and the dark edge of the table is removed. On phones that allow it, paper is taken as a full camera photo instead of a frame of the live picture.
- Paper documents (Take photo of document, Guided scan → Paper sheet, new job from a photo) use the same screen as mold drawings: edges found, straightened, cleaned, corners by hand, several pages. The cleaned page is kept, goes to Drive, and is what the reader reads, so a wooden bench no longer confuses it.
- Traveler: Material & process, Other specs and Carton / packaging are no longer separate boxes. Material grade and carton / packing are under Required for the job (list in two columns); clamp tonnage and other process values are at the top of Mold settings, which is now a numbered section before the drawings. Values that were under Other specs stay in the job but are not printed on the traveler. The print screen says so when a job has no mold settings.

## What's new in 2.23.0 — Scan a paper mold drawing

- **📷 Scan drawing** in Mold drawings uses the same camera as the document scan. It finds the four corners of the sheet, straightens it and turns the paper white with dark lines (**Clean white**, or **As photographed**).
- Drag a corner if it is off; a magnifier shows the spot under your finger. **Result** shows how it will print. Turn, retake, and add up to 15 pages; they are saved as one drawing.
- Several pictures from the gallery become several pages. PDFs and plain photos are still added with **Add PDF or photo**.
- Everything happens on the phone.

## What's new in 2.22.0 — Settings for each machine

- One job can hold several machines (TMC 4, TMC 2, Yizumi 9 …). **＋ Add another machine** is under the machine number. Tap a machine to see and change its own mold settings, settings log, robot steps, notes and setup photos. Mold and part photos, part information, drawings and instructions stay shared.
- **Copy from TMC 4** fills a machine of the same make; copied numbers stay marked **not checked** until they are changed, ticked in Setup mode or confirmed, and the printed sheet says so. TMC and Yizumi can't be copied to each other.
- **⇄ Compare** lines up two machines of the same make and shows what differs.
- Scans go to the machine you have open. Crew entries go to the machine they were logged on; a machine the job doesn't have yet is offered as a new one in the crew inbox.
- Printing, sharing and the PDF name use the machine you pick. 
- **Setup photos** (clamps, nozzle tip, hoses, ejector rods, your own categories …) are a separate set for each machine: on the job, in the sections, on the checklist ("Missing for TMC 2") and in print. Those already on a job stay with its first machine. **Move to section** can move one to another machine or to **Every machine**. Removing a machine removes its set, with Undo.
- The checklist, the job list, search and the machine filter know every machine. Removing a machine has Undo.
- Data: the first machine stays in `machineType`, `press`, `machineSettings`, `settingsLog`; the others are in `job.mach`. Which machine is open is kept on the device and never shared, so two people can work on two machines of one job.

## What's new in 2.21.0 — Photos ready in Drive

- The **Still needed** card shows how many photos for the part are already in DCT / Photos and DCT / Spec Photos but not on the job, and the job list shows it too. One check covers every job; the file names are kept on the device, so the count also shows without a signal. It refreshes by itself while Google is signed in, otherwise tap **Check Drive for photos**.
- Tap it to choose: Grok versions first (original kept behind them), Spec Photos labels filled in, labeled ones that fill a gap already checked. **Add** puts them on the job, with Undo. They are not sent to Drive again.
- A missing photo's sheet has **Choose from Drive** as well; the photo you tap gets that label.
- Copies of a photo already on the job, and the same photo in both folders, are recognised by the picture and left out. **Don't show the unchecked again** hides files you don't want; **Show skipped** brings them back.
- The app's own earlier uploads of a job's photos (`Part 2026-10-13 photo 2.jpg`) are not counted while the job has photos; **Show earlier uploads** lists them.
- Drive is only read. The list and the hidden files stay on this device.

## What's new in 2.20.0 — Still needed: a checklist on every job

- Every job opens with a **Still needed** card: how much is done, when the job last changed, when the last photo was added, and what is missing in Job information, Machine settings, Packaging & instructions, Mold photos, Finished part photos and Setup photos. It fills itself in from what is on the job.
- Tap a missing detail to jump to its empty box. Tap a missing photo to take or pick it; it gets the right label (and Setup photos section) by itself, and **NEXT** goes to the next missing photo.
- **⋯** next to an item: **I already have it** or **Not needed for this job** (with Undo). These marks are saved on the job (`needMarks`) and shared with the job list.
- Machine settings count as done from 20 filled values; fewer shows as started.
- Job list: each job shows what it still needs, a **📋 Not finished** filter, and a **Longest untouched** sort.
- **Edit list** sets what every job needs, including your own photo names. This list is kept on each device.
- New check: `node tools/check-still-needed.cjs`.

## What's new in 2.19.0 — One shared job list, separate logins, administrator controls

- **Separate logins per app** (`login.js`, same file as in Spec Photos). A username belongs to one app only (`<name>@tooling.login…` / `<name>@spec.login…`), with its own password and approval. Earlier shared logins no longer work.
- **👤 Administrator** (the owner): approve, block, set a new password, delete a login, and see when someone was last here. Deleting an account and setting a password go through the "Spec Photo Upload" Apps Script (`deleteLogin`, `setPassword`).
- **One job list for everybody with an approved login** (`team.js`), on the web address only. Changes show on the other devices within about 20 seconds and are kept on the device without a signal. Two people in the same job both keep their changes.
- **👤 → Changes**: who changed what and when, with **Undo**. An undo takes back only that change; later changes by others stay.
- Jobs and their pictures are shared. Inserts, templates and settings stay on each device.
- Needs the `logins`, `shared`, `changes` and `pics` blocks of `firestore.rules` published. New check: `node tools/check-team.cjs`.

## What's new in 2.18.1 — Pictures on the web address

- **Fixed:** every picture was broken on the Railway address. Its built-in web server blocks `blob:` pictures; the new `Caddyfile` allows them. The pictures were stored all along, so nothing has to be restored again.

## What's new in 2.18.0 — Logins the owner approves

- On its own web address the app opens with a login (`login.js`, the same file as in Spec Photos). People create a login with a username or email; it stays closed until the owner taps **👤 → Approve**, per app. **Block** closes it again.
- Needs the `logins` block of `firestore.rules` published in Firebase. The GitHub address and the crew pages work as before.
- The login decides who can open the app. Jobs are still stored on each person's own device.
- New check: `node tools/check-login.cjs` (needs Playwright; Firebase is replaced by a stand-in).

## What's new in 2.17.0 — Spec Photos labels, one approval

- **✨ Get Grok photos** now also handles photos taken in the **Spec Photos** app that were never on the job. It looks in DCT / Spec Photos for this part's folder, finds the finished Grok version of each original by its Drive ID, and shows the two side by side with the label filled in.
- The label comes from inside the original: Spec Photos writes it in the JPEG (EXIF ImageDescription, Software "Spec Photos"). Photos with a label are already checked, so one tap on **Use N Grok photos** adds them all in the order they were taken. You can change a label first. A label that is a Setup photos section, like Water hoses, goes into that section.
- The original is saved behind each one (**👁 Show original**, **Revert to original**). Photos without a Spec Photos label are listed but not checked.
- **Fixed:** Get Grok photos now also shows on a job that has no photos yet.
- Lists use small previews, so many pairs don't fill the phone's memory.

## What's new in 2.16.0 — Label photos together, and Get Grok photos

- **Several photos at once.** Adding two or more photos opens one screen with all of them instead of a label box per photo. Tap the ones that go together, then label them, move them to a Setup photos section, or delete them. The same screen opens from **☑ Select** on the Photos card, from a section page and from Arrange. Every change saves right away and has Undo. A single photo still gets the simple label box.
- **✨ Get Grok photos** (Photos card). Your Grok agent edits the originals in DCT / Photos and saves each result as `<part> - Studio [<Drive ID of the original>].jpg`. This button finds those files (read-only Google sign-in), pairs each one with its original on the job, and shows them side by side. **Use N Grok photos** puts them in the original's place with the same label, section and position. The newest version is used if there are several. Finished photos in the part's folder whose original isn't on the job are listed separately, to match by hand or add as new.
- The original is always kept: **👁 Show original** in the photo viewer, or **Revert to original**. The app never sends anything to Grok and never changes Drive here.
- Photos show a **Studio**, **Original** or **Edited** tag. **Remove background** on the Arrange screen now leaves Studio photos alone.
- **Fixed:** one unreadable picture no longer stops the rest of the batch (jobs and inserts). It is skipped and named.
- **Fixed:** Rotate no longer shrinks a photo to 1280 px; it keeps up to 2000 px, like new photos.
- Inserts don't use the new screens yet.
- New check: `node tools/check-photo-batch.cjs` (needs Playwright; runs in the GitHub workflow).

## What's new in 2.15.0 — Bigger photos on the insert PDF

- Gallery photos on the insert sheet PDF are about twice as big, and they're never stretched or squashed. A wide photo gets a full-width row, and two upright photos share a row. Each photo is up to about 4 inches tall and keeps its own shape. A thin border goes around each photo, with its number and caption underneath.
- Bigger photos can take more pages. Each insert still starts on page 1 with its details, and spec sheets follow the photos.

## What's new in 2.14.0 — Insert cavities and spec sheets

- Inserts have a **Number of cavities** field. It shows on the insert list (Cav N) and on the insert sheet PDF.
- **Spec sheets** section on each insert: **📷 Scan** (camera), **🖼️ Gallery**, or **📁 Drive / Files** (photos or PDFs, up to 15 pages and 20 MB each). They're stored the same way as mold drawings: each page is kept as a full-size picture. Tap one to see its pages, rename it or remove it (with Undo). Spec sheets stay separate from the photo gallery.
- The **insert sheet PDF** now prints each spec-sheet page on its own full page after the insert sheet. Landscape pages print landscape. Page 1 notes how many spec sheets follow.
- Spec sheets are included in backup files, import, the Drive backup and both restores, and they're never removed by photo clean-ups.

## What's new in 2.13.0 — Inserts

- **🔩 Inserts** (new button on the Jobs screen) is a list of its own, kept apart from the mold jobs. Each insert has **Part number, Part name, Tooling (mold #), Customer**, optional **Qty on hand, Stored at** and **Notes**, and a **Photo gallery** (take photo, gallery, Drive / Files; tap a photo to view, caption, reorder or delete it, with Undo).
- Pick the mold # from the list of your jobs: the insert links to that job and fills in its customer if the box is empty. A mold # with no job is fine too.
- Each mold job shows a **🔩 Inserts** card with the inserts for that mold and **＋ Add insert for this mold**. Inserts never change a job's sheet, PDF or crew sharing.
- **📄 Insert sheet PDF**: its own layout (not the mold reference sheet). Letter size, branded header, details and notes, then the photos; up to 4 photos fit on page 1 and more continue on extra pages. **📄 PDF of all** on the Inserts list makes one PDF with each insert starting on a new page (or only the ones the search shows).
- Saved on the phone (`tjl2.inserts`, with a second copy in the larger store), and included in **Share/Download backup**, **Import**, the **automatic Drive backup** and **Restore from Drive**. Insert photos are never removed by the photo clean-ups.
- Inserts are not shared with the crew apps yet.
- New check: `node tools/check-inserts.cjs` (needs Playwright; runs in the GitHub workflow).

## What's new in 2.12.0 — Crew inbox: Load from Drive

- **☁ Load from Drive** in the **Crew inbox**, beside **📥 Open a crew file**. It signs in to Google Drive (full Drive access, the same sign-in as copying crew photos to DCT / Spec Photos), finds **Tooling Job Log Backup** and then **Tooling Job Log Crew Bundles** inside it by name, and lists the .json crew bundles there, newest first, with date and size.
- Tapping a bundle downloads it from Drive (a progress bar shows for big files, around 17 MB) and opens it through the same check and review as a file picked with **Open a crew file**. Nothing has to be downloaded to the phone first. Nothing in Drive is changed or deleted.
- Clear messages when Google sign-in is cancelled, a folder isn't found, the folder is empty, or the file isn't a crew file. **Open a crew file** works as before.
- The daily backup's drive.file access can't see files another app put in Drive, which is why this uses full Drive access.

## What's new in 2.11.2 — Mold Settings match the sample sheets, and Check sheet rows

The sample information sheets (TMC.pdf / Yizumi.pdf in Drive) show which fields belong in Mold Settings; their numbers are only examples. Only those fields are filled in.

- **Fields that are not on the sheet are gone** from Mold Settings, the Smart Mold Scan review, the printed sheet and the Crew Log, and scans no longer read them:
  - Yizumi (102 → 88 rows), checked box by box against Yizumi.pdf (13 Dec 2026). On that sheet only the blank boxes are fields; boxes that already show a number are machine readings. Removed: Actual temperature, Output (%), Oil temperature, Contact force · time, Overview cushion, Production counter, Production counter limit, Total shot counter, Plasticize stroke, all Core 3 rows. Every Actual / Set (or Max) pair now shows only the Set (or Max) box. Heating has the sheet's 7 zones.
  - TMC: the Actual box of Cushion (the sheet has Low / High only).
  - The list is `offSheet` in the machine layouts in `index.html` (and the generated `crew-log/mold-profiles.js`). Values already saved in those rows stay in the job and in backups, just not shown, and Tidy old mold settings never touches them, so a row can be brought back by taking it off the list.
- **✓ Check sheet rows** in the Smart Mold Scan review checks every sheet field that was read. Then tap **Apply selected**. A row stays unchecked for you when the job already has a different value, or two photos disagree; the line under the button counts them. The button appears when the job's machine type is TMC or Yizumi.
- New check: `node tools/check-sheet-rows.cjs` (runs in the GitHub workflow).

## What's new in 2.11.1 — Alerts library fix

- Fixes "This copy of the app is missing the alerts library" on **Alerts on this phone**. v2.11.0's Firebase library does include messaging, but a phone whose older background worker had already saved the previous copy of `vendor/firebase-tjl.js` kept being handed that copy (the worker matched files by path only, so the file stayed old after the update).
- The app now asks for the library as `vendor/firebase-tjl.js?v=<app version>`, the worker fetches that one file network-first (the saved copy is only the offline fallback), and if a phone still has a library without messaging, **Allow alerts** clears the saved copies and reloads once by itself.
- Reminder: tap **Backup** before updating, and never use Clear data in Chrome.

## What's new in 2.11.0 — Alerts on this phone, "Tidy old mold settings", Side profile fix

- **Alerts on this phone (Settings).** *Allow alerts* asks Chrome for permission and saves this phone's push address (an FCM token) under `ownerPush/<your uid>` in Firestore (owner only; sign in under Crew sharing first). *Send test alert* shows a local test through the same code that shows real alerts (and, if `PUSH_TEST_URL` is set, also asks the Apps Script to send one through Firebase). *Turn off* deletes the address.
  Alerts are told apart by title prefix (📷 Photos ready, ⚙️ Setting, 💾 Backup, ⏰ Reminder, ✅ Test alert), icon, tag, vibration pattern and buttons — Android Chrome does not allow a separate sound per web app alert.
  The sender is `apps-script/fcm-alerts.gs` (paste into Apps Script, link it to the `tooling-job-log` Cloud project, follow the numbered steps at the top of the file). It only reads Drive and sends FCM v1 messages; it never changes a Drive file. Publish the new `ownerPush` block of `firestore.rules` in Firebase Console → Firestore → Rules before tapping Allow.
- **Tidy old mold settings (Settings, owner only).** Old jobs carry rows from the pre-sheet mold-settings layout (and press-screen text dumped into Notes by the screen reader). The new card shows what it would clean, requires a Backup newer than your last edit, and then moves those rows and lines into a hidden per-job archive (kept in backups). TMC / Yizumi sheet rows and anything you typed by hand are not touched. *Undo* (right after) or *Restore tidied settings* puts everything back. It never runs by itself.
- **Side profile view** photos are now Part photos (they were landing under Mold) in the main app and Crew Log.
- Firebase bundle (`vendor/firebase-tjl.js`) now also includes Firebase Messaging. New checks: `tools/check-push-alerts.cjs`, `tools/check-ms-tidy.cjs`.
- Reminder: tap **Backup** before every app update.

## What's new in 2.10.1 — Spec Photos opens without a signal and finishes its uploads

Spec Photos Camera (`/spec-cam/`) and one line of the main app's service worker changed. The Apps Script, its access key and the Drive folders are untouched.

- **The main app and Spec Photos no longer swap pages.** On a phone with the main app installed, the main app's service worker answered the first visit to `/spec-cam/` with the main app, then saved the Spec Photos page as the main app's start page, so each showed the other once. `sw.js` now leaves `/spec-cam/` alone, like the crew pages.
- **Opens without a signal.** Spec Photos has its own service worker (`spec-cam/sw.js`): the network gets 3 seconds, then the saved copy opens. It also has a manifest and its own icon, so it can be added to the home screen as **Spec Photos**.
- **Uploads finish by themselves.** Tapping Upload saves the part name with each waiting photo. If the upload stops (no signal), those photos go up by themselves when the signal is back, when the page is opened again, and every minute while it stays open, to the part they were confirmed for and with the same one-time ids (no duplicates). A photo taken afterwards is not tied to that part. If the server refuses (bad key), it stops and waits for a tap.
- **A photo the phone can't store is reported.** A banner says the photo only lives in the open page and should be uploaded before closing. Before, this failed silently.
- **Waiting photos are protected.** The page asks Android not to clear its storage.
- **Part list after an offline start.** If the list of existing parts couldn't load, it is fetched after the first successful upload or when the signal returns. Before, one upload marked the list as loaded with a single part, so every other real part looked new.
- New check: `node tools/check-spec-cam.cjs` (needs Playwright; a slow test server and a stand-in for the Apps Script). It runs in the GitHub workflow.

Not tested against the real Apps Script or on a physical phone. Not changed: the access key still travels in the address when the parts list loads (the Apps Script would have to accept it another way).

## What's new in Crew Log 2.10.1 — Dependable on a weak signal

Only the Crew Log (`/crew-log/`) changed. The main app, the crew viewer, the Firebase rules and the data layout are untouched.

- **Opens on a weak signal.** The Crew Log used to ask the network for every one of its files before using the saved copy, with no time limit, so a weak signal (not "no signal") could leave a blank screen. Now the network gets 3 seconds; after that the saved copy opens and the fresh files download in the background for next time. A page that opened from the saved copy takes all its files from it, so one visit never mixes old and new files.
- **Opens with no signal.** Access used to be checked with the server before anything was shown, so a cold start with no signal ended on an error screen even though the jobs and unsent entries were on the phone. The phone now remembers the last access the server confirmed and opens the local copy straight away; the server check runs behind it and again when the signal returns. The server still decides: a revoked person's local copy closes the next time the phone reaches the server.
- **A failed save is shown.** If the phone can't save a change (for example its storage is full), a red banner says so with **Try saving again**. Before, this was only written to the browser console.
- **Unsent work is protected.** After sign-in the Crew Log asks Android not to clear its storage when the phone runs low on space. Chrome decides by itself (yes for an installed app). **Me** shows whether the storage is protected.
- **Sent photos are tidied.** A photo is removed from the crew member's phone 14 days after Allen accepted or declined it. The entry stays and its picture is shown from the uploaded copy. Photos not sent yet, photos still waiting for Allen, and anything on Allen's own phone are never removed.
- New check: `node tools/check-crew-log.cjs` (needs Playwright; a slow test server and an in-memory stand-in for Firebase). It runs in the GitHub workflow.

Not tested against the live Firebase project or on a physical phone. Not included: requiring a verified email before an access request (it needs a rules change and a test against real Firebase).

## What's new in 2.10.0 — Automatic Drive backup, Restore from Drive, room for more jobs

**Automatic Drive backup** (Settings → Automatic Drive backup → tick **Back up to Google Drive every day**)

- Once a day, while the app is open and online, the app sends your jobs, templates, branding and pictures to a folder named **Tooling Job Log Backup** in your Google Drive. The app makes the folder in My Drive; you can move it (for example into DCT), it is found by name.
- Job details go up as one small file, `tjl-backup-<date>-<time>-<N>jobs.json`, and only when something changed. Pictures go into `photos/`, each one **once**; pictures already in Drive are skipped. Scan originals and kept originals are included (the old backup file left scan originals out).
- Google only keeps a web app signed in for about an hour and will not renew that without a tap. So when a backup is due and the sign-in has run out, the job list shows **Drive backup is due → Back up now**. One tap sends everything. If you used any other Drive button in the last hour, the backup runs by itself.
- On mobile data an automatic run sends the job details only; pictures wait for Wi-Fi unless you tap **Back up to Drive now**.
- Sample jobs you never edited are not sent. Nothing in Drive is renamed, overwritten or deleted.
- A finished Drive backup counts as a backup, so the "No backup in N days" reminder stays quiet.

**Restore from Drive** (same card)

- For a new or wiped phone: sign in with the same Google account, pick a backup from the list (newest first, each shows its date and job count) and tap **Restore**.
- Jobs that aren't on the phone are added. A job that is on the phone is only replaced if the backup's copy is newer. Pictures missing on the phone are downloaded. Nothing is deleted. Running it again only fetches what is still missing.

**Room for more jobs**

- All jobs used to live in one browser storage entry that Chrome caps at about 5 MB; when it filled, saving failed. Every save is now also copied to the phone's larger storage (IndexedDB, database `toolingJobLogData`). When the small storage fills up, the app switches to the larger one by itself and shows "Jobs moved to this phone's larger storage".
- If the small copy is ever missing or unreadable at start-up, the app brings the jobs back from the second copy instead of starting empty.
- Clearing Chrome's site data or uninstalling the app still erases both copies on the phone. That is what the Drive backup is for.

**Checks on every change**

- `.github/workflows/checks.yml` runs the checks in `tools/` on every push and pull request. New: `node tools/check-drive-backup.cjs` (needs Playwright; Google Drive is mocked) covers the storage move and recovery, the daily backup, the one-tap banner and Restore from Drive.
- The Playwright tests listed under **Tests** (`tests/`) are still not in the repository (`tests/` is in `.gitignore`), so the workflow cannot run them yet.

Not tested against the real Google Drive or on a physical phone yet: the checks use a mock Drive in desktop Chrome with phone emulation. No Firebase rules, crew apps or existing Drive folders changed.

## What's new in 2.9.32 — Crew Log and Sheets

- Crew Log opens the TMC or Yizumi settings sheet that matches the shared job. Older values and outstanding drafts remain available.
- Crew can scan matching screens or choose local/Drive images and PDFs. Readings stay in the crew draft until the crew logs them; the main app still reviews entries in Crew inbox before applying changes.
- Job photos are grouped in the Crew Log and the Sheets viewer. Open **Full job PDF with photos** from the Crew Log's PDF tab for the grouped photo pages.
- No login, storage, or sharing permissions changed.

Run `node tools/sync-crew-mold-profiles.cjs` if the main app's machine-sheet definitions change. Check with `node tools/sync-crew-mold-profiles.cjs --check` and `node tools/check-crew-mold-profiles.cjs`.

## What's new in 2.9.25 — Every shared job shows up in the crew apps

- The crew log and the crew viewer no longer skip a shared job if one field in it is an unexpected shape (for example a list that isn’t a list, or an older backup). That field is ignored and the job still appears, with its tooling number and part name.
- If a job truly can’t be read, it still shows as a row (tooling number and part name from the shared copy) with a short note, instead of disappearing. The same is logged in the browser console.
- Both crew apps show a **N jobs** count, so you can compare it with **N jobs shared** in Settings → Crew sharing. Example jobs still in the shared copy are counted and labelled. The main app’s “jobs shared” count is the jobs you are sharing now (ones no longer on this phone, or example jobs with sharing off, are listed separately as before).

## What's new in 2.9.24 — Add your own Setup photo category (main app and crew log)

- **Setup photos → ＋ Add category** opens a small sheet: a name and **Save for all future jobs** (on by default). On = the category is on this job and on every job you create after that, and goes to the crew apps with the shared job. Off = this job only.
- The crew log's **Photos** tab has the same **＋ Add category** tile; its sheet has no "future jobs" switch (the crew's new category stays on that job on their phone).
- When you **Import** crew photos that use a category you don't have, the review row shows **Add "<name>" to my list for future jobs** (on by default). The photos land in that section on the job either way.
- A category's id comes from its name (`c_limit-switches`), so the same name is the same category everywhere. Photos keep the category name with them, so they never fall back to Uncategorized. The Drive copy name uses the category name when a photo has no caption.
- Backup and Restore carry each job's categories, and a full backup also carries the saved list. Nothing in Firebase (rules, data layout) changed; no existing photo or job is changed.

## What's new in 2.9.23 — Google Drive sign-in is ready

- The Google sign-in that copies accepted crew photos to **DCT / Spec Photos** is now set up. On your phone, after you update, the **Copy to Drive** button is ready. The first time you use it, Google asks you to allow Tooling Job Log to use your Drive (you may need to tap **Advanced**, then **Go to Tooling Job Log (unsafe)** — that's normal while the app is in Google's testing mode).
- Nothing in Drive is changed or deleted. Each accepted crew photo is copied once, into a folder named for the part.

## What's new in 2.9.22 — A copy of accepted crew photos goes to Drive (DCT / Spec Photos / part name)

- When you bring crew photos into a job (Crew inbox → Import), the app also copies each accepted photo to Google Drive: **DCT / Spec Photos / <part name>**. Skipped or "Not used" photos are never copied.
- The part folder is found by the job's part name (capitals, spacing, quotes, dashes and dots don't matter, so `24" Locking Bar` = `24 locking bar`). `Dekko`, `Dekko 2` and `Dekko Face Plate` stay separate folders — a variant is its own folder, folders are never merged. No match: a new folder with the part name is created.
- Files are named `<part name> - <caption or section> - <date>.jpg`; a name already in the folder gets `-2`, `-3` (nothing is overwritten, renamed, moved or deleted in Drive).
- Each photo is copied once (the job photo remembers its Drive copy). A **Crew photos in Drive** card on the job (below Photos) shows the result, with **Try again** if it failed. The Crew inbox shows **Copy all to DCT / Spec Photos** for photos accepted earlier.
- Sign-in is Allen's own Google account (Google's sign-in window; scope `https://www.googleapis.com/auth/drive`, the narrowest one that can find the existing folders and add to them). No API key and no server.
- (Done in 2.9.23.) The Google client id is now in the app, so Copy to Drive is ready after you update.

## What's new in 2.9.21 — Pictures load with a normal image link (no hanging Storage download)

- Allen’s job pictures in `/crew-log/` and `/crew/` now load with a normal image address (a download URL + `<img src>`), not the Storage SDK’s `getBlob` download. That download is authenticated and is checked against Storage rules that look up Firestore (`firestore.get` / `exists` on `config/app` and `members/{uid}`). If that lookup fails or never returns (for example the Firebase Rules Firestore Service Agent permission isn’t granted), the SDK can hang until it times out — in Chrome as well as Brave — which looked like “timed out — slow or no signal” on a phone with full Wi-Fi.
- A download URL with a token does not go through those rule lookups, so the picture can still appear. Allen’s next **Sync now** writes a small download token onto each shared job. Until then, the app will try a short metadata call to get a token, then fall back to the older download, and show the real reason (including an HTTP status such as **Storage error 412**) on the tile.
- No Storage rules were changed in this version.

## What's new in 2.9.20 — Picture failures are visible, never a blank box

- Allen's job pictures in `/crew-log/` and `/crew/` now say **on each picture** why one can't load, plus a red line above the gallery with a **Try again** button (crew log): *not allowed (Storage refused this account)*, *file not found in Storage*, *timed out — slow or no signal*, *the file in Storage isn't a picture*, and so on. A blank grey box with the alt text (which is what a picture that never loaded looks like) no longer happens silently.
- Loads are shared instead of repeating for every screen redraw, give up after 30 seconds instead of waiting for the Storage library's two-minute retry, and a file that downloads but isn't a real picture is reported rather than shown as a broken image.
- Still needed for the pictures to appear: they must be uploaded by Allen's phone (Settings → Crew sharing → Sync now) and Storage must allow the crew account to read them (see 2.9.19 for the Storage → Firestore permission check).

## What's new in 2.9.19 — Allen's job photos in the crew log

- **/crew-log/ now shows Allen's job photos** (read-only) at the top of each job's **Photos** tab, with a thumbnail on the job card; tap one for full size. They come from the same Storage files the `/crew/` viewer shows (`jobs/{jobId}/…jpg`), so no new rules are needed. Before this, `/crew-log/` showed only the crew's own photos.
- **No more silent blank pictures.** If Storage refuses or fails, both `/crew/` and `/crew-log/` say why ("not allowed — Allen needs to check the Storage rules"), and say when Allen's pictures simply haven't been shared yet.
- Pictures reach the crew only after Allen's phone uploads them (open his app with a signal; Settings → Crew sharing → Sync now). That needs the Storage rules to be published and Storage's access to Firestore to be granted (Google Cloud console → IAM → tick "Include Google-provided role grants" → the account ending `@gcp-sa-firebasestorage.iam.gserviceaccount.com` must have **Firebase Rules Firestore Service Agent**).

## What's new in 2.9.18 — Crew log (the real crew app) + live Crew inbox

**Crew log:** https://mrmitchell68.github.io/tooling-job-log/crew-log/

- **Why a new address:** `/crew/` stays the view-only sheets viewer (it is the main app in view-only mode). `/crew-log/` is the entry app the crew uses to log, built from the crew demo's Option C screens. Both use the **same crew login**, so one account and one approval from Allen cover both. A job in `/crew/` has a **✍️ Log settings, robot steps or photos** button that opens that job in the crew log, and the crew log has a **📄 Sheets** link back. `/crew-demo/` stays as practice with made-up data.
- **What the crew does:**
  - sees Allen's shared jobs;
  - gets the "this job is active" warning when someone else has the job open;
  - can't create a duplicate job (tooling and part numbers match even with leading zeros, plus the description);
  - logs machine settings (TMC, Yizumi and pendant readers on the phone, with orange "unsure" values and Looks right), robot steps, typed values, setup photos by section and notes;
  - can start a new job when it isn't in the list.
- **Offline:** entries save on the phone first and send by themselves when there's a signal. The top strip shows "⏳ N to send" or "✓ Sent". The crew sees **Accepted** or **Rejected** with Allen's reason.
- **What Allen does:** 📥 **Crew inbox** fills in by itself while he's signed in to Crew sharing (☁ crew log items). Tap **Review**, then Import, the same review as crew files. Each entry is then marked accepted or rejected for the crew. **Not used…** rejects an item with a reason the crew sees. Nothing is ever deleted. Crew files (📥 Open a crew file) still work.
- **New Firebase rules (one-time, added to the old ones).** `firestore.rules` adds `crewEntries` (approved crew create their own pending entries and read only their own; only Allen reads all of them and marks them accepted or rejected; nobody deletes) and `crewPresence` (who has which job open). `storage.rules` adds `crew/{uid}/...` (crew upload their own JPEG photos under 8 MB; only that person and Allen can open them). Until they're published, the crew log keeps entries on the phone and says so, and the inbox shows a 🔒 note.
  - **Publish on Android Chrome:**
    1. Open console.firebase.google.com and pick **tooling-job-log**.
    2. ☰ → **Firestore Database** → **Rules**. Replace everything with this repo's `firestore.rules`, then **Publish**.
    3. ☰ → **Storage** → **Rules**. Replace everything with `storage.rules`, then **Publish**. If it asks to let Storage read Firestore, allow it.
- **Photos:** if crew photos don't show in the inbox ("Some crew photos didn't download"), set CORS on the bucket once:
  - make `cors.json` containing `[{"origin":["https://mrmitchell68.github.io"],"method":["GET"],"maxAgeSeconds":3600}]`
  - run `gcloud storage buckets update gs://tooling-job-log.firebasestorage.app --cors-file=cors.json`
- No AI reader in the crew log and no API keys beyond the app's existing public web config. Back up before updating.

## What's new in 2.9.17 — Crew file picker on Android
- The Crew inbox, backup import and photo-recovery pickers no longer filter by file type. Android Chrome often labels a downloaded `.json` as a generic file and greys it out when the picker asks only for JSON. You can now pick any file; the app checks it afterwards.
- A wrong file shows a clear message and nothing is changed.
- The Crew inbox now says **Tap Open a crew file and pick it from Downloads**. The inbox does not find downloaded files by itself. If the file is in Drive, email or Messages, download it first, then pick it from Downloads.

## What's new in 2.9.16 — Crew inbox (bring in what the crew gathered)
- **Crew app → "📤 Send to Allen":** packs the *accepted* values (latest per field), robot steps and setup photos into one `.json` crew file (`kind:"crew-bundle"`). Pending, rejected and deleted entries, notes and files are never included.
- **Main app → 📥 Crew inbox** (jobs-list top bar, or Settings): open a crew file, pick the job it belongs to (matched by tooling number, part numbers with leading zeros ignored, and description — or start a new job), review every value, then Import.
- **Rules:** empty boxes fill by themselves; a box that already has a different value shows yours next to the crew's and **keeps yours** unless you tap "Use crew's"; nothing is ever deleted; part numbers are only added. Machine settings and robot steps go through the normal settings paths (one settings-log run); setup photos land in their section (clamps, nozzle tip, …). The crew's unsure reads stay flagged on the job in "🟠 Crew values to check" until you tap Checked.
- **Storage:** unchanged (`tjl2.jobs` + IndexedDB `toolingJobLogPhotos`); `SCHEMA` stays 4. Jobs gain optional `crewImported` / `crewChecks` (and photos `crewEntry`); older backups simply lack them and restore as before. A crew file opened through "Import a backup" is sent to the Crew inbox, never merged as a backup.
- **Firebase later:** the inbox is one list fed by `ciAdd(bundle)`; a future Firebase pull calls the same function. Not wired yet (needs new Firestore/Storage rules published by the owner).

## What's new in 2.9.15 — Simpler job sheet

- **Removed from the job screen and every printed sheet / Share PDF / share text:** Notes / comments, Quality checks, Packaging description, Setup steps, Pressures & speeds, Temperatures and Specs. New jobs are created without them (Mold / part information, supplies, Carton / packaging and Operator work instructions remain).
- **Nothing is deleted.** Existing jobs keep the stored data of those sections (flagged `hidden:true`, job flag `hideV:1`; `SCHEMA` stays 4). Backups made before or after 2.9.15 restore either way, and a 2.9.15 backup opened in 2.9.14 shows the old sections again.
- **Specs moved into Mold / part information** (Material grade, Colorant / masterbatch, Let-down ratio, Regrind, Dryer temp/time, Runner type, Gate type, Shrinkage, plus any other Specs field). On old jobs every non-empty Specs value is copied there; a value already in part info is never overwritten and the original Specs data is kept.
- **Scanner and Paste text:** Specs values now go to Mold / part information. Sheet-scan values for nozzle, zones 1-4, injection pressure / speed, hold pressure / time, back pressure, screw rpm, cooling time, transfer position and cushion go to the matching Machine settings row (stage 1). Barrel temps, mold temp, mold A / B side, injection time and shot size have no Machine settings row and are skipped. Quality-check lines and Packaging description text found on a sheet are no longer saved, and the "also save scanned text in Notes" box is gone. Machine-screen photos fill Machine settings exactly as before.
- Search ignores hidden sections. Crew sharing no longer sends them.

## What's new in 2.9.14 — Setup photos

- A **Setup photos** card on every job (between Photos and Mold drawings) with eight sections: **Mold clamps, Nozzle tip, Ejector rods & sizes, Water hoses, Thermolator & hot runner, Hydraulics, Air lines, Other** (you name Other). Each row shows a count, a green check once it has a photo and a red dash while it is still missing.
- Tap a row to see that section's photos and **Take photo / Gallery / Drive / Files** into it. Every setup photo needs a **caption** (Later keeps the photo and marks it *Needs a caption*).
- In the viewer, **Move to section** moves a photo between sections (or back to Uncategorized); 🏷 edits the caption; 🗑 deletes. Clean up, Make professional, Arrange, print order and Mold drawings work as before. The Photos card still lists every photo, now with a small section tag.
- Photos you already have stay **Uncategorized** with their old label as the caption until you move them. Nothing is sorted automatically.
- Data: each photo record may carry `cat` (`moldClamps`, `nozzleTip`, `ejectorRods`, `waterHoses`, `thermoHot`, `hydraulics`, `airLines`, `other`), `catLabel` (the name, Other only) and later `from:"crew"` / `by`. The caption is the photo's existing `label`. The ids are the same as the crew demo's, so accepted crew photos can drop into the matching section. Full Back up keeps sections and captions; backups made before 2.9.14 restore as Uncategorized.

## What's new in 2.9.13 — Guided scan

- **Scan to fill → 🎯 Guided scan** (also under + New job → Fill from a document). First pick what you are scanning: **Paper sheet, TMC screen, Yizumi screen or Robot pendant**. You get a matching frame and tips, then a live camera (or **Pick from gallery**).
- **Photo check on the phone** before anything is read: blurry, glare (a bright patch), screen or page cut off at the edge, or too small in the photo. It asks for a **Retake**, but **Use it anyway** always sends the photo to the reader as it is. Several photos at once are checked one by one.
- The reader is not changed: the original photo goes to the same TMC / Yizumi / robot / paper-sheet reader as before. The old options (camera, gallery, Drive, PDF, paste) are still in the menu.
- Works fully offline (no library, no AI, no key) and the photo is not sent anywhere. The optional AI reader path is untouched.
- Same guided scan in the crew demo (the type you pick chooses the reader; pendant goes to the pendant reader).
- Not checked: the angle of the phone. Robot pendant photos are not flagged for being cut off at the sides, and a Yizumi screen is not flagged for a clipped top or bottom edge, because real shop photos do that and still read fine.

## What's new in 2.9.12 — Machine type and machine number

- **Machine type** (TMC or Yizumi, same red/blue dots as the crew app) and **Machine number** on every job. The job's old **Press** box is now **Machine number** and keeps its data, suggestions and filter (it is still stored in `press`). The new type is stored in `machineType`.
- **+ New job → Blank process sheet** now opens a short "Start a job" form (tool, part, customer, type, number; everything optional). A **recent machines** list fills type and number in one tap.
- On an existing job the same type toggle, number and recent list sit under Customer. Older jobs stay blank for type until you edit them; they show a yellow **Type?** chip on the list.
- Job list: a type chip (● TMC / ● Yizumi) and an M7-style number chip; the machine filter row lists "● TMC 12" style chips; search finds a job by type or number.
- Backups and restore keep both fields. Older backups restore fine (type stays blank).
- Not touched: the sheet's own **Machine** row, the scan readers (paper sheet, TMC / Yizumi / robot screens) and the printed sheets.

## What's new in 2.9.11 — Crew demo (sample only)

A **sample** of the two-way crew app, with made-up jobs only: https://mrmitchell68.github.io/tooling-job-log/crew-demo/

- Nothing in the demo touches your real jobs, photos or Firebase. It keeps its own demo data in this browser ("tjlCrewDemo") and can be reset from the top bar.
- **View as** Ortiz, Sam Lee or Allen. Crew log dated entries (settings changes with old vs new, robot steps 01–03 and 08–13, photos with captions in 8 categories, notes, files, new jobs); Allen accepts, rejects or edits them. Accepted settings go into the job's Settings log marked "From crew". Every action is in the audit trail.
- **Scan reader** in the crew Machine settings: the same on-phone reader as the main app (TMC, Yizumi, robot step list, paper sheet). No AI reader and no API key. Unread fields stay blank; read ones are highlighted for checking.
- **Active-job warning** when someone else has the job open; **duplicate check** on tooling number, part number and name.
- Main app: only the version and the service worker (it now leaves `/crew-demo/` alone). Update the main app to 2.9.11 before opening the demo link.

## What's new in 2.9.10 — Crew photos and drawings

Needs the Firebase **Blaze** plan (Cloud Storage, bucket `tooling-job-log.firebasestorage.app`).

- **Allen's phone:** each shared job's photos (made smaller: 1600 px long edge, JPEG 0.8) and mold drawing pages (as rendered for print), each with a 400 px thumbnail, go to Storage under `jobs/{jobId}/`. Only new or changed pictures are uploaded. Pictures removed from a job, or jobs removed from the crew app, are deleted from Storage. A progress bar shows in ⚙️ Settings → Crew sharing. Nothing on the phone changes.
- **Crew app:** the **Photos** tab is a gallery grouped like the photo labels (Mold, Part, Setup & screens, Packaging, Other), plus **Drawings**. Tap a picture for a full-screen viewer and swipe between them. **Print** and **Share PDF** now include the photos and drawing pages, the same as Allen's sheets. Pictures already viewed stay on the crew phone for offline use and are cleared on sign-out or revoke.
- **Security:** `storage.rules` (in this repo): only the owner uploads or deletes, and approved viewers can read. Membership is checked in Firestore. JPEG only, under 8 MB. Publish it in the Firebase console (Storage → Rules) and allow Storage to read Firestore when asked.

## What's new in 2.9.9 — Crew sharing (view-only crew app + change notes)

Share jobs with your crew. They get their own **view-only** app on their phones:
https://mrmitchell68.github.io/tooling-job-log/crew/

- **Owner side (⚙️ Settings → Crew sharing):** sign in, back up (required within 24 hours), then **Turn on**. Jobs are copied **up** to Firebase (project `tooling-job-log`, free Spark plan): spec data, settings log and notes. Photos and drawings stay on this phone. Sharing never changes or deletes anything on the phone. Example jobs are only shared if you tick "Share the example jobs too".
- **People:** invite by email → the crew member opens the crew link, taps *First time? Create your login* with that email → you tap **Approve**. **Revoke** cuts access at once (you can restore later).
- **Crew app:** home is *Recent changes*. Each job has **Feed**, **Photos** ("coming soon": Storage needs the paid plan) and **Print** (same spec sheets and Share PDF as your app, read-only). The crew can only post **change notes** (setting, old → new, unit, why). Their name and the time are added automatically. They show on the job in your app, and you can **Acknowledge** them with a short reply.
- **Security:** `firestore.rules` (in this repo) lets only the owner write jobs and people. Approved viewers can read, and create notes only as themselves. Nobody can delete notes. The owner is the first account that turns sharing on (`config/app`, which can't be changed afterwards). The rules must be published in the Firebase console (Firestore Database → Rules) before sharing works.
- With sharing off, nothing changes: the app never loads Firebase.

## What's new in 2.5.0 — Scan the machine's screen (TMC 250E)

The **📷 Scan** button in Machine settings now also takes a **photo of the press controller's screen**. The app tells a
screen photo (dark LCD, yellow boxes) from a paper setup sheet on its own. Supported so far: **TMC 250E Ejector / Clamp
screen** → Clamp opening/closing pressures, intervals (positions), speeds (stage order 1/2/3; the screen shows clamp open
as 3 2 1), Ejection forward pressures / speeds / positions (PT1) and the ejector counter (number of strokes). Values with no
row on the setup sheet (PT K.O., PT2, close PT, status position, timer) go to Notes. The review shows the boxes from the
photo for every row; boxes hidden by glare or the cursor are red and unchecked. More screens (Injection, Temp. setting) are
added in `MSCR_DEFS` in index.html. Test: `tests/test_machinescreen.py`.

## What's new in 2.4.0 — Machine Settings (your machine setup sheet)

A **Machine settings** section that matches the paper setup sheet: Part Number / Machine / Date, then **Clamp, Ejection,
Injection, Charging** (each value has stages **1 / 2 / 3**, plus an optional 4th after a "/") and **Temperature, Production**
(one value; air blast / corepull / intrusion are check boxes), a core pull note and notes.

- **Job:** card **Machine settings** right above Photos. Tap a section to open it. **=all** = the same value for all 3 stages
  (like the ←→ arrow on the paper). **＋4th** adds the value after the slash. Changing a value that was already set shows up in
  "unlogged changes" like other sheet edits. Older jobs get an empty section; nothing else changes.
- **Templates:** 📑 Templates → **⚙️ Settings** on a template = its default machine settings. A new job from that template gets a
  copy (the date is left blank). "Save as template" copies the job's settings (or none if "with values" is off).
- **Setup mode:** a **Machine settings** card lists every set value; tap each one when it is set on the press. Reset clears them.
  The setup step progress is unchanged.
- **Print:** the reference sheet gets a **MACHINE SETTINGS** page laid out like the form (two tables side by side, Value(s) in
  3 sub-columns, blank cells blank, same-for-all as one "← 70 →" cell). The process sheet gets the same block at the end. Jobs
  without machine settings print exactly as before.
- **Scan / photo:** use Scan fill (or 📷 Scan on the card) as usual. A photo of this sheet is recognized by its printed words, and a
  sideways or upside-down photo is turned the right way. Every printed row is found by its typed label, and each handwritten
  value is read from its own cell (digit reader in `vendor/digits.json` plus OCR). Slashes / blanks = empty; arrows = same for all.
  The review screen shows **the picture of each cell next to the value read**. Hard-to-read rows are red and unchecked, and so
  are rows that differ from what the job already has. Unchecked rows are never saved, and a blank never erases a value. The
  handwritten part number / machine / date go to the job's fields (with the usual "documents disagree" choice when they differ).
  Handwriting reading is not perfect: on the test photo about 9 of 10 values were right. **Always compare with the cell pictures.**

## What's new in 2.3.12 — Restore missing images from Drive

Jobs whose pictures show **Missing** (the phone copy is gone) can get them back from the scan PDF in DCT / Building Material.

- ⚙️ → **Missing pictures** card → **Restore missing images from Drive** does every job with Missing pictures. Per job: the
  Missing banner, job ⋮ and the photo viewer of a Missing picture have **♻️ Restore images from Drive** next to **📄 Open Drive PDF**.
- **Finding the PDF:** `findDocs` with the Part name, then the part number, then the tool #. Of the matches, the app takes the
  PDF name(s) this phone sent for the job's scans; else `<term> <date>[ time].pdf`; else the best match (with its "part k of n" files).
- **Downloading:** new Apps Script action `getDoc` (JSONP like findDocs, ~3 MB per reply, big files in parts).
- **Putting them back:** each page is drawn on the phone with pdf.js (vendor/) as a JPEG (long side ≤ 2000 px). Page 1 goes into
  the first Missing photo slot, page 2 into the next… (same photo id, place and label, so it shows where it was). If the PDF has
  more pages than Missing slots, the extra pages are added at the end ("Drive PDF page N"). Missing original scans that were sent
  as that PDF get their own pages back (an original PDF scan gets the PDF itself), so Upload/Re-send still work.
- **Safe:** a picture that is on the phone is never replaced (checked in the same IndexedDB transaction as the write); nothing is
  deleted; jobs with no Missing pictures are skipped; restored pages are never uploaded again (not to DCT / Photos, and restored
  scans keep their "sent" mark). Progress with **Stop**, then a summary: restored N jobs, "Could not find a PDF for: …".
- Older script (no `getDoc` yet) or no signal → nothing changes and the summary says so.

**Code.gs 2.3.12** (deploy as a new version of the same web app): doGet `getDoc` → `getDoc_` (`getDocAllowed_`, `DOC_GET_CHUNK`,
`DOC_GET_MAX`). Token-protected, read-only, only PDF/JPEG/PNG/WebP files inside DCT / Building Material or DCT / Photos (not trashed).

## What's new in 2.3.11 — Job photos go to Drive (DCT / Photos); Open Drive PDF for missing pictures

**Why job photos never reached Drive:** before 2.3.11 there was no photo upload at all. Job photos lived only in the phone's
IndexedDB. The **📁 Drive / Files** button in Photos only *picks* pictures from Drive, and the only Drive upload code (Google
sign-in) needs `GOOGLE_CLIENT_ID`, which is empty on the live app. Only scan PDFs had a working path (the Apps Script, 2.3.7+).

- **Photos → DCT / Photos.** Each job photo is posted to the same Apps Script as the scan PDFs (`action: "saveDocPhoto"`,
  no-cors, one at a time, time limit + 2 retries, progress “Uploading photo 2 of 6” with **Stop**). The script saves it in
  **DCT / Photos** (folder fixed on the server). It accepts only JPEG / PNG / WebP (checked by content) and skips a name it already has.
- **Automatic** right after you take or pick a photo (⚙️ → *Upload every job photo to Drive automatically*, on by default).
  If the job has no Part name, part number or tool # yet, the photo waits and goes as soon as you fill one in.
- **Name:** `<Part name> <YYYY-MM-DD> photo N.jpg`, e.g. `Closet Flange 2026-10-08 photo 1.jpg`. Part name, else part number,
  else tool / mold # (same as the PDFs); the date the photo was added; N = next free number. The name is saved on the photo,
  so retries never make copies.
- **Small posts:** photos are sent as JPEG, long side at most 2000 px (most are already 1280 px and go as they are; cleaned-up PNGs go on white).
- **Never deletes:** the photo always stays on the phone.
- **Waiting / retry:** no signal or Google unreachable → kept in a queue and sent when the app opens or the phone is back online.
- ⚙️ → **Upload all saved photos to Drive (DCT / Photos)** checks Drive first (re-sends any photo that didn't arrive) and sends
  every photo not sent yet. Job ⋮ → **Upload photos to Drive** sends that job's photos.
- **Safe before the script update:** photos are only sent once the script answers `docInfo` with `photos:true` (Code.gs 2.3.11).
  With the older script they wait on the phone (no false “sent”), and go by themselves once the new version is live.
- **Open Drive PDF.** A job with Missing photos/scans shows a banner with **📄 Open Drive PDF**; the photo viewer of a Missing photo
  and job ⋮ also have it. The script (`action=findDocs`, JSONP) searches DCT / Building Material for the Part name, part number
  and tool # (case-insensitive, punctuation ignored, whole words first, newest first, at most 20) and the app lists the matches;
  tap one to open it. No match → **Open Building Material folder**. Older script / no signal → the folder plus a Google Drive search link.
- Example-job placeholder pictures are never uploaded.

**Code.gs 2.3.11** (deploy as a new version of the same web app): `DOC_PHOTO_FOLDER_ID`; doPost `saveDocPhoto` → `saveDocPhoto_`
(`imageType_`, `photoName_`); doGet `docInfo` → `docInfo_`, `findDocs` → `findDocs_` (`findNorm_`, `jsonpOut_`);
`docExists_` takes `kind=photo` to check DCT / Photos.

## What's new in 2.3.10 — Keep scan originals after Drive copy; show missing photos

- **Bug fix:** “Save a copy to Drive” (direct Google upload when a client id is set) was **deleting the local scan files** after a successful upload. That looked like “copy” but acted like “move,” so older jobs lost their stored scans / local previews after a Drive save — and PDF upload / Re-send / Save to phone could no longer find the originals. Instant share-sheet and PDF upload already kept them; direct upload now does too. Toast: “Saved a copy to Drive. Original still on this phone.”
- **Skip Drive copy** still removes the stored scans from the phone (by design — the button says so).
- Job / list photos whose IndexedDB blob is gone (phone cleared storage, low space, etc.) show a clear **Missing** placeholder instead of a blank tile.
- Scan keep asks the browser for persistent storage so the phone is less likely to wipe photos when space is low.
- PDF “Sent to Drive” never removed local scans (unchanged). If images already disappeared on the phone, the **Drive PDFs in DCT / Building Material** are the backup.

## What's new in 2.3.9 — Drive PDFs are named by Part name

- Each PDF is named **`<Part name> <YYYY-MM-DD>.pdf`**, using the **Part name** on the job sheet (the job's `partName` field, shown under the tool # on the job sheet and job card). If the part name is empty, the part number is used, then the tool / mold #. Slashes, quotes and `: * ? < > |` are replaced with spaces.
- A short time is added only when it's needed to keep names unique (another scan of the same part on the same day): `Closet Flange 2026-10-06 0611.pdf`, then `…061114.pdf`, then `(2)`. Split PDFs keep `… part 1 of 2.pdf`.
- The name is saved with the scan the first time it's worked out, so retries always use the same name and the script skips duplicates. Changing the part name later doesn't rename scans already named.
- Scans already sent under a number (2.3.7 / 2.3.8) keep that name. **Upload all** and **Re-send all** don't make renamed copies. Settings → **Send copies named by part name** (with a confirm) is the only thing that sends them again under the part name. The old number-named files stay in Drive.

## What's new in 2.3.8 — "Upload all saved scans" fixed: small uploads, one at a time, with progress and Stop

- **Why 2.3.7 got stuck:** older scans (saved before 2.3.7) were merged into one big PDF per job, and an original PDF was sent at full size, so a single upload could be many MB. Each upload had no time limit, so one slow or dropped mobile upload left the button greyed out with no progress, and failures were only marked "waiting to retry". Nothing reached Drive.
- Every post now stays small. Pages are downscaled to 1800 px (JPEG 0.72) and shrunk again if a page is still over about 650 KB. A scan that would make a PDF over about 2.2 MB is split into **`… part 1 of 3.pdf`**, **`… part 2 of 3.pdf`**, and so on. An original PDF over 2.2 MB is redrawn page by page with pdf.js and rebuilt small. If pdf.js can't load, a PDF up to 12 MB is sent as is.
- Uploads run **one at a time** with a time limit per request (45 s plus 1 s per 40 KB, at most 5 min) and 2 quick retries (3 s, then 8 s). If 2 PDFs in a row can't reach Google, the app stops instead of grinding through the rest. Everything stays on the phone and is listed as "not sent yet".
- A progress panel shows **"Making PDF 2 of 6…" / "Uploading 2 of 6 · 628 KB…"** with **Stop**. The busy state always clears, including after errors, timeouts, and Stop. The screen stays on while it runs (wake lock).
- **Upload all** sends PDFs that are waiting to retry plus scans not sent yet, each once. **Re-send all saved scans** sends everything again, and the script skips names already in the folder. A retry that starts when the app opens can be taken over by tapping Upload all.
- Optional Drive check: with **Code.gs 2.3.8** deployed (`doGet ?action=docExists`, JSONP), Upload all asks the script which PDFs are really in DCT / Building Material and re-sends any that are missing. If the script hasn't been updated, the app works without the check.
- The app shows no "wait N minutes" message.

## What's new in 2.3.7 — Scans upload to Google Drive as PDF (DCT / Building Material)

- Each scan is made into a **PDF on the phone** and sent to Drive → **DCT / Building Material** through the owner's Google Apps Script web app (`saveDocPdf`). The Drive folder is fixed on the server; the app never picks a folder.
- Photos are downscaled (long side 2000 px, JPEG 0.8). All pages scanned together become **one PDF**. A scanned PDF is sent as is. File name: `<part no. or job> <yyyy-mm-dd> <hhmmss>.pdf`. That name stays the same on every retry, and the script skips a name that's already in the folder.
- Review scanned values → **Scan image on this phone** → **Upload PDF to Drive (DCT / Building Material)**. Job ⋮ menu → **Upload scans to Drive as PDF**.
- Settings → **Upload scans to Drive as PDF**: **Upload every scan to Drive automatically** (on by default; sends after Apply selected / Create job), and **Upload all saved scans to Drive** (one PDF per scan, skips scans this phone already sent).
- The post uses `fetch` `no-cors` (text/plain JSON), so the phone can't read Google's reply. "Sent to Drive" means the PDF was handed to Google. With no signal it says "Saved on this phone. Upload will retry." The queue keeps only names and scan ids, never PDF bytes. It retries when the app opens, when the phone comes back online, and before the next upload.
- The 2.3.6 save-to-phone buttons are still there. No share sheet opens without a tap.

## What's new in 2.3.6 — Save scan images to the phone (DCT Document)

- Review scanned values now has **Scan image on this phone**: **Save to DCT Document** (Android Chrome 132+: pick Pictures → DCT Document once; later scans are written there automatically while the phone keeps the permission) and **Save to phone (Download folder)**.
- A web app cannot add pictures to a Gallery album by name; writing into the DCT Document folder is the closest thing. Otherwise the file goes to Download and can be moved in Gallery.
- No more automatic share sheet after a scan (Android blocks it without a tap, which caused "Couldn't open the share sheet"). Share to Google Drive is a tap; if the phone still refuses, the message offers SAVE TO PHONE.
- Settings → Save scans to the phone: choose/change/forget the folder, auto-save toggle. Job menu: Save scans to DCT Document / Save scans to phone.

## What's new in 2.3.5 — Scans save on the phone and offer a Drive copy

When you scan or photograph a document (camera, gallery, PDF, or Google Drive / Files), the **original file is saved with that job** on the phone as soon as the review screen opens.

- **Send a Drive copy after each scan** is on by default (Settings).
- **Until a Google client id is set** (the app today): the Android share sheet opens once, so you can pick **Google Drive → DCT → Building Material**. If you dismiss it, the file stays on the phone and the job's ⋮ menu still has **Share to Google Drive**. Opening the job again does not pop the sheet again.
- **Once a Google client id is set:** the file uploads straight into **DCT / Building Material**. The first time, Google asks you to sign in. If the app can't write that folder yet, you choose **Building Material** once and the phone remembers it.
- Settings says **Scanned documents: saved on this phone. Drive copy: share sheet**, or **Drive copy: DCT / Building Material** after that folder is remembered (or when direct upload is on).
- Paste-text scans have no file. A direct upload (and a share-sheet copy) keep the stored originals on the phone so PDF upload / re-send still works. **Skip Drive copy** is what removes them.

## What's new in 2.3.4 — ✨ Make it professional

One tap does the edit Allen would ask for, instead of driving every slider.

- **✨ Make it professional** is the primary button on the Clean up screen, under the photo in the viewer, and on the Arrange photo sheet.
- That tap removes the background (same on-device model, same download / progress / Cancel), puts the part on a **clean white** background with a little padding and a **soft shadow**, centers it, and applies a stronger catalog brighten, contrast, and a real **unsharp mask** (only inside the part, so the cut edge doesn't pick up a halo from the old background).
- The result shows immediately. **Hold ◐** to see the original. **Save** and **Cancel** are at the top. **White** is the default; **Studio** (soft light gradient) is one tap. **Adjust** opens the brush, crop, and sliders **starting from this result**.
- If background removal is cancelled or fails, the photo is still brightened and sharpened and the screen says the **background was left as-is**.
- The photo is never uploaded. The manual Clean up tools are still there.

## What's new in 2.3.3 — Save a copy of the scan to Google Drive

After you photograph or pick a job document (camera, gallery, or Drive/Files), the **original file** is kept on the phone until you save it or skip.

- **Review screen:** **Save a copy to Drive** (DCT / Building Material), or **Skip Drive copy**.
- **Job menu (⋮):** the same actions stay available for any scan files still stored with that job. Paste-text scans have no file, so they don't show the button.
- **What is uploaded:** only the original photo/PDF bytes you scanned — not the rest of the job. The Drive file name is the part number (or job name), the document type (Photo or PDF), the date, and a short time, with the original extension.
- **How it signs in:** Google Identity Services on the phone, as the Google account you pick. Scope is `drive.file` (files this app creates). The first time, if that account can't write to the Building Material folder yet, you choose **Building Material** once (Google Picker) or grant Drive access so the known folder can be used. The folder id is remembered on this phone.
- **Until a Google client id is set in the app:** the button is **Share to Google Drive** and opens the Android share sheet so you can drop the files in Drive today. Settings explains: "Drive save needs a one-time Google setup."

## What's new in 2.3.2 — Real job forms fill in from a scan

**Why scans of real forms came out empty before:** phone photos of the paper forms
have heavy table grid lines, uneven light and a little skew. Tesseract dropped whole
tables (the Work Instructions header came back empty), and the parser only understood
simple "Label value" lines. It could not read tables, packaging blocks, BOM item lists,
NetSuite printouts (ALL-CAPS labels with the value on the next line), or several documents at once.

- **Better OCR for phone photos:** the page is auto-cropped, deskewed (±4°), scaled up to about 2400 px,
  put through an adaptive threshold, and the table grid lines are removed before OCR. Tesseract then runs in block mode (PSM 6).
  This takes about 0.5 s of preprocessing plus a few seconds of OCR per page.
- **Understands the real layouts:**
  - **Operator Work Instructions:** 4-column header table (two label/value pairs per row, "Part Wt. 0.288" in one cell),
    REQUIREMENT / METHOD rows (split into Quality checks and Operator work instructions, each with its method),
    PACKAGING INFORMATION with several components (e.g. *FP 124 Small Box Back* and *FP 124 Front Plate*, each with its own carton rows),
    packaging description and pallet, and Tool # / Machine # from the notes.
  - **Bill of Materials:** WO#, date, customer, assembly, qty required, machine + tonnage, material, and supply lines with quantities
    (these go into *Required for the job*).
  - **NetSuite item printout:** column labels with values on the next line (item number, display name, customer, machine,
    tool number, cavities, tool cycle time).
- **Several documents → one job:** each photo/file is parsed on its own and then merged. A good value is never replaced by a blank.
  When the documents disagree (for example Tool # 134-4004-02 vs 134-4003-00), the review screen shows an amber
  **"⚠ The documents disagree — tap the right value"** row with one button per value. The value most documents agree on is pre-selected.
- Handwriting is usually not readable. It shows up as an unmatched line you can assign or skip, instead of turning into garbage values.
- **Version is easy to find:** Settings now opens with an **App version 2.3.2** card and a **🔄 Check for update** button.
  The button checks GitHub Pages, installs the new version and reloads. The app also checks for updates when it comes back
  to the foreground and every hour, and `sw.js` is never served from a cache.

## What's new in 2.3.1 — Scanned values now print on the Reference Sheet

**Bug fixed:** part weight, shot weight, material, color and other molding values that came from a scan or paste were saved on the job but were missing from the printed **Mold / Job Reference Sheet**. The causes:
- The reference sheet printed a fixed list of fields, looked up by internal key only. Custom fields, fields with no key, Specs (grade, tonnage, temps, pressures), unknown labels and custom sections printed only on the old Process sheet.
- Jobs made in v2.0.x saved "Color" into *Material grade/color* and "part weight" as *Shot weight*. The v2.1 migration then added empty Color / Part weight fields, and the sheet printed those blanks.
- There were also parser gaps. "Material Type: X" was saved as "Type". "Mold temp" matched Tool #. Header-row tables weren't read. OCR's "Ibs" wasn't treated as lb, so weights printed as grams. Labels inside sentences were matched. On multi-column sheets, values ran on into the next column.

**Where values print now (Reference Sheet):**
- **Mold / Part Information:** Customer, Part name/number, Description, Material, Color, Cavities, Part weight, Shot weight, cycle times, Machine/Press, Tool #, and so on. Values saved under a custom label with the same meaning are picked up too.
- **Material & Process** strip (only fields that have values): Material grade, Colorant/masterbatch, Let-down ratio, Regrind %, Dryer temp/time, Clamp tonnage, Shot size, Barrel temps, Nozzle/zones, Mold temp, Injection/hold pressures, Hold/Cooling times.
- **Other specs:** every other field that has a value, plus custom sections (notes, tables, steps). When they don't fit, the sheet continues on page 2.

**Scan labels recognized** (with or without a colon, value on the same line or the next line, in header-row tables or two-column layouts, tolerant of OCR letter swaps like `weiqht` and `Materia1`):
- **Part weight:** Part Weight, Part Wt, Part Wt. (g), Piece weight, Piece wt
- **Shot weight:** Shot Weight, Shot Wt, Shot size (a weight unit makes it the shot weight)
- **Material:** Material, Resin, Material Type, Resin type, Plastic. *Grade* / Material grade go to Material grade.
- **Color:** Color, Colour, Material Color. Colorant / Masterbatch / MB and Let-down ratio / LDR have their own fields.
- **Units:** g, grams, kg, oz, lb, lbs, OCR "Ibs"/"1bs", cc, in³, °F/°C, psi/bar, s/sec, %, ton. A unit written in the label is used too, e.g. "Part Wt. (g)" or "Regrind %".
- **Other molding fields:** cycle time, cavities / cavitation, press / machine, clamp tonnage, mold / tool number, part number, customer, regrind %, dryer temp/time, barrel temps, nozzle, zones, mold temp, injection / hold pressure, hold time, cooling time.

**Review screen:**
- Unknown "Label: value" lines are offered as **Other spec**.
- Lines that matched nothing are listed under **Not matched to a field** with a dropdown so you can assign each one to any field or keep it as an Other spec.
- A banner warns when some values are unchecked.

**Existing jobs:** a safe migration (schema 4) runs on load, and no data is deleted:
- Custom or unkeyed fields whose label means Part weight, Shot weight, Material, Color and so on are linked to the proper field.
- A v2.0 *Material grade/color* that holds only a color is copied into Color.
- If two fields hold different values, both are kept, and the extra one prints under Other specs.

**⋮ → 🔁 Re-check notes / saved scan** re-reads text saved in Notes into the review screen. Use it if a scan's text ended up in Notes.

**OCR:** runs at a higher resolution and in sparse-text mode, and rebuilds lines from word positions so that labels and values in table columns stay together.

## What's new in 2.3.0 — ✨ Clean up (photo editor)

A full-screen **✨ Clean up** editor for one photo: remove the background, put the part on a clean backdrop, and touch it up. It works in light and dark mode. It has four tabs:
- **Background.** **Remove background** runs *on the phone*. Photos are never uploaded anywhere. Backdrops: None (transparent), White, Light gray, Studio (soft light gradient), Company navy, a Custom color picker, and **Photo…** (pick any picture, with optional Blur). Other options: **Soft shadow** under the part, and **Center & fit**, which centers the part with padding when a new background is used.
- **Touch up.** **Auto enhance** (levels, white balance, gamma), plus Brightness, Contrast, Sharpness and a **Straighten** slider (±15°). There are also ⟲ / ⟳ 90° buttons.
- **Crop.** Free, 1:1 or 4:3. Drag the corners, or drag inside the box to move it.
- **Brush.** Fixes the cutout by hand. **Erase** removes leftover background, **Restore** paints the part back, and there's a brush-size slider, stroke Undo and **Auto cutout** (reset to the model's mask). Zoom with two fingers or the + / − buttons, and pan with two fingers.
- **Before / after:** hold the ◐ button to see the original, or tap it quickly to toggle.
- **Save** replaces the job's photo in the same position with the same label. **Cancel** throws the edits away.

Where to find it:
- **After adding photos:** a toast asks "✨ Clean up this photo?" (Clean up / Skip). For several photos it asks "Clean up N new photos?" (One by one / Skip all). The one-by-one editor shows "Photo 2 of 5" and a Skip rest button. To turn this off, go to ⚙️ → **Offer cleanup after adding photos**.
- **Arrange photos → tap a photo → ✨ Clean up** (and **↺ Revert to original**). Both can be undone.
- **Photo viewer:** the ✨ Clean up / ↺ Revert to original buttons are under the picture.
- **Batch:** **✂️ Remove background from all N photos…** at the bottom of the Arrange screen. Pick one backdrop (white / gray / studio / navy / transparent) with Auto enhance, Shadow and Center & fit options. It shows progress and can be cancelled, and the whole run is one Undo step.

How it works:
- **Model:** [@imgly/background-removal](https://github.com/imgly/background-removal-js) 1.7.0 (ISNet, quantized `isnet_quint8`, ONNX Runtime Web / WASM) runs in a Web Worker. It downloads the **first time you tap Remove background, about 54 MB** (44 MB model + 12 MB WASM runtime + ~0.5 MB JS). The download shows progress and can be cancelled. The service worker keeps it in a separate cache (`tjl-bgmodel-v1`), so after that it **works offline** and survives app updates. It is not part of the app-shell precache. If the phone is offline on first use, you get a clear message. ⚙️ shows whether the remover is downloaded and lets you delete it. The model works on objects, not just people. The library is AGPL-3.0 licensed, which fits this open, public repo.
- The model looks at a 1024 px version of the photo. Its mask is scaled back up to the working size (up to 1280 px), cleaned up (firmer edges, stray specks dropped) and applied. The worker is shut down right after each cutout to give memory back.
- **Output:** with a backdrop, the photo is flattened and saved as JPEG q0.82 (≤1280 px), like other photos, so it prints well. With **None (transparent)**, it's saved as PNG so the transparency is kept. The print sheet shows it on white.
- **Original kept:** the first time a photo is cleaned up, its original picture stays in IndexedDB. The photo record keeps `origId` (plus `origBytes/origW/origH/cleanedAt`). **↺ Revert to original** (viewer or Arrange) brings it back. Re-editing a cleaned photo starts from the saved result (or tap **↩ Start over from the original photo**) and keeps the same original. Backups, job export and Duplicate job include the originals, so **a cleaned photo takes about twice the space in a backup**. To free that space, use ⚙️ → **Forget kept originals** (this removes the revert option). Older data needs no migration, and bad `origId` values are dropped safely.

## What's new in 2.2.0 — Arrange photos

A full-screen **Arrange photos** screen for putting photos in the exact order they print on the reference sheet. Open it from **↕ Arrange** in the job's Photos section, or **↕ Arrange photos** on the Print screen.
- The grid matches the sheet: 4 across, the same rows (a short last row is centered), big position numbers and labels, and a dashed **✂ Page 2** divider after photo 12 (then every 20).
- **Drag and drop:** on a phone, press and hold a photo for about ¼ s, then drag it. A dashed "Drop here" slot shows where it will land. The page scrolls on its own near the top and bottom edges, and a quick swipe still scrolls normally. With a mouse, just drag.
- **Tap a photo** for big buttons: Move first / last / earlier / later, **Move to position…** (tap a number 1–N), **Change label** (template views or your own text), **Replace picture** (camera, gallery or Google Drive / Files; the label and position stay), **Rotate 90°** (saves a rotated, compressed JPEG), View full size, and **Delete**.
- **⇅ Preset order** sorts photos into the template view order: mold front (A), rear (B), side left, side right, top, bottom, insert detail, side profile, then finished part top, bottom and front edge. Other photos keep their order after those.
- Every change saves immediately. **↶ Undo** (bottom bar, top bar, or UNDO on the toast) steps back through the changes made on this screen. **✓ Done** returns to where you came from. The job's Photos grid and the printed sheet follow the new order.
- The old ⇄ Reorder mode has been replaced by this screen. ◀ / ▶ in the photo viewer still work.

## What's new in 2.1.0 — Mold / Job Reference Sheet

- **Print → Reference sheet** (new default): one Letter page laid out like the shop's Mold / Job Reference Sheet: branded header, a photo grid with a blue label bar on every photo, then Part info / Supplies / Carton & packaging / Packaging description / Operator work instructions / Quality checks / Notes, and a footer band.
  - **All photos print.** 1–4 photos go in one row, 5–8 in rows of 4, 9–12 in rows of 4 with a short last row centered. Photos 13+ continue on page 2 (up to 20 per extra page). If the text columns run long, the photo band shrinks so page 1 still fits.
  - Temps and pressures show as a compact **Process** strip, but only when they have values.
- **Print → Process sheet**: the older layout (specs, temps, pressures, setup steps, recent runs) is still one tap away.
- New job sections: Mold / part information (part #, description, color, part weight, machine cycle time, parts/hr, machine, work order, date, revision), Required for the job (supplies) table, Carton / packaging, Packaging description, Operator work instructions, Quality checks, Notes / comments. Older jobs get the missing sections added automatically. Nothing is deleted or overwritten.
- Photo labels now match the template views (mold front / rear / side / top / bottom, insert detail, side profile, finished part views). To change the order photos print in, use **↕ Arrange** in Photos (2.2.0), or ◀ / ▶ in the photo viewer.
- Settings → **Company branding**: company name, tagline, slogans, footer text and an optional logo (compressed and stored on the phone).
- Scan-to-fill also reads Part Number, Description, Color, Part/Shot Weight (lbs), Avg./Machine Cycle Time, Parts Per Hour, Machine, Work Order, Date, Revision, Carton Size, Qty per Carton, Pallet Size and Cartons per Layer.

## Run locally
```bash
cd /workspace/tooling-job-log-v2
python3 -m http.server 8766
# open http://localhost:8766/
```
The service worker needs http(s) or localhost. If you open the file with `file://`, the app works but the service worker doesn't, so nothing is cached for offline use.

## Put it on GitHub Pages and install it on Android
1. Create a repo and commit the contents of this folder. `shots/` and `tests/` are optional.
2. Go to Settings → Pages and choose Deploy from branch → `main` / root.
3. Open `https://<user>.github.io/<repo>/` on the phone in Chrome.
4. Tap ⋮ → **Install app** (or **Add to Home screen**). It opens full-screen as "Job Log".
5. Open ⚙️ → **Download scanning engine for offline** once while on Wi-Fi. After that, scanning works with no signal too. The app also tries this by itself on Wi-Fi about 8 seconds after first launch.

**Shipping an update:** edit `index.html`, then bump `VERSION` in `sw.js`. The next time the phone opens the app, it shows "A new version is ready → Update".

## Features
- **Job list:** Search covers every field: tool #, customer, part, material, press, and also notes, steps and run-log text. Multi-word searches try the exact phrase first (so "press 3" doesn't also match "3.5 s"), then fall back to all-words. Status chips (All / Active / Setup / On hold / Done) show counts. Press chips are built from your jobs. Sort by recently updated, tool #, or customer. Pinned (★) jobs stay on top. Cards show a thumbnail, material, setup progress and "updated 2h ago".
- **Structured process sheet:** New jobs start with default sections:
  - **Specs:** Material, Grade/color, Dryer temp/time, Cavities, Shot weight g, Cycle time s, Runner type, Gate type, Shrinkage %
  - **Temperatures:** Nozzle, Zones 1–4, Mold A side, Mold B side (°F or °C)
  - **Pressures & speeds:** Injection pressure, Hold pressure, Hold time, Back pressure, Screw RPM, Cooling time
  - **Setup steps** (8 sensible defaults) and **Notes**

  Values are always editable. Tap **Edit** on a section to rename it, reorder or delete fields, change units (there's a list of suggestions), or move and delete the section. Deletes can be undone. You can add custom sections (fields, checklist or notes). Fields with numeric units bring up the number keyboard, and Enter jumps to the next field. There's a preference for °F/psi or °C/bar on new jobs.
- **Templates / duplicate:** ⋮ → *Save as mold template* (with values, or as a blank layout). **+ New job → From a mold template** creates a new job in Setup status with the press cleared. *Duplicate job* copies the sheet and photos but clears the checklist and run log.
- **Setup checklist mode:** Steps have big check boxes on the sheet, with a progress bar and ↺ Reset. **Setup mode** is a full-screen view:
  - large text, and a sticky "5 / 8 steps" progress bar
  - the next step is highlighted, and tapping anywhere on a row toggles it
  - a key-settings grid (temps and pressures) for reference while setting up
  - the screen stays on (Wake Lock)
  - a short vibration on each check, and "All steps done → Log run" at the end

  Reset can be undone.
- **Run history / change log:** Each entry has a date, operator (remembered and suggested), what changed, cycle time, and issues. Quick chips cover common changes. If you edit an existing value on the sheet (for example hold pressure 850 → 900), it's saved as an **unlogged change**. These show as a banner and get pre-filled into the next entry. Saving an entry can also update Cycle time on the sheet. The log shows the cycle-time range. You can edit or delete entries (with undo).
- **Scan to fill:**
  - Input can be a camera photo, one or more gallery images, a PDF (all pages, up to 15), or **Paste text** (from Google Lens).
  - For a PDF, the text layer is used when it has one (exact and instant). Scanned pages go through OCR with Tesseract.js, after grayscale and contrast cleanup.
  - A synonym dictionary maps shop wording to fields, for example "Inj Press", "1st stage pressure", "Hold/Pack", "Barrel zone 1", "Z1", "A-side/cavity side", "B-side/core side", "BP", "Screw speed", "Dry temp"/"Dry time". Numbers are split from their units and the units are normalized (°F, psi, s, hr, rpm, g, in…). Common OCR digit mistakes are fixed (O→0, l→1).
  - The unit is checked against the field type: "Hold 5 sec" goes to Hold time, not Hold pressure.
  - Labels you added yourself are matched too. Other "Label: value" lines are offered as new fields, unchecked.
  - **You always review before anything is applied.** Each value shows a confidence %, its current value, and the source line. You can edit the value and unit. Low-confidence items start unchecked. You can optionally save the raw scanned text into Notes.
  - Scanning from **+ New job** creates the job only when you tap *Create job*.
- **Photos:** Take a photo or upload several at once. Each is compressed to 1280 px JPEG q0.72 (about 50–250 KB). You get quick label presets (Part, Mold A/B side, Gate, Water lines, Setup sheet, Defect…) or can type your own. Tap a photo for a fullscreen viewer with swipe/prev/next, relabel and delete (with undo).
- **Print / share:** A clean one-page Letter sheet. It has a navy header with tool #, part, and a **Job ID label** (e.g. `J-0PQK1`), plus customer, press, status and date. Below that are up to 4 labeled photos, a 2-column spec layout, a checklist with empty ☐ boxes, notes, and the last 3 runs. **Print / Save PDF** uses Chrome's print dialog; you can share the PDF from there. **Share text** uses the Web Share API to send a plain-text summary to SMS, WhatsApp or email; if sharing isn't available it copies to the clipboard. There's also *Copy summary* and *Export job file*.
- **Backup:** ⚙️ → **Share backup file** (Web Share with the file, e.g. to Google Drive or Gmail) or **Download backup file**. Either way you get one `.json` with all jobs, templates and photos (as data URLs). **Import / merge** matches jobs by ID and keeps whichever copy is newer, adds new ones, restores photos, and shows a summary. Importing onto a fresh phone removes the untouched sample jobs. You can export a single job from the job menu. A **14-day backup reminder** banner can be snoozed for 3 days. The settings page shows last backup, storage used, and whether storage is protected; the app requests `navigator.storage.persist()`.
- **General:** Light/dark/system theme (◐ button in Setup mode and Settings). The Android back button works because views use hash routes (`#/job/<id>/setup`). Destructive actions have undo. Tap targets are 44–64 px, and main actions sit at the bottom of the screen (bottom bar, FAB, setup bar) so you can reach them with your thumb.
- **Examples:** Two sample jobs are marked **EXAMPLE**: T-1042 "Cap, 28mm" (PP, Press 7, setup 5/8, 3 run entries, photos) and T-2210 "Battery door, housing" (ABS, Press 3). There's also one example template. Remove them with ⚙️ → *Remove example jobs & template*, or delete each one.
- **v1 data:** On first run, jobs saved by v1 on the same origin (`toolingJobLog.v1`) are imported automatically. Photos carry over because v2 uses the same IndexedDB store.

## Tests
`tests/test.py` runs 52 checks with headless Chrome at 412×915 and writes the screenshots:
```bash
python3 -m venv .venv && . .venv/bin/activate && pip install playwright pillow
python tests/make_fixtures.py        # generates sheet.png + scan2p.pdf in the current dir
python tests/test.py                 # expects the server on :8766; fixture paths are at the top of the script
python tests/test_refsheet.py        # reference sheet, branding, migration
python tests/test_arrange.py         # Arrange photos: touch long-press drag, mouse drag, auto-scroll, action sheet, undo, print order
python tests/make_cleanup_sample.py  # synthetic "part on a busy workbench" photo + ground-truth mask (tests/fixtures/)
python tests/make_scan_fixtures.py   # sample mold sheet PDF (text layer) + PNG (for OCR) in tests/fixtures/
python tests/test_realforms.py       # 2.3.2 the 3 real phone-photo forms (tests/fixtures), merge/conflicts, apply, detail, sheet, update flow
python tests/test_phone.py           # 2.3.6 save scans to DCT Document folder / Download folder
python tests/test_docpdf.py          # 2.3.7 scan → PDF → Apps Script post (script.google.com is intercepted, never reached), offline queue
python tests/test_naming239.py       # 2.3.9 '<Part name> <date>.pdf' names, fallbacks, uniqueness, stability, copies only on request
python tests/test_upload238.py       # 2.3.8 Upload all with 19 big scans: small posts, progress/Stop, timeout+retry, waiting+unsent, Re-send all, docExists check
python tests/test_drive.py           # 2.3.5 auto-save scan on the job + Drive copy (share sheet or mocked upload)
python tests/test_scanfields.py      # 2.3.1 scan labels/units, review + assign, apply, detail, both print layouts, page 2, migration
python tests/test_cleanup.py         # ✨ Clean up: every entry point, REAL background removal (downloads the model), backgrounds,
                                     # sliders, crop, rotate, brush, save/revert/cancel, print sheet, batch, offline, dark mode, setting
```
It covers:
- service worker registration, control and caching; manifest; icon sizes
- search, filters and pinning
- pending-change capture, checklist, reset and undo, run log
- paste parsing (10 field checks) and applying the review
- one-page print (PDF page count)
- blank job, template, job from template, duplicate
- custom field and undo
- photo compression, labeling and viewer
- OCR on a real image (8/8 key fields) and on a 2-page image PDF (values from both pages)
- full and per-job export, import into a fresh profile, re-import without duplicates
- backup reminder, delete + undo, offline reload

Chrome's `Page.getInstallabilityErrors` reports no errors, so the app is installable.

## Known gaps
- **Clean up / background removal:**
  - Accuracy is good on a solid part against a background that's clearly different. It is weaker on **clear, translucent or shiny parts** (reflections of the bench get kept or holes get cut), on parts the same color as the background, and on **clutter touching the part** (it's often kept as part of the "object"). Use the Brush to fix these. On the synthetic test photo the cutout overlapped the true part by IoU 0.67, because touching clutter was kept. A real stapler photo came out clean.
  - **Speed:** the model runs single-threaded WASM on the CPU, because GitHub Pages can't send the COOP/COEP headers that multi-threading needs, and WebGPU isn't used. It takes about 8–9 s per photo on a desktop CPU, and likely **15–40 s on a mid-range phone** (not measured). Batch on many photos takes a while.
  - **Memory:** about 0.8 GB peak while the model runs (its input is fixed at 1024×1024). On phones with little RAM, Chrome might kill the tab. The worker is shut down after each photo to limit this.
  - Tested in desktop headless Chrome with Android emulation (412×915, touch). **Not yet tried on a physical Android phone.**
  - Rotate 90° in Arrange rotates the cleaned photo only. The kept original isn't rotated, so Revert brings back the original orientation.
- OCR runs in the browser (Tesseract). It works well on clean printed sheets. Handwriting, glare, curled paper and complex tables are much less reliable. **Paste text from Google Lens** is the most accurate route on Android. Label/value tables, header-row tables and two-column sheets are handled. Dense 3-column sheets still misread a word now and then (e.g. a work-order line), so always check the review screen. The migration can't tell a v2.0 "part weight" that was saved as Shot weight from a real shot weight, so check those old jobs by eye.
- Ordinal barrel names (front/center/rear/feed) are ambiguous from shop to shop. They're mapped to Zones 1–4 at low confidence and start unchecked.
- The OCR engine and English data (~7 MB) have to download once before scanning works offline. Everything else works offline after the first load.
- Share PDF goes through the print dialog ("Save as PDF"). There's no one-tap PDF file share. There's no QR code, only a printed Job ID label.
- Data lives on this phone. Chrome's "Clear site data", or uninstalling the app, deletes it. Turn on Automatic Drive backup (2.10.0), or back up by hand (the app reminds you after 14 days). The Drive backup needs one tap when Google's hour-long sign-in has run out; a web app cannot back up while it is closed. There's no automatic sync between devices.
- The backup JSON embeds photos as base64, so files get large with hundreds of photos.
- Arrange photos: Undo history covers the current visit to the screen only. It's cleared when you tap Done, and pictures that were replaced, rotated or deleted are removed from storage then. If you close the app while on the Arrange screen, those old pictures stay in phone storage unused. They take up space but are never shown or backed up.
- Drag and drop has been tested in desktop Chrome with emulated Android touch (CDP touch events), not yet on a physical phone. If a long-press ever doesn't pick a photo up, tap it and use Move to position.
- Fonts (Barlow) load from Google Fonts and are cached by the service worker. On a first load with no connection they fall back to system fonts.

### Smart Mold Scan (2.9.26 test branch)

Under **Mold Settings**, choose **TMC** or **Yizumi**. Each machine has its own
editable rows; choosing a different layout does not erase values. If a job
contains values from the original setup-sheet editor, those can be opened under
**Previously saved setup sheet values**. Smart Mold Scan uses the existing
on-device readers and mapped screen slots. Check each row to save it, use the
original photo to verify the reading, and enter unreadable settings manually.
No controller is connected to or written by the app. Core and Valve Gate on
Yizumi and mold-height adjustment on TMC are manual entry in this version.
The test branch does not replace the installed production app.

Run the mapping and JavaScript syntax checks with
`node tools/check-mold-profiles.cjs`.

**Files / Google Drive (2.9.27 test):** In Mold Settings → Smart Mold Scan,
pick a PDF or an image with the phone's system file picker. Select Drive
under Browse when Android offers it, or download the file to Downloads
first. This option does not require signing the app in to Drive or grant it
access to other files. Recognized information is shown for review before applying.

**Yizumi PDF field layout (2.9.28 test):** Mold Open shows 1, 2, and End;
Mold Close has no High Pressure position. Injection shows 1 and 2, with End
for pressure and velocity only. Plasticize, Hold, and Ejector show End only.
Charge speed is labeled RPM. Hidden fields from earlier tests are preserved
in stored job data, not read or written by the new scan review.

**TMC sheet alignment (2.9.29 test):** The TMC controller layout follows the
TMC PDF's stage order, grouped Charge PT/Timer, and Transfer Mode I/O and
Set columns. New boxes without reliable scanner mappings, such as Transfer
I/O, the three injection pressures, and ejector return pressure, are manual
entry. Earlier saved readings retain their original storage positions; an old
Actual transfer reading is not reinterpreted as I/O.

**Machine selector (2.9.30 test):** In a new job or the job header, selecting
TMC or Yizumi automatically selects its Mold Settings sheet. The machine
and part numbers stay on the job rather than appearing again inside Mold
Settings. Each layout keeps its own saved values.
Standalone mold templates still have a layout selector.
