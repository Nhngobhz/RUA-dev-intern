// Score Sheet: one faculty's scores, laid out like the faculty's own spreadsheet.
// This is the code of the JS block on the page Student Info > Score Sheet.

const { React } = ctx.libs;
const { Alert, Empty, Select, Space, Spin } = ctx.libs.antd;
const { useEffect, useState } = React;

const PASS_MARK = 50; // the spreadsheet shades every score below this in grey

// Always black on white, like the spreadsheet, so it is readable in NocoBase's dark theme too
const CSS = `
.score-sheet { overflow-x: auto; margin-top: 16px; padding: 16px; background: #fff; color: #000; }
.score-sheet table { border-collapse: collapse; margin: 0 auto; text-align: center; }
.score-sheet caption { caption-side: top; color: inherit; text-align: center; font-size: 16px; line-height: 1.8; padding: 0 0 12px; }
.score-sheet th, .score-sheet td { border: 1px solid #bfbfbf; padding: 4px 8px; }
.score-sheet th { font-weight: 700; }
.score-sheet .course { width: 120px; font-size: 12px; }
.score-sheet .name { min-width: 160px; }
.score-sheet .low { background: #ccc; }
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

function Sheet({ faculty, year, scores }) {
  const { courses, students } = toGrid(scores, year);
  return (
    <div className="score-sheet">
      <table>
        <caption>
          {faculty.khmerName && <div>{`${faculty.khmerName} (ឆ្នាំសិក្សា ${khmerDigits(yearRange(year))})`}</div>}
          <div>{`${faculty.name} (Academic year ${yearRange(year)})`}</div>
        </caption>
        <thead>
          <tr>
            <th rowSpan={4} className="name">ឈ្មោះ</th>
            <th rowSpan={4}>ភេទ</th>
            <th rowSpan={4}>ថ្ងៃខែឆ្នាំកំណើត</th>
            <th colSpan={courses.length}>មុខវិជ្ជានិងចំនួនក្រេឌីត (Subjects and Number of Credits)</th>
          </tr>
          <tr>{courses.map((c) => <th key={c.id} className="course">{c.khmerName}</th>)}</tr>
          <tr>{courses.map((c) => <th key={c.id} className="course">{c.name}</th>)}</tr>
          <tr>{courses.map((c) => <th key={c.id} className="course">{creditText(c)}</th>)}</tr>
        </thead>
        <tbody>
          {students.map((s) => (
            <tr key={s.id}>
              <td>{s.englishName}</td>
              <td>{s.sex}</td>
              <td>{shortDate(s.birthday)}</td>
              {courses.map((c) => {
                const value = s.scores[c.id];
                return <td key={c.id} className={value != null && value < PASS_MARK ? 'low' : ''}>{value}</td>;
              })}
            </tr>
          ))}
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

  return (
    <div>
      <style>{CSS}</style>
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
      {error && <Alert style={{ marginTop: 16 }} type="error" showIcon message="Could not load the scores" description={error} />}
      <Spin spinning={loading}>
        <div style={{ minHeight: 200 }}>
          {faculty && scores.length > 0 && <Sheet faculty={faculty} year={year} scores={scores} />}
          {!loading && !error && !scores.length && <Empty style={{ paddingTop: 32 }} description="No scores for this faculty yet" />}
        </div>
      </Spin>
    </div>
  );
}

ctx.render(<App />);
