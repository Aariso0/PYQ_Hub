# Archive, Auth & Uploads

## Public Browsing, Preview & Download

- Unauthenticated visitors can browse the full archive, filter by **Department** (`ALL`, `CSE`, `IT`, `ECE`, `EE`, `ME`, `CE`, `IP`, `EI`, `BM`, `OTHER`), **Resource Type** (`ALL`, `PYQ`, `NOTES`, `HANDWRITTEN`, `LAB`, `SYLLABUS`), and **Semester** (`ALL`, `1–8`), search by keyword/subject code, sort by **Newest** or **Top Rated**, preview documents in a new browser tab, and download files directly. Clicking anywhere on a resource card opens its preview; interactive controls (hold-to-delete, edit, vote, download, preview icon) keep their own actions.

## `@sgsits.ac.in` Email OTP Authentication

- **Domain Guard**: `isValidSgsitsEmail` enforces an exact `@sgsits.ac.in` domain match before requesting an OTP.
- **OTP Flow**: Two-step modal (`AuthModal`) accepts the college email and 6-digit OTP. In Appwrite mode, `verifyEmailOtp` polls `account.get()` until the server-side `sgsits` label is attached. In demo mode, any 6 digits create a local session.
- **14-Day Inactivity Reset**: Any `401` (`SessionExpiredError`) clears the current session and prompts re-verification. Demo mode includes a `Simulate 14d Reset (401)` action in the account menu to test this recovery path.
- **Server-Side Enforcement**: The `pyq-hub-guard` Appwrite function deletes any user created with a non-`@sgsits.ac.in` email and attaches the `sgsits` label to verified college users. Collection and bucket permissions enforce `label:sgsits` for uploads and voting, so the client-side checks are convenience, not the trust boundary.

## Uploads, Voting, Editing & Deletion

- **Upload Modal**: Supports Title, Subject Code, Subject Name, Department, Semester (`1–8`), Resource Type, optional Exam Year (for PYQs), and drag-and-drop / file picker validation (`pdf, doc, docx, ppt, pptx, png, jpg, jpeg, md, txt`, max `20 MB`).
- **Voting**: Signed-in students can cast or toggle thumbs-up (`1`) and thumbs-down (`-1`) ratings via the liquid-fill vote buttons.
- **Owner Editing**: Uploaders see an edit icon on their own resource cards that reopens the upload dialog prefilled with the resource metadata. They can change any field and optionally drop a replacement file using the same extension/size validation; the existing file stays in place when no new file is selected.
- **Hold-to-Delete**: Uploaders see a `Hold to Delete` button on their own resources (3400ms linear hold, ≤200ms exit drain) to prevent accidental deletions.
