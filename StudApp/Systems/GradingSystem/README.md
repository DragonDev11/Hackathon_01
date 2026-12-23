# GradingSystem (Deprecated / Superseded)

An earlier draft of the SRS (`Documents/Software Requirements Specification.pdf`, page 7) stated that the grading system would be written in **C++**.

That decision was revised: **the grading system is implemented in Java inside the Spring Boot backend** (`Backend/src/main/java/stud/app/Services/GradingService.java`), using `BigDecimal` arithmetic for exact decimal precision and full integration with JPA/PostgreSQL and REST controllers.

This directory is retained solely as a reference placeholder so existing folder paths remain clear.
