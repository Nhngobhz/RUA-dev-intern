# Student Information System for RUA

A small student information system built on [NocoBase](https://www.nocobase.com), from
[nocobase-template](https://github.com/Bunnarin/nocobase-template).
It holds 4 faculties, 4 majors, 12 courses, 149 students and 641 scores.

## Set it up

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/), and it must be running.
Run every command in the project folder.

1. Copy the example settings:

   ```powershell
   Copy-Item .env.example .env
   ```

   Open `.env` and set your own `DB_PASSWORD` and `APP_KEY`. Leave `DB_USER` and `DB_DATABASE` as they are.

2. Start only the database, then wait about 10 seconds:

   ```powershell
   docker compose up -d postgres
   ```

3. Load the data:

   ```powershell
   docker cp result.sql postgres:/tmp/result.sql
   ```

   ```powershell
   docker exec postgres pg_restore --no-owner -U postgres -d erp /tmp/result.sql
   ```

4. Start the app:

   ```powershell
   docker compose up -d
   ```

5. After about a minute, open <http://127.0.0.1:13000> and sign in with the template's default account:
   `nocobase` / `admin123`.

The app only accepts connections from your own computer. Change the default password before opening it to anyone else.

## Use it

| I want to | Go to |
|---|---|
| Find a student | **Student Info → Students**, then search by faculty, major or name |
| See all of one student's scores | **Students → View** on that student |
| Add, edit or delete a student | **Students → Add new**, **Edit** or **Delete** |
| See a whole faculty's scores, laid out like the original sheet | **Student Info → Score Sheet**, then pick a faculty |
| Look up scores | **Student Info → Scores**, then search by course, student or major |
| Change faculties, majors or courses | **Setup** |

To stop the app, run `docker compose down`. Your data stays in the `storage` folder.

## How the data is organized

```mermaid
erDiagram
    faculty ||--o{ program : has
    program ||--o{ student : has
    student ||--o{ score : gets
    course  ||--o{ score : "is graded by"
```

`program` is the table behind **Majors**.

- Each score is its own row, linking one student to one course in one academic year.
- A student's faculty comes from their major, so the two can't disagree.
- The same name and birthday can't be entered twice, and a student can't have two scores for the same course in the same year.
- A faculty, major, course or student that is still in use can't be deleted.
- A score must be between 0 and 100.
- A course stores its total, theory and practice credits, shown as `3 (2-1)`.

## The Score Sheet page

NocoBase's own tables can't turn courses into columns or merge header cells, so this page is a JS block.
Its code is in [`score-sheet.js`](score-sheet.js).

- It has one row per student and one column per course. The columns come from the scores, so a new course shows up by itself.
- You can search by student name, and show only one sex or only students with a score below 50.
- Scores below 50 are grey, as in the original sheet.
- A blank cell means there is no score. A `0` is a real zero.

The app runs the copy saved in the page, not the file. If you change one, change the other:
turn on the UI editor, open the block's settings and choose **Write JavaScript**.

## Files

| File | What it is |
|---|---|
| `docker-compose.yml` | Runs NocoBase and PostgreSQL |
| `.env.example` | Settings to copy into `.env` |
| `result.sql` | The whole app: tables, pages and data |
| `score-sheet.js` | Code of the Score Sheet page |
| `storage/uploads/` | The logo. Uploaded files aren't part of `result.sql` |

## Save your changes

After changing anything in the app, export it again:

```powershell
docker exec postgres pg_dump -Fc -U postgres -d erp -f /tmp/result.sql
```

```powershell
docker cp postgres:/tmp/result.sql result.sql
```

Don't use `> result.sql` in PowerShell. It corrupts the file.

## Known issue

The **SQL console** page needs the `@bunnarin/plugin-block-sql-console` plugin, which isn't included here.
Without it, that page won't work and the log shows "Cannot find plugin". The rest of the app runs normally.
