package stud.app;

import org.junit.jupiter.api.Test;
import stud.app.DataTransmissionObjects.ApiDTOs.OnboardingRequest;
import stud.app.DataTransmissionObjects.GradingDTOs.BulkGradeSaveRequest;
import stud.app.DataTransmissionObjects.SchoolDTO;
import stud.app.DataTransmissionObjects.StudentDTO;
import stud.app.Enums.Gender;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class DtoSerializationTest {

    private final ObjectMapper mapper = JsonMapper.builder()
        .disable(DeserializationFeature.FAIL_ON_NULL_FOR_PRIMITIVES)
        .build();

    @Test
    void studentDtoDeserializesWithJackson3() {
        String json = """
            {
              "massarCode": "E123456789",
              "familyName": "Alami",
              "name": "Sara",
              "gender": "FEMALE",
              "birthDate": "2010-05-14",
              "birthPlace": "Rabat",
              "classId": 1
            }
            """;
        StudentDTO dto = mapper.readValue(json, StudentDTO.class);
        assertEquals("E123456789", dto.getMassarCode());
        assertEquals("Alami", dto.getFamilyName());
        assertEquals("Sara", dto.getName());
        assertEquals(Gender.FEMALE, dto.getGender());
        assertEquals(LocalDate.of(2010, 5, 14), dto.getBirthDate());
        assertEquals(1L, dto.getClassId());
    }

    @Test
    void otherDtosDeserializeCleanly() {
        SchoolDTO school = mapper.readValue("{\"name\":\"Test School\",\"city\":\"Rabat\"}", SchoolDTO.class);
        assertEquals("Test School", school.getName());

        BulkGradeSaveRequest bulk = mapper.readValue("{\"grades\":[{\"studentId\":1,\"assessmentId\":2,\"value\":15.5}]}", BulkGradeSaveRequest.class);
        assertNotNull(bulk.getGrades());
        assertEquals(1, bulk.getGrades().size());

        OnboardingRequest onb = mapper.readValue("{\"username\":\"prof\",\"startYear\":2025,\"endYear\":2026}", OnboardingRequest.class);
        assertEquals("prof", onb.getUsername());
    }
}
