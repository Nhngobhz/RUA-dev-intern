// Score Sheet: one faculty's scores, laid out like the faculty's own spreadsheet.
// This is the code of the JS block on the page Student Info > Score Sheet.

const { React } = ctx.libs;
const { Alert, Button, Checkbox, Empty, Input, Select, Space, Spin, theme } = ctx.libs.antd;
const { useEffect, useState } = React;

const PASS_MARK = 50; // the spreadsheet shades every score below this in grey
const NO_FILTERS = { name: '', sex: '', lowOnly: false };

// Colors come from the app's theme, so the sheet fits both light and dark.
// Khmer is set larger and looser than English, because its marks stack above and below the letters.
// "Khmer Regular" is for computers without Noto Sans Khmer. It keeps headers in the regular weight,
// because the bold of Windows' own Khmer font (Leelawadee UI) is unreadable at this size.
const sheetCss = (token) => `
@font-face { font-family: 'Khmer Regular'; font-weight: 100 900; src: local('Khmer OS Battambang'), local('Khmer UI'), local('Leelawadee UI'), local('Khmer Sangam MN'); }
.score-sheet { overflow-x: auto; margin-top: 24px; color: ${token.colorText}; font-size: ${token.fontSize}px; }
.score-sheet :lang(km) { font-family: 'Noto Sans Khmer', 'Khmer Regular', sans-serif; font-size: 1.15em; line-height: 1.8; }
.score-sheet .title { margin-bottom: 20px; text-align: center; }
.score-sheet .title :lang(km) { font-size: 1.5em; font-weight: 600; }
.score-sheet .title .english { color: ${token.colorTextSecondary}; font-size: 1.1em; }
.score-sheet table { width: 100%; max-width: 1280px; margin: 0 auto; border-collapse: separate; border-spacing: 0; text-align: center; font-variant-numeric: tabular-nums; border: solid ${token.colorBorder}; border-width: 1px 0 0 1px; border-radius: 8px; overflow: hidden; }
.score-sheet th, .score-sheet td { padding: 7px 10px; border: solid ${token.colorBorder}; border-width: 0 1px 1px 0; }
.score-sheet th { background: ${token.colorFillAlter}; font-weight: 600; }
.score-sheet .course { min-width: 110px; }
.score-sheet .credits { color: ${token.colorTextSecondary}; font-weight: 400; }
.score-sheet .name { min-width: 150px; text-align: left; }
.score-sheet .nowrap { white-space: nowrap; }
.score-sheet tbody tr:nth-child(even) { background: ${token.colorFillQuaternary}; }
.score-sheet tbody tr:hover { background: ${token.controlItemBgActive}; }
.score-sheet td.low { background: ${token.colorFill}; }
.score-sheet td.no-match { padding: 32px; color: ${token.colorTextSecondary}; }
`;

// Load every matching row of a table, sorted by ID.
async function loadAll(collection, { filter, appends } = {}) {
  const resource = ctx.makeResource('MultiRecordResource');
  resource.setResourceName(collection);
  resource.setSort(['id']);
  if (filter) resource.setFilter(filter);
  if (appends) resource.setAppends(appends);
  resource.addRequestParameter('paginate', false); // the default is only 20 rows
  await resource.refresh();
  return resource.getData() || [];
}

// 2025 -> "2025-2026"
const yearRange = (year) => `${year}-${Number(year) + 1}`;

// "2025-2026" -> "២០២៥-២០២៦"
const khmerDigits = (text) => text.replace(/\d/g, (d) => '០១២៣៤៥៦៧៨៩'[d]);

// "2007-12-01" -> "12/1/2007", without going through a time zone
function shortDate(value) {
  const [year, month, day] = String(value || '').slice(0, 10).split('-').map(Number);
  return day ? `${month}/${day}/${year}` : '';
}

// "3 (2-1)": total (theory-practice)
function creditText({ credits, theoryCredits, practiceCredits }) {
  const hasSplit = theoryCredits != null && practiceCredits != null;
  return hasSplit ? `${credits} (${theoryCredits}-${practiceCredits})` : `${credits ?? ''}`;
}

// Turn score rows (one per student and course) into a grid: students down, courses across.
// Scores arrive oldest first, so courses keep the order they were first entered in, like the spreadsheet.
// That order comes from every year, so one missing score can't move a column.
function toGrid(scores, year) {
  const courses = new Map();
  const students = new Map();
  for (const { student, course, academicYear, value } of scores) {
    if (!student || !course) continue;
    if (!courses.has(course.id)) courses.set(course.id, { ...course, taught: false });
    if (Number(academicYear) !== year) continue;
    courses.get(course.id).taught = true;
    if (!students.has(student.id)) students.set(student.id, { ...student, scores: {} });
    students.get(student.id).scores[course.id] = value;
  }
  return {
    courses: [...courses.values()].filter((c) => c.taught),
    students: [...students.values()].sort((a, b) => Number(a.id) - Number(b.id)),
  };
}

// A blank cell has no score, so it is not a low one.
const isLow = (value) => value != null && value < PASS_MARK;

// A student is shown only if they match every filter that is set.
function matches(student, { name, sex, lowOnly }) {
  return (
    (student.englishName || '').toLowerCase().includes(name.trim().toLowerCase()) &&
    (!sex || student.sex === sex) &&
    (!lowOnly || Object.values(student.scores).some(isLow))
  );
}

