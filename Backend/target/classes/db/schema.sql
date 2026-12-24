-- StudApp PostgreSQL Schema Reference (v2 — with SubExams & Configurable Weights)
-- Matches the JPA entities in Backend/src/main/java/stud/app/Entities/
-- Spring Boot uses spring.jpa.hibernate.ddl-auto=update by default for local development.

CREATE TABLE IF NOT EXISTS subjects (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    creation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    update_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS schools (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    city VARCHAR(255),
    academy VARCHAR(255),
    province VARCHAR(255),
    municipality VARCHAR(255),
    creation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    update_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS links (
    id BIGSERIAL PRIMARY KEY,
    link VARCHAR(512) NOT NULL UNIQUE,
    school_id BIGINT REFERENCES schools(id) ON DELETE CASCADE,
    creation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    update_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS professors (
    id BIGSERIAL PRIMARY KEY,
    family_name VARCHAR(50) NOT NULL,
    first_name VARCHAR(50) NOT NULL,
    gender VARCHAR(10),
    username VARCHAR(100) UNIQUE,
    password VARCHAR(255) NOT NULL,
    subject_id BIGINT REFERENCES subjects(id),
    creation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    update_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS school_years (
    id BIGSERIAL PRIMARY KEY,
    start_year INT NOT NULL,
    end_year INT NOT NULL,
    creation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    update_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (start_year, end_year)
);

CREATE TABLE IF NOT EXISTS classes (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    level VARCHAR(150),
    school_id BIGINT REFERENCES schools(id),
    school_year_id BIGINT NOT NULL REFERENCES school_years(id) ON DELETE RESTRICT,
    creation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    update_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (school_year_id, name)
);

CREATE INDEX IF NOT EXISTS idx_classes_school_year ON classes(school_year_id);

CREATE TABLE IF NOT EXISTS professor_classes (
    professor_id BIGINT NOT NULL REFERENCES professors(id) ON DELETE CASCADE,
    class_id BIGINT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    PRIMARY KEY (professor_id, class_id)
);

CREATE TABLE IF NOT EXISTS students (
    id BIGSERIAL PRIMARY KEY,
    massar_code VARCHAR(20) NOT NULL,
    family_name VARCHAR(50) NOT NULL,
    first_name VARCHAR(50) NOT NULL,
    gender VARCHAR(10),
    birth_date DATE,
    birth_place VARCHAR(255),
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    class_id BIGINT NOT NULL REFERENCES classes(id) ON DELETE RESTRICT,
    school_year_id BIGINT NOT NULL REFERENCES school_years(id) ON DELETE RESTRICT,
    creation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    update_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (school_year_id, massar_code)
);

CREATE INDEX IF NOT EXISTS idx_students_school_year ON students(school_year_id);
CREATE INDEX IF NOT EXISTS idx_students_class_id ON students(class_id);

CREATE TABLE IF NOT EXISTS semesters (
    id BIGSERIAL PRIMARY KEY,
    number INT NOT NULL,
    weight NUMERIC(5,2) NOT NULL DEFAULT 50.00,
    activities_weight NUMERIC(5,2) NOT NULL DEFAULT 50.00,
    exams_weight NUMERIC(5,2) NOT NULL DEFAULT 50.00,
    num_exams INT NOT NULL DEFAULT 1,
    num_activities INT NOT NULL DEFAULT 4,
    school_year_id BIGINT NOT NULL REFERENCES school_years(id) ON DELETE CASCADE,
    creation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    update_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (school_year_id, number)
);

CREATE TABLE IF NOT EXISTS activity_types (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    inverse_scoring BOOLEAN NOT NULL DEFAULT FALSE,
    creation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    update_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS assessments (
    id BIGSERIAL PRIMARY KEY,
    number INT NOT NULL,
    creation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    update_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS exams (
    id BIGINT PRIMARY KEY REFERENCES assessments(id) ON DELETE CASCADE,
    title VARCHAR(100),
    weight NUMERIC(5,2) NOT NULL DEFAULT 100.00,
    semester_id BIGINT NOT NULL REFERENCES semesters(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sub_exams (
    id BIGINT PRIMARY KEY REFERENCES assessments(id) ON DELETE CASCADE,
    title VARCHAR(100) NOT NULL,
    weight NUMERIC(5,2) NOT NULL DEFAULT 50.00,
    max_score NUMERIC(5,2) NOT NULL DEFAULT 20.00,
    exam_id BIGINT NOT NULL REFERENCES exams(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS activities (
    id BIGINT PRIMARY KEY REFERENCES assessments(id) ON DELETE CASCADE,
    weight NUMERIC(5,2) NOT NULL DEFAULT 25.00,
    max_score NUMERIC(5,2) NOT NULL DEFAULT 5.00,
    semester_id BIGINT NOT NULL REFERENCES semesters(id) ON DELETE CASCADE,
    activity_type_id BIGINT NOT NULL REFERENCES activity_types(id)
);

CREATE TABLE IF NOT EXISTS grades (
    id BIGSERIAL PRIMARY KEY,
    value NUMERIC(5,2) NOT NULL,
    official_value NUMERIC(5,2),
    integrated_value NUMERIC(5,2),
    absent BOOLEAN NOT NULL DEFAULT FALSE,
    remarks VARCHAR(255),
    assessment_id BIGINT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    creation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    update_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (student_id, assessment_id)
);

CREATE TABLE IF NOT EXISTS grading_configs (
    id BIGSERIAL PRIMARY KEY,
    config_key VARCHAR(50) NOT NULL UNIQUE,
    activity_weight NUMERIC(5,2) NOT NULL DEFAULT 50.00,
    exam_weight_percent NUMERIC(5,2) NOT NULL DEFAULT 50.00,
    activity_max_score NUMERIC(5,2) NOT NULL DEFAULT 5.00,
    exam_max_score NUMERIC(5,2) NOT NULL DEFAULT 20.00,
    official_exam_weight NUMERIC(5,2) NOT NULL DEFAULT 0.50,
    integrated_exam_weight NUMERIC(5,2) NOT NULL DEFAULT 0.50,
    passing_grade NUMERIC(5,2) NOT NULL DEFAULT 10.00,
    update_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
