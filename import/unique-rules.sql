-- A student cannot be entered twice (same name and same birthday).
ALTER TABLE student ADD CONSTRAINT student_multiple_unique
  UNIQUE NULLS NOT DISTINCT ("englishName", birthday);

-- A student cannot have two scores for the same course in the same year.
ALTER TABLE score ADD CONSTRAINT score_multiple_unique
  UNIQUE NULLS NOT DISTINCT ("studentId", "courseId", "academicYear");