function Sheet({ faculty, year, courses, students }) {
  const { token } = theme.useToken();
  const courseWidth = `${72 / courses.length}%`; // equal columns, leaving room for name, sex and birthday
  return (
    <div className="score-sheet">
      <style>{sheetCss(token)}</style>
      <div className="title">
        {faculty.khmerName && <div lang="km">{`${faculty.khmerName} (ឆ្នាំសិក្សា ${khmerDigits(yearRange(year))})`}</div>}
        <div className="english">{`${faculty.name} (Academic year ${yearRange(year)})`}</div>
      </div>
      <table>
        <thead>
          <tr>
            <th rowSpan={4} className="name"><span lang="km">ឈ្មោះ</span></th>
            <th rowSpan={4} className="nowrap"><span lang="km">ភេទ</span></th>
            <th rowSpan={4} className="nowrap"><span lang="km">ថ្ងៃខែឆ្នាំកំណើត</span></th>
            <th colSpan={courses.length}><span lang="km">មុខវិជ្ជានិងចំនួនក្រេឌីត</span> (Subjects and Number of Credits)</th>
          </tr>
          <tr>{courses.map((c) => <th key={c.id} className="course" style={{ width: courseWidth }}><span lang="km">{c.khmerName}</span></th>)}</tr>
          <tr>{courses.map((c) => <th key={c.id} className="course">{c.name}</th>)}</tr>
          <tr>{courses.map((c) => <th key={c.id} className="course credits">{creditText(c)}</th>)}</tr>
        </thead>
        <tbody>
          {students.map((s) => (
            <tr key={s.id}>
              <td className="name">{s.englishName}</td>
              <td>{s.sex}</td>
              <td>{shortDate(s.birthday)}</td>
              {courses.map((c) => {
                const value = s.scores[c.id];
                return <td key={c.id} className={isLow(value) ? 'low' : ''}>{value}</td>;
              })}
            </tr>
          ))}
          {!students.length && <tr><td className="no-match" colSpan={3 + courses.length}>No students match these filters</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function App() {
  const [faculties, setFaculties] = useState([]);
  const [facultyId, setFacultyId] = useState();
  const [scores, setScores] = useState([]); // every year of the selected faculty
  const [year, setYear] = useState();
  const [filters, setFilters] = useState(NO_FILTERS); // kept when the faculty changes, to look for the same name in another
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadAll('faculty')
      .then((rows) => {
        setFaculties(rows);
        setFacultyId(rows[0]?.id);
        if (!rows.length) setLoading(false);
      })
      .catch((e) => {
        setError(e.message);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!facultyId) return undefined;
    let stale = false; // true once another faculty is picked, so a slow answer can't replace a newer one
    setLoading(true);
    setError('');
    loadAll('score', {
      filter: { student: { program: { facultyId: { $eq: facultyId } } } },
      appends: ['student', 'course'],
    })
      .then((rows) => {
        if (stale) return;
        setScores(rows);
        setYear(rows.length ? Math.max(...rows.map((r) => Number(r.academicYear))) : undefined);
      })
      .catch((e) => {
        if (stale) return;
        setScores([]);
        setError(e.message);
      })
      .finally(() => {
        if (!stale) setLoading(false);
      });
    return () => {
      stale = true;
    };
  }, [facultyId]);

  // Clear the old scores together with the change, so they never show under the new faculty's title.
  function pickFaculty(id) {
    setFacultyId(id);
    setScores([]);
    setYear(undefined);
  }

  const faculty = faculties.find((f) => f.id === facultyId);
  const years = [...new Set(scores.map((r) => Number(r.academicYear)))].sort((a, b) => b - a);
  const { courses, students } = toGrid(scores, year);
  const shown = students.filter((s) => matches(s, filters));
  const filtering = Boolean(filters.name.trim() || filters.sex || filters.lowOnly);
  const setFilter = (change) => setFilters({ ...filters, ...change });

  return (
    <div>
      <Space wrap>
        <span>Faculty:</span>
        <Select
          style={{ width: 380 }}
          value={facultyId}
          onChange={pickFaculty}
          options={faculties.map((f) => ({ value: f.id, label: f.name }))}
        />
        <span>Academic year:</span>
        <Select
          style={{ width: 130 }}
          value={year}
          onChange={setYear}
          options={years.map((y) => ({ value: y, label: yearRange(y) }))}
        />
      </Space>
      <Space wrap style={{ display: 'flex', marginTop: 12 }}>
        <span>Student:</span>
        <Input
          style={{ width: 220 }}
          placeholder="Search by name"
          allowClear
          value={filters.name}
          onChange={(e) => setFilter({ name: e.target.value })}
        />
        <span>Sex:</span>
        <Select
          style={{ width: 110 }}
          value={filters.sex}
          onChange={(sex) => setFilter({ sex })}
          options={[{ value: '', label: 'All' }, { value: 'F', label: 'Female' }, { value: 'M', label: 'Male' }]}
        />
        <Checkbox checked={filters.lowOnly} onChange={(e) => setFilter({ lowOnly: e.target.checked })}>
          {`Has a score below ${PASS_MARK}`}
        </Checkbox>
        <Button disabled={!filtering} onClick={() => setFilters(NO_FILTERS)}>Reset</Button>
        {students.length > 0 && <span>{`Showing ${shown.length} of ${students.length} students`}</span>}
      </Space>
      {error && <Alert style={{ marginTop: 16 }} type="error" showIcon message="Could not load the scores" description={error} />}
      <Spin spinning={loading}>
        <div style={{ minHeight: 200 }}>
          {faculty && scores.length > 0 && <Sheet faculty={faculty} year={year} courses={courses} students={shown} />}
          {!loading && !error && !scores.length && <Empty style={{ paddingTop: 32 }} description="No scores for this faculty yet" />}
        </div>
      </Spin>
    </div>
  );
}

ctx.render(<App />);
